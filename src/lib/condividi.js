// ─── SCAMBIARSI UN ALLENAMENTO ────────────────────────────────────────────────
// L'allenamento viaggia dentro il link (dopo il #, che non arriva mai al server).
// Chi riceve ricostruisce tutto da capo: di quello che c'è nel link si prendono solo
// i campi conosciuti, controllati uno per uno. I circuiti del catalogo viaggiano
// come sigla. Pesi, note e risultati di chi manda restano a casa, salvo i pesi se
// lo sceglie.
import { GIRI_CIRCUITO_MAX } from "./fasiCatalogo.js";
import { attraversa } from "./compressione.js";
import { COND_WORKOUTS } from "../data/conditioning.js";
import { CARDIO_TYPES, CARDIO_INTENSITIES } from "../data/cardio.js";
import { creaCircuito, soloDelModo, comeWorkout } from "./mieiCircuiti.js";
import { aSettimane, eVoce, workoutDi, SETTIMANE_MAX } from "./settimane.js";
import { ordineScelto } from "./schedule.js";
import { METODI, settimaneCambiate } from "./metodi.js";
import { apriDieta } from "./dieta.js";
import { normale, valida, RITMI, FASE_NOME_MAX } from "./fasi.js";

const SEGNO = "ricevi=";
const MAX_LINK = 30000, MAX_TESTO = 200000;

const testo = (v, max) => (typeof v === "string" ? v.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max) : ""); // eslint-disable-line no-control-regex
const numero = (v, min, max) => { const n = Number(v); return v !== "" && v != null && Number.isFinite(n) && n >= min && n <= max ? n : null; };
const lista = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);

// ── Circuiti ──────────────────────────────────────────────────────────────────
const SERVONO = { amrap: ["amrapMin"], fortime: [], emom: ["emomRounds", "emomIntSec"], tabata: ["tabWorkSec", "tabRestSec", "tabRounds"], deathby: ["dbIntSec", "dbStartRep"] };

function pulisciFasi(c) {
  const fase = (f, tipi) => {
    if (!f || typeof f !== "object" || !tipi.includes(f.tipo)) return null;
    const m = numero(f.m, 1, 100000), sec = numero(f.sec, 1, 14400), nome = testo(f.nome, FASE_NOME_MAX);
    if (!m && !sec && !f.libera) return null;
    return { tipo: f.tipo, ...(nome ? { nome } : {}), ...(m ? { m } : f.libera ? { libera: true } : { sec }) };
  };
  if (!c || !Array.isArray(c.blocchi)) return null;
  const vecchio = normale({ ...c, blocchi: lista(c.blocchi, 10).filter(b => b && typeof b === "object") });
  const blocchi = vecchio.blocchi.map(b => {
    const fasi = lista(b.fasi, 8).map(f => fase(f, [...Object.keys(RITMI), "costante"])).filter(Boolean);
    const volte = numero(b.volte, 1, 50);
    return fasi.length && volte ? { volte: Math.round(volte), fasi, ...(b.senzaFine ? { senzaFine: true } : {}) } : null;
  }).filter(Boolean);
  if (!blocchi.length) return null;
  const cfg = {
    mezzo: CARDIO_TYPES.some(t => t.id === c.mezzo) ? c.mezzo : "altro", tipo: c.tipo === "cbi" ? "cbi" : "cai", blocchi,
    riscaldamento: fase(vecchio.riscaldamento, ["riscaldamento"]), defaticamento: fase(vecchio.defaticamento, ["defaticamento"]),
    ...(numero(c.prep, 5, 60) ? { prep: numero(c.prep, 5, 60) } : {}),
  };
  return valida(cfg) ? cfg : null;
}

