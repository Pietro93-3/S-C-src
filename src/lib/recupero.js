// ─── RECUPERO FRA LE SERIE ────────────────────────────────────────────────────
// Parte quando una serie di oggi diventa fatta e si vede nella voce Timer della
// barra. Vive fuori da React come il cronometro: il tempo deriva dall'orologio,
// quindi cambiare schermata o riaprire l'app non lo ferma.
//   pb_recupero       il recupero in corso: { dkey, ei, si, serieId, nome, chiave, startTs, sec }
//                     (avviato a mano dalla scheda: `aMano`, si = -1)
//   pb_recupero_pref  { off, base, muto, fermo, tempi: { "Panca piana|3 min": 210 } }
//                     off = non parte da solo; base = se non c'è scritto niente; muto = senza suono; fermo = senza vibrazione
// Il tempo scelto (con ± o dalla riga dell'esercizio) vale finché l'esercizio ha lo stesso recupero scritto: se
// un protocollo ne chiede un altro, torna a comandare lui.
import { loadLS, saveLS } from "./storage.js";
import { serieSvolta } from "./serieSvolta.js";
import { getTimerSession } from "./timerStore.js";
import { timerOccupato } from "./etichettaTimer.js";

const RECUPERO_BASE = 120;
export const PASSO = 30;
const MIN = 15, MAX = 900;