function pulisciCircuito(c) {
  if (!c || typeof c !== "object") return null;
  const nome = testo(c.nome, 40), cardio = ["facile", "moderata", "intensa"].includes(c.cardio) ? c.cardio : null;
  if (!nome) return null;
  if (c.mode === "fasi") {
    const cfg = pulisciFasi(c.cfg);
    return cfg && { nome, mode: "fasi", cfg, esercizi: [], cardio: cardio || "facile" };
  }
  if (!Object.hasOwn(SERVONO, c.mode)) return null;
  const cfg = {};
  for (const [k, v] of Object.entries(soloDelModo(c.mode, c.cfg || {}))) {
    if (k === "amrapExtra") {
      const extra = lista(v, 10).map(b => ({ rest: numero(b?.rest, 0, 3600), min: numero(b?.min, 1, 180) })).filter(b => b.rest != null && b.min);
      if (extra.length) cfg[k] = extra;
    } else if (typeof v === "boolean") cfg[k] = v;
    else if (numero(v, 0, 7200) != null) cfg[k] = numero(v, 0, 7200);
  }
  if (SERVONO[c.mode].some(k => !(cfg[k] > 0) && k !== "tabRestSec")) return null;
  const esercizi = lista(c.esercizi, 30).map(e => ({ nome: testo(e?.nome, 60), reps: numero(e?.reps, 1, 10000), ...(numero(e?.min, 1, 60) ? { min: Math.round(numero(e.min, 1, 60)) } : {}) })).filter(e => e.nome);
  return { nome, mode: c.mode, cfg, esercizi, cardio };
}

// ── Seduta ────────────────────────────────────────────────────────────────────
const RIPETIZIONI = /^[\d\s+\-–/]{0,10}$/;

// { seduta, saltati }: i pezzi che non si possono mandare (schemi dei vecchi protocolli)
export function pacchettoSeduta(sess, { pesi = false, nome = "" } = {}) {
  const saltati = [];
  const e = (sess?.sessione || []).map(ex => {
    const s = ex.superset ? { s: 1 } : {}, cd = ex.condData;
    if (cd?.mio) return { m: { nome: ex.nome, cardio: cd.mio.cardio, ...cd.mio.timer }, ...s };
    if (cd?.condId && COND_WORKOUTS.some(w => w.id === cd.condId)) return { c: cd.condId, v: cd.versione || "classica", ...(ex.giriCircuito > 0 ? { g: ex.giriCircuito } : {}), ...s };
    if (!ex.serie?.length) { saltati.push(ex.nome); return null; }
    return {
      n: ex.nome, ...(ex.rec ? { r: String(ex.rec) } : {}), ...(ex.rir !== "" && ex.rir != null ? { i: String(ex.rir) } : {}), ...s,
      x: ex.serie.map(q => [q.reps ?? "", q.sec ?? "", ...(pesi && Number(q.kg) > 0 ? [Number(q.kg)] : [])]),
    };
  }).filter(Boolean);
  return { dati: { v: 1, t: "s", ...(nome ? { n: nome } : {}), e }, saltati };
}
export const pacchettoCircuito = c => ({ v: 1, t: "c", c: { nome: c.nome, mode: c.mode, cfg: soloDelModo(c.mode, c.cfg), esercizi: c.esercizi, cardio: c.cardio } });

// ── Protocollo ────────────────────────────────────────────────────────────────
// Percentuali e metodi partono sempre: ognuno li calcola sui suoi massimali. I kg solo
// se lo sceglie chi manda. Il posto di un'uscita resta a casa.
const serieInviate = v => (Number(v.serieMax) > Number(v.serie) ? [v.serie, v.serieMax] : v.serie);
function voceInviata(v, pesi, saltati) {
  const s = v.ss ? { s: 1 } : {};
  if (v.t === "cardio") return { d: [v.tipo, v.durataMin || "", v.distanzaKm || "", v.intensita || "", v.dislivello || ""], ...s };
  if (v.t === "circ" && v.mio) return { m: { nome: v.mio.nome, cardio: v.mio.mio.cardio, ...v.mio.mio.timer }, ...s };
  if (v.t === "circ" && workoutDi(v)) return { c: v.id, v: v.v, ...(v.giri ? { g: v.giri } : {}), ...(v.aft ? { f: v.aft } : {}), ...s };
  if (v.t !== "es") { saltati.add(v.ex?.nome || "Circuito"); return null; }
  const base = { n: v.nome, ...(v.rec ? { r: v.rec } : {}), ...s };
  if (v.metodo === "kg") return { ...base, x: v.righe.map(q => [q.reps ?? "", q.sec ?? "", ...(pesi && Number(q.kg) > 0 ? [Number(q.kg)] : [])]) };
  return { ...base, k: v.metodo, a: serieInviate(v), b: v.reps, p: v.pct, w: v.sett };
}
export function pacchettoProtocollo(p, { pesi = false } = {}) {
  const saltati = new Set(), testa = { v: 1, t: "p", n: p.nome };
  const dati = aSettimane(p)
    ? { ...testa, w: p.piano.map(sett => sett.map(voci => voci.map(v => voceInviata(v, pesi, saltati)).filter(Boolean))) }
    : { ...testa, q: p.settimane, ...(p.calendario?.giorni?.length ? { c: [p.calendario.giorni.map(g => GIORNI.indexOf(g)), ordineScelto(p, p.calendario.giorni.length) || 0] } : {}), e: p.sedute.map(s => ({ n: s.nome, e: s.esercizi.map(e => (eVoce(e) ? { ...voceInviata(e, false, saltati), ...(e.piuMin ? { u: e.piuMin } : {}) } : { n: e.nome, k: e.metodo, a: serieInviate(e), b: e.reps, p: e.pct, u: e.passo, ...(e.piuReps ? { z: e.piuReps } : {}), ...(e.ss ? { s: 1 } : {}), ...(e.rec ? { r: e.rec } : {}), ...(settimaneCambiate(e) ? { y: e.perSett.map(x => (x ? [serieInviate(x), x.reps ?? "", x.pct, x.rec || ""] : 0)) } : {}) })) })) };
  return { dati, saltati: [...saltati] };
}

const pulisciRighe = x => lista(x, 40).map(q => {
  if (!Array.isArray(q)) return null;
  const reps = typeof q[0] === "number" ? (numero(q[0], 0, 1000) ?? "") : RIPETIZIONI.test(q[0] ?? "x") ? q[0].trim() : "";
  return { reps, ...(numero(q[1], 1, 7200) ? { sec: numero(q[1], 1, 7200) } : {}), kg: numero(q[2], 0.1, 1000) ?? "" };
}).filter(Boolean);
// Le ripetizioni di un metodo: "5" o "8-10"
const ripetizioni = v => (typeof v === "number" ? String(numero(v, 1, 1000) ?? "8") : RIPETIZIONI.test(v ?? "x") && v.trim() ? v.trim() : "8");
function parametri(e) {
  const [da, a] = Array.isArray(e.a) ? e.a : [e.a], serie = Math.round(numero(da, 1, 20) ?? 3), max = Math.round(numero(a, 1, 20) ?? 0);
  return { metodo: e.k, serie, ...(max > serie ? { serieMax: max } : {}), reps: ripetizioni(e.b), pct: numero(e.p, 1, 100) ?? 70 };
}