// ── Lettura del testo: "3 min", "2'-3'", "1'30''", "90 s", "1:30", "2-3 min" ──
// Di un intervallo si prende il tempo più corto. null = non c'è scritto niente di leggibile.
export function leggiRecupero(testo) {
  const t = String(testo ?? "").toLowerCase().replace(/[’′]/g, "'").replace(/[”″"]|''/g, "s").replace(/(\d),(\d)/g, "$1.$2").trim();
  if (!t) return null;
  const unita = s => (/'|min|\bm\b|\dm/.test(s) ? "min" : /s/.test(s) ? "s" : null);
  const parti = t.split(/\s*[-–—÷/]\s*|\s+a\s+/).filter(p => /\d/.test(p));
  if (!parti.length) return null;
  const p = parti[0];
  let m = p.match(/(\d+):(\d{2})/);
  if (m) return +m[1] * 60 + +m[2];
  m = p.match(/(\d+(?:\.\d+)?)\s*(?:'|min\w*|m\b)\s*(\d+)?/);
  if (m) return Math.round(+m[1] * 60) + (m[2] ? +m[2] : 0);
  m = p.match(/\d+(?:\.\d+)?/);
  const n = +m[0], u = unita(p) || unita(parti[1] || "") || (n <= 10 ? "min" : "s");
  return Math.round(u === "min" ? n * 60 : n);
}

// "2'-4'" → [2, 4], "90 s" → [1.5, null], in minuti. E ritorno: 1,5 → "1'30''"
export function intervalloRecupero(testo) {
  const s = leggiRecupero(testo);
  if (!s) return [null, null];
  const due = String(testo).split(/\s*[-–—÷/]\s*|\s+a\s+/)[1], f = due && /\d/.test(due) ? leggiRecupero(due) : null;
  return [s / 60, f > s ? f / 60 : null].map(m => (m ? Math.round(m * 100) / 100 : null));
}
export function scriviRecupero(da, a) {
  const uno = m => { const s = Math.round(m * 60), min = Math.floor(s / 60); return `${min ? `${min}'` : ""}${s % 60 ? `${s % 60}''` : ""}`; };
  return da > 0 ? `${uno(da)}${a > da ? `-${uno(a)}` : ""}` : "";
}

// ── Preferenze ──
const PREF = "pb_recupero_pref";
export const prefRecupero = () => ({ off: false, base: RECUPERO_BASE, muto: false, fermo: false, tempi: {}, ...(loadLS(PREF, null) || {}) });
export function accendiRecupero(si) {
  saveLS(PREF, { ...prefRecupero(), off: !si });
  if (!si) fermaRecupero();
}
export const cambiaPrefRecupero = p => saveLS(PREF, { ...prefRecupero(), ...p });
const chiaveDi = ex => `${ex.nome}|${ex.rec || ""}`;
export function durataRecupero(ex) {
  const { tempi, base } = prefRecupero();
  return tempi[chiaveDi(ex)] ?? leggiRecupero(ex.rec) ?? base;
}

// ── Recupero in corso ──
const KEY = "pb_recupero";
let cache;
const ascolta = new Set();
export function getRecupero() {
  if (cache === undefined) cache = loadLS(KEY, null);
  return cache;
}
function metti(r) {
  cache = r;
  saveLS(KEY, r);
  ascolta.forEach(l => l());
}
export const subscribeRecupero = l => { ascolta.add(l); return () => ascolta.delete(l); };
export const fermaRecupero = () => { if (getRecupero()) metti(null); };
export const restaRecupero = (r, ora = Date.now()) => (r ? r.sec - (ora - r.startTs) / 1000 : 0);

// Il tempo di uno o più esercizi, 0 = nessun recupero. Vale subito anche per quello in corso.
export function impostaRecupero(esercizi, sec) {
  const chiavi = esercizi.filter(conSerie).map(chiaveDi);
  cambiaPrefRecupero({ tempi: { ...prefRecupero().tempi, ...Object.fromEntries(chiavi.map(k => [k, sec])) } });
  const r = getRecupero();
  if (r && chiavi.includes(r.chiave)) metti(sec > 0 ? { ...r, sec } : null);
}

export function cambiaRecupero(delta) {
  const r = getRecupero();
  if (!r) return;
  const sec = Math.min(MAX, Math.max(MIN, r.sec + delta));
  const pref = prefRecupero();
  saveLS(PREF, { ...pref, tempi: { ...pref.tempi, [r.chiave]: sec } });
  metti({ ...r, sec });
}

// ── Cosa viene dopo ──
// Gli esercizi con le serie da spuntare; un circuito ha il suo cronometro.
export const conSerie = ex => !ex.condData && ex.serie?.length > 0;

// Il giro di superset a cui appartiene l'esercizio: da `da` ad `a` compresi.
export function gruppoSuperset(lista, ei) {
  let da = ei, a = ei;
  while (da > 0 && lista[da - 1]?.superset) da--;
  while (a < lista.length - 1 && lista[a]?.superset) a++;
  return [da, a];
}

// La prossima serie da fare: prima il resto del gruppo, giro per giro, poi gli altri.
export function prossimaSerie(sess, ei) {
  const lista = sess?.sessione || [];
  if (!lista[ei]) return null;
  const daFare = (i, j) => conSerie(lista[i]) && lista[i].serie[j] && !serieSvolta(lista[i].serie[j], lista[i], sess);
  const [da, a] = gruppoSuperset(lista, ei);
  const giri = Math.max(0, ...lista.slice(da, a + 1).map(x => x.serie?.length || 0));
  for (let j = 0; j < giri; j++) for (let i = da; i <= a; i++) if (daFare(i, j)) return { ei: i, si: j };
  for (const i of [...lista.keys()].slice(a + 1).concat([...lista.keys()].slice(0, da))) {
    const j = (lista[i].serie || []).findIndex((_, k) => daFare(i, k));
    if (j >= 0) return { ei: i, si: j };
  }
  return null;
}

// `sess` è la seduta com'è DOPO aver segnato la serie. Restituisce true se parte.
export function avviaRecupero(sess, dkey, ei, si, startTs = Date.now()) {
  const ex = sess?.sessione?.[ei], s = ex?.serie?.[si];
  if (!s || !conSerie(ex) || prefRecupero().off || timerOccupato(getTimerSession())) return false;
  // In superset si riposa a giro finito, non fra un esercizio e l'altro
  const [da, a] = gruppoSuperset(sess.sessione, ei);
  for (let i = da; i <= a; i++) {
    const x = sess.sessione[i];
    if (i !== ei && conSerie(x) && x.serie[si] && !serieSvolta(x.serie[si], x, sess)) { fermaRecupero(); return false; }
  }
  const sec = durataRecupero(ex);
  // Finita l'ultima serie non c'è niente da aspettare
  if (sec <= 0 || !prossimaSerie(sess, ei) || startTs + sec * 1000 <= Date.now()) { fermaRecupero(); return false; }
  // Avviato a mano appena finita la serie, e spuntata subito dopo: il conto non riparte da capo
  const r = getRecupero();
  const inizio = r?.aMano && r.dkey === dkey && r.ei === ei && startTs - r.startTs < A_MANO * 1000 ? r.startTs : startTs;
  metti({ dkey, ei, si, serieId: s._id || null, nome: ex.nome, chiave: chiaveDi(ex), startTs: inizio, sec });
  return true;
}

// Dal tasto "Avvia" della scheda. Lo chiede l'utente: vale anche con l'avvio automatico
// spento, a metà di un superset, o dove aveva scelto "nessuno" (usa la durata di base).
const A_MANO = 30;
export function avviaRecuperoAMano(ex, dkey, ei) {
  if (timerOccupato(getTimerSession())) return false;
  metti({ dkey, ei, si: -1, serieId: null, nome: ex.nome, chiave: chiaveDi(ex), startTs: Date.now(), sec: durataRecupero(ex) || prefRecupero().base, aMano: true });
  return true;
}

// Chi costruisce la seduta mentre si allena aggiunge le serie una alla volta: dopo
// l'ultima il recupero non era partito, e parte ora contando da quando l'ha finita.
export function recuperoDopoAggiunta(sess, dkey, ei) {
  if (getRecupero()) return false;
  let ultima = null;
  (sess?.sessione || []).forEach((x, i) => (x.serie || []).forEach((s, j) => {
    if (s.ts && serieSvolta(s, x, sess) && (!ultima || s.ts > ultima.ts)) ultima = { ts: s.ts, ei: i, si: j };
  }));
  return ultima && ultima.ei === ei ? avviaRecupero(sess, dkey, ultima.ei, ultima.si, ultima.ts) : false;
}

// Una pausa senza seduta (test dei massimali): stessa voce nella barra, stesso avviso
export function avviaPausa(nome, sec) {
  if (prefRecupero().off || timerOccupato(getTimerSession())) return false;
  const chiave = `${nome}|test`;
  metti({ dkey: "", ei: -1, si: -1, serieId: null, nome, chiave, startTs: Date.now(), sec: prefRecupero().tempi[chiave] ?? sec });
  return true;
}

export function togliRecuperoDi(dkey, ei, si, serieId) {
  const r = getRecupero();
  if (r && r.dkey === dkey && (serieId && r.serieId ? r.serieId === serieId : r.ei === ei && r.si === si)) fermaRecupero();
}