function voceRicevuta(e, miei) {
  if (!e || typeof e !== "object") return null;
  const ss = e.s ? { ss: true } : {};
  if (Array.isArray(e.d)) {
    const [tipo, min, km, inten, disl] = e.d, t = CARDIO_TYPES.find(x => x.id === tipo);
    if (!t) return null;
    return { t: "cardio", tipo, ...(numero(min, 1, 1440) ? { durataMin: Math.round(numero(min, 1, 1440)) } : {}), ...(t.hasDist && numero(km, 0.01, 1000) ? { distanzaKm: numero(km, 0.01, 1000) } : {}),
      intensita: CARDIO_INTENSITIES.some(i => i.id === inten) ? inten : "moderata", ...(t.salita && numero(disl, 1, 10000) ? { dislivello: Math.round(numero(disl, 1, 10000)) } : {}), ...ss };
  }
  if (e.m) {
    // Lo stesso circuito in più settimane deve restare lo stesso, o i risultati non si confrontano
    const c = pulisciCircuito(e.m), k = c && JSON.stringify(c);
    if (!c) return null;
    if (!miei.has(k)) miei.set(k, comeWorkout(creaCircuito(c)));
    return { t: "circ", mio: miei.get(k), ...ss };
  }
  if (typeof e.c === "string") {
    if (!COND_WORKOUTS.some(x => x.id === e.c)) return null;
    const giri = numero(e.g, 1, GIRI_CIRCUITO_MAX), f = e.c === "cbi-4" && e.f && typeof e.f === "object" ? e.f : null;
    const elenco = (l, min, max) => (Array.isArray(l) && l.length <= 20 && l.every(x => numero(x, min, max) != null) ? l.map(Number) : null);
    const n = f && numero(f.n, 0, 20), secs = f && elenco(f.secs, 5, 300), pause = f && elenco(f.pause, 0, 900);
    return { t: "circ", id: e.c, v: testo(e.v, 20) || "classica", ...(giri ? { giri: Math.round(giri) } : {}), ...ss,
      ...(f && numero(f.min, 1, 300) && n != null && numero(f.sec, 5, 300) ? { aft: { tipo: CARDIO_TYPES.some(x => x.id === f.tipo) ? f.tipo : "corsa", min: numero(f.min, 1, 300), n: Math.round(n), sec: numero(f.sec, 5, 300), riposo: numero(f.riposo, 0, 900) ?? 120, ...(secs ? { secs } : {}), ...(pause ? { pause } : {}) } } : {}) };
  }
  const nome = testo(e.n, 80), rec = testo(e.r, 20);
  if (!nome) return null;
  const base = { t: "es", nome, ...(rec ? { rec } : {}), ...ss };
  if (METODI.some(m => m.id === e.k)) return { ...base, ...parametri(e), passo: 0, sett: Math.round(numero(e.w, 1, 52) ?? 1) };
  const righe = pulisciRighe(e.x).slice(0, 20);
  return righe.length ? { ...base, metodo: "kg", righe } : null;
}

const GIORNI = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"];
function perSettRicevute(y) {
  const l = lista(y, SETTIMANE_MAX).map(x => {
    if (!Array.isArray(x)) return null;
    const { metodo, pct, reps, ...v } = parametri({ a: x[0], b: x[1], p: x[2] }), rec = testo(x[3], 20); // eslint-disable-line no-unused-vars
    return { ...v, ...(x[1] !== "" && x[1] != null ? { reps } : {}), ...(numero(x[2], 1, 100) != null ? { pct } : {}), ...(rec ? { rec } : {}) };
  });
  return l.some(Boolean) ? { perSett: l } : {};
}

function apriProtocollo(d) {
  const nome = testo(d.n, 40) || "Protocollo ricevuto";
  if (Array.isArray(d.w)) {
    const miei = new Map();
    const piano = lista(d.w, SETTIMANE_MAX).map(s => Array.from({ length: 7 }, (_, g) => lista(lista(s, 7)[g], 40).map(e => voceRicevuta(e, miei)).filter(Boolean)));
    if (!piano.some(s => s.some(g => g.length))) return null;
    return { tipo: "protocollo", protocollo: { nome, piano }, conPesi: piano.flat(2).some(v => v.righe?.some(r => r.kg)) };
  }
  const miei = new Map();
  const voce = e => { const v = voceRicevuta(e, miei), u = numero(e.u, 1, 60); return v && u ? { ...v, piuMin: Math.round(u) } : v; };
  const sedute = lista(d.e, 7).map((s, i) => ({
    nome: testo(s?.n, 30) || `Seduta ${"ABCDEFG"[i]}`,
    esercizi: lista(s?.e, 40).map(e => (e && (e.c || e.m || e.d) ? voce(e) : testo(e?.n, 80) && METODI.some(m => m.id === e.k) ? { nome: testo(e.n, 80), ...(e.s ? { ss: true } : {}), ...(testo(e.r, 20) ? { rec: testo(e.r, 20) } : {}), ...parametri(e), passo: numero(e.u, 0, 10) ?? 0, ...(numero(e.z, 1, 60) ? { piuReps: Math.round(numero(e.z, 1, 60)) } : {}), ...perSettRicevute(e.y) } : null)).filter(Boolean),
  })).filter(s => s.esercizi.length);
  if (!sedute.length) return null;
  const [quali, giro] = Array.isArray(d.c) ? d.c : [], giorni = GIORNI.filter((_, i) => lista(quali, 7).includes(i));
  const ordine = lista(giro, 7 * SETTIMANE_MAX), buono = ordine.length > 0 && ordine.every(i => Number.isInteger(i) && i >= 0 && i < sedute.length);
  return { tipo: "protocollo", protocollo: { nome, settimane: Math.round(numero(d.q, 1, SETTIMANE_MAX) ?? 6), sedute, ...(giorni.length ? { calendario: { giorni, ordine: buono ? ordine : null, n: sedute.length } } : {}) }, conPesi: false };
}

// → { tipo: "circuito", circuito } | { tipo: "seduta", nome, esercizi } | { tipo: "protocollo", protocollo, conPesi } | null
export function apriPacchetto(d) {
  if (!d || typeof d !== "object" || d.v !== 1) return null;
  if (d.t === "c") { const circuito = pulisciCircuito(d.c); return circuito ? { tipo: "circuito", circuito } : null; }
  if (d.t === "d") return apriDieta(d);
  if (d.t === "p") return apriProtocollo(d);
  if (d.t !== "s") return null;
  const esercizi = lista(d.e, 40).map(e => {
    if (!e || typeof e !== "object") return null;
    const superset = !!e.s;
    if (e.m) { const c = pulisciCircuito(e.m); return c && { nome: c.nome, superset, workout: comeWorkout(creaCircuito(c)), circuito: c }; }
    if (typeof e.c === "string") { const w = COND_WORKOUTS.find(x => x.id === e.c); return w ? { nome: w.nome, superset, workout: w, versione: testo(e.v, 20), ...(numero(e.g, 1, GIRI_CIRCUITO_MAX) ? { giri: Math.round(numero(e.g, 1, GIRI_CIRCUITO_MAX)) } : {}) } : null; }
    const nome = testo(e.n, 80);
    const serie = pulisciRighe(e.x);
    return nome && serie.length ? { nome, superset, rec: testo(e.r, 20), rir: testo(e.i, 10), serie } : null;
  }).filter(Boolean);
  return esercizi.length ? { tipo: "seduta", nome: testo(d.n, 40), esercizi, conPesi: esercizi.some(e => e.serie?.some(s => s.kg)) } : null;
}

// ── Il link ───────────────────────────────────────────────────────────────────
const inBase = b => { let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const daBase = t => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));

export async function creaLink(dati, base) {
  const bytes = new TextEncoder().encode(JSON.stringify(dati));
  let corpo = "j" + inBase(bytes);
  if (typeof CompressionStream === "function") {
    try { const z = "z" + inBase(await attraversa(bytes, new CompressionStream("deflate-raw"))); if (z.length < corpo.length) corpo = z; } catch { /* resta quello semplice */ }
  }
  return `${base}#${SEGNO}${corpo}`;
}

// Da un link, o da un messaggio intero che lo contiene. null = non c'è niente per noi
export async function leggiLink(scritto) {
  const m = String(scritto || "").slice(0, MAX_LINK).match(/#ricevi=([zj])([\w-]+)/);
  if (!m) return null;
  try {
    let b = daBase(m[2]);
    if (m[1] === "z") b = await attraversa(b, new DecompressionStream("deflate-raw"), MAX_TESTO);
    return apriPacchetto(JSON.parse(new TextDecoder().decode(b)));
  } catch { return null; }
}
export const haPacchetto = hash => String(hash || "").includes(`#${SEGNO}`);

// "condiviso" | "copiato" | "annullato" | "errore"
export async function mandaLink(link, titolo, nav = navigator, corpo = "") {
  const text = [titolo, corpo, link].filter(Boolean).join(corpo ? "\n\n" : "\n");
  try {
    if (nav.share) { await nav.share({ title: titolo, text }); return "condiviso"; }
  } catch (e) { if (e?.name === "AbortError") return "annullato"; }
  try { await nav.clipboard.writeText(text); return "copiato"; } catch { return "errore"; }
}
