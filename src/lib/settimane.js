// ─── PROTOCOLLO A SETTIMANE ───────────────────────────────────────────────────
// Un protocollo può essere fatto di sedute che girano (lib/metodi.js) o, come qui, di
// settimane scritte per intero: copiate dal diario o composte a mano, una diversa
// dall'altra, con dentro anche circuiti e cardio.
//
//   { id, nome, piano: [ settimana ] }      settimana = 7 giorni, da lunedì = [ voce ]
//   voce  { t: "es", nome, metodo, rec, ss }  ss = in superset con quella dopo
//           metodo "kg"  → righe: [{ kg, reps, sec? }]
//           gli altri    → quelli di metodi.js: serie, reps, pct; `sett` = a che settimana
//                          del metodo si è (5/3/1, RIRR…), da 1
//         { t: "circ", id, v, giri?, aft? }   un circuito del catalogo
//         { t: "circ", mio }                  uno dei miei (la copia, come nel diario)
//         { t: "cardio", tipo, durataMin, intensita, distanzaKm, … }
//         { t: "altro", ex }                  WOD e simili: si riportano come sono
//
// In calendario le voci nascono "da fare": niente risultati, battiti o tempi vecchi.
import { METODI, metodiPer, metodoDi, compilaEsercizio, ESERCIZIO_VUOTO, SETTIMANE_MAX } from "./metodi.js";
import { buildSessioneProtocollo } from "./schedule.js";
import { lastTimeForExercise, recalcSession } from "./calc.js";
import { giorniPrima, giorniTra, lunediDi, oggiChiave } from "./dateKeys.js";
import { newSerieId } from "./storage.js";
import { eAfterburner, minuti } from "./afterburner.js";
import { tipoCardio } from "./cardioCircuito.js";
import { circuitoInDiario } from "./circuitoInDiario.js";
import { versioni } from "./versioni.js";
import { COND_WORKOUTS } from "../data/conditioning.js";
import { CARDIO_TYPES } from "../data/cardio.js";

export { SETTIMANE_MAX };
export const aSettimane = p => Array.isArray(p?.piano);
export const settimanaVuota = () => Array.from({ length: 7 }, () => []);
export const workoutDi = v => v.mio || COND_WORKOUTS.find(w => w.id === v.id) || null;
export const etichettaCardio = tipo => CARDIO_TYPES.find(t => t.id === tipo)?.label || "Cardio";

const copia = x => JSON.parse(JSON.stringify(x));
const numero = v => Number(String(v ?? "").replace(",", ".")) || 0;
const tondo = n => Math.round(n * 100) / 100;

// ── Dal diario ────────────────────────────────────────────────────────────────

const CAMPI_CARDIO = ["tipo", "durataMin", "durataSec", "intensita", "distanzaKm", "luogo", "dislivello"];
const soloCardio = e => Object.fromEntries(CAMPI_CARDIO.filter(k => e[k] != null && e[k] !== "" && e[k] !== 0).map(k => [k, e[k]]));

function voceDa(ex, sess) {
  const ss = ex.superset ? { ss: true } : {};
  if (ex.previsto) return { t: "cardio", ...soloCardio(ex.previsto), ...ss };
  const cd = ex.condData;
  if (cd?.mio) return { t: "circ", mio: { id: cd.condId, nome: ex.nome, categoria: cd.categoria, schema: cd.schema || [], mio: cd.mio }, ...ss };
  if (cd?.condId && COND_WORKOUTS.some(w => w.id === cd.condId)) {
    const v = { t: "circ", id: cd.condId, v: cd.versione || "classica", ...(ex.giriCircuito > 0 ? { giri: ex.giriCircuito } : {}), ...ss };
    // Dell'Afterburner conta com'è andato, non com'era previsto
    const rd = ex.runData;
    if (eAfterburner(ex) && rd?.sec > 0) v.aft = { ...(ex.aft || {}), tipo: tipoCardio(rd), min: Math.max(1, minuti(rd.sec)), ...(rd.sprint ? soloSprint(rd.sprint) : {}) };
    else if (ex.aft) v.aft = copia(ex.aft);
    return v;
  }
  if (ex.serie?.length) {
    // I riscaldamenti li propone già il diario, e copiati conterebbero come lavoro
    const lavoro = ex.serie.filter(s => s.sforzo !== "warmup" && s.tipo !== "warmup");
    const rec = ex.rec || (ex.fromProtocol ? ex.recupero : "") || "";
    const base = { t: "es", nome: ex.nome, ...(rec ? { rec } : {}), ...ss };
    if (ex.tipo === "percentuale_p3" && ex.settimaneData?.pct > 0) {
      return { ...base, metodo: "pct", serie: ex.settimaneData.serie, reps: String(ex.settimaneData.reps), pct: ex.settimaneData.pct, passo: 0 };
    }
    const m = ex.fromProtocol && METODI.find(x => x.righe && x.tipo === ex.tipo);
    if (m && metodiPer(ex.nome).includes(m)) {
      const w = ex.settMetodo ?? (Number(sess?.settimana) || 0) % m.durata;
      const { rec: _, ...senzaRec } = base; // eslint-disable-line no-unused-vars
      return { ...senzaRec, metodo: m.id, sett: w + 1 };
    }
    const righe = (lavoro.length ? lavoro : ex.serie).slice(0, 20).map(s => ({ kg: s.kg ?? "", reps: s.reps === "-" ? "" : s.reps ?? "", ...(numero(s.sec) > 0 ? { sec: s.sec } : {}) }));
    return { ...base, metodo: "kg", righe };
  }
  const dati = ["wodData", "hicData", "seData", "enduranceData", "gruppo"].filter(k => ex[k]);
  if (!dati.length || (dati.length === 1 && dati[0] === "gruppo")) return null;
  const pulito = copia(Object.fromEntries(["nome", ...dati].map(k => [k, ex[k]])));
  if (pulito.wodData) pulito.wodData.risultato = null;
  if (pulito.enduranceData) delete pulito.enduranceData.minuti;
  return { t: "altro", ex: pulito, ...ss };
}
const soloSprint = s => Object.fromEntries(["n", "sec", "riposo", "secs", "pause"].filter(k => s[k] != null).map(k => [k, copia(s[k])]));

export function settimanaDalDiario(sessions = {}, cardioLog = {}, lunedi) {
  return Array.from({ length: 7 }, (_, g) => {
    const k = giorniPrima(lunedi, -g);
    const voci = (sessions[k]?.sessione || []).map(ex => voceDa(ex, sessions[k])).filter(Boolean);
    if (voci.length) delete voci.at(-1).ss;
    return [...voci, ...(cardioLog[k] || []).map(e => ({ t: "cardio", ...soloCardio(e) }))];
  });
}

export const contaAllenamenti = sett => sett.filter(g => g.length).length;

// Le settimane del diario con dentro qualcosa, dalla più recente
export function settimaneNelDiario(sessions = {}, cardioLog = {}) {
  const lun = new Set([...Object.keys(sessions), ...Object.keys(cardioLog)].filter(k => /^\d{4}-\d\d-\d\d$/.test(k)).map(lunediDi));
  return [...lun].sort().reverse().map(l => ({ lunedi: l, allenamenti: contaAllenamenti(settimanaDalDiario(sessions, cardioLog, l)) })).filter(s => s.allenamenti);
}

// ── Voci nuove ────────────────────────────────────────────────────────────────

// Coi numeri dell'ultima volta, così c'è già qualcosa da ritoccare
export function voceEsercizio(nome, sessions = {}) {
  const lt = lastTimeForExercise(sessions, nome, null);
  const lavoro = (lt?.serie || []).filter(s => s.sforzo !== "warmup").slice(0, 12);
  const righe = lavoro.length ? lavoro.map(s => ({ kg: s.kg ?? "", reps: s.reps ?? "", ...(numero(s.sec) > 0 ? { sec: s.sec } : {}) })) : Array.from({ length: 3 }, () => ({ kg: "", reps: "8" }));
  return { t: "es", nome, metodo: "kg", righe };
}

// Cambiando metodo si porta dietro quante serie e quante ripetizioni. Le righe coi kg restano
// da parte: provare un metodo e tornare indietro non deve cancellarle.
export function cambiaMetodo(v, metodo) {
  const n = v.metodo === "kg" ? { ...v, serie: v.righe.length, reps: String(v.righe[0]?.reps || ESERCIZIO_VUOTO.reps), metodo } : { ...v, metodo };
  if (metodo === "kg") return { ...n, righe: v.righe || Array.from({ length: Number(v.serie) || 3 }, () => ({ kg: "", reps: String(v.reps || ESERCIZIO_VUOTO.reps) })) };
  return { ...n, serie: n.serie || 3, reps: n.reps || ESERCIZIO_VUOTO.reps, pct: v.pct || ESERCIZIO_VUOTO.pct, passo: 0, sett: v.sett || 1 };
}

// La settimana dopo di un metodo con la tabella
const avanza = (v, n = 1) => { const d = v.t === "es" && metodoDi(v.metodo).durata; return d ? { ...v, sett: ((Number(v.sett) || 1) - 1 + n) % d + 1 } : v; };

export function duplicaSettimana(piano, w) {
  if (piano.length >= SETTIMANE_MAX) return piano;
  return [...piano.slice(0, w + 1), copia(piano[w]).map(g => g.map(v => avanza(v))), ...piano.slice(w + 1)];
}

// Porta una voce nello stesso giorno delle settimane dopo: al posto di quella con lo
// stesso nome, o in fondo. `piu` = quanto sale ogni settimana, in kg o in punti di %.
export function riportaDopo(piano, w, g, i, piu = 0) {
  const v = piano[w][g][i], nome = nomeVoce(v);
  return piano.map((sett, k) => {
    if (k <= w) return sett;
    const n = avanza(copia(v), k - w);
    if (n.metodo === "kg") n.righe = n.righe.map(r => (numero(r.kg) > 0 ? { ...r, kg: String(tondo(Math.max(0, numero(r.kg) + piu * (k - w)))) } : r));
    if (n.metodo === "pct") n.pct = Math.min(100, tondo(numero(n.pct) + piu * (k - w)));
    return sett.map((voci, j) => {
      if (j !== g) return voci;
      const dove = voci.findIndex(x => x.t === v.t && nomeVoce(x) === nome);
      return dove < 0 ? [...voci, n] : voci.map((x, y) => (y === dove ? n : x));
    });
  });
}
export const copiaGiornoDopo = (piano, w, g) => piano.map((s, k) => (k <= w ? s : s.map((voci, j) => (j === g ? copia(piano[w][g]).map(v => avanza(v, k - w)) : voci))));

const it = n => String(n).replace(".", ",");
export function riassuntoVoce(v) {
  if (v.t === "cardio") return [Number(v.durataMin) > 0 && `${v.durataMin} min`, numero(v.distanzaKm) > 0 && `${it(v.distanzaKm)} km`, numero(v.dislivello) > 0 && `${v.dislivello} m`, v.intensita].filter(Boolean).join(" · ");
  if (v.t === "circ") {
    if (v.aft) return `${v.aft.min} min${v.aft.n ? ` + ${v.aft.n} sprint` : ""}`;
    const w = workoutDi(v);
    return v.mio ? "Circuito mio" : [versioni(w).find(x => x.id === v.v)?.label, v.giri && `${v.giri} giri`].filter(Boolean).join(" · ");
  }
  if (v.t === "altro") return "Com'era nel diario";
  if (v.metodo === "kg") {
    // 3×8 @80, o le serie una per una quando cambiano
    const gruppi = [];
    for (const r of v.righe || []) {
      const chiave = `${r.kg}|${r.reps}|${r.sec || ""}`;
      if (gruppi.at(-1)?.chiave === chiave) gruppi.at(-1).n++; else gruppi.push({ chiave, n: 1, r });
    }
    return gruppi.map(({ n, r }) => `${n}×${numero(r.sec) > 0 ? `${r.sec}s` : r.reps || "?"}${numero(r.kg) > 0 ? ` @${it(r.kg)} kg` : ""}`).join(", ") || "Nessuna serie";
  }
  if (v.metodo === "libero") return `${v.serie}×${v.reps}`;
  if (v.metodo === "pct") return `${v.serie}×${v.reps} @${it(v.pct)}%`;
  return `${metodoDi(v.metodo).nome}, settimana ${v.sett || 1}`;
}
export function nomeVoce(v) {
  if (v.t === "cardio") return etichettaCardio(v.tipo);
  if (v.t === "circ") return v.id === "cbi-4" ? "Afterburner" : workoutDi(v)?.nome || "Circuito";
  return v.t === "altro" ? v.ex.nome : v.nome;
}

// ── Nel formato che legge il resto dell'app ───────────────────────────────────

export function compilaSettimane(p) {
  return {
    id: p.id, nome: p.nome?.trim() || "Protocollo", settimane: p.piano.length, mio: true, piano: p.piano,
    giorni: p.piano.flatMap((s, w) => s.map((voci, g) => ({ settimana: w, giorno: g, voci }))).filter(x => x.voci.length).map(x => ({ ...x, esercizi: [] })),
  };
}

// Dove cade ogni giorno. `settimana` conta anche le ripetizioni: al secondo giro di un
// piano da tre, la prima è la quarta. `da` = da dove si riprende dopo una pausa.
export function slotSettimane(p, { lunedi, giri = 1, da = { settimana: 0, giorno: 0 } }) {
  const n = p.piano.length, out = [];
  for (let w = da.settimana; w < n * giri; w++) p.piano[w % n].forEach((voci, g) => {
    if (!voci.length || (w === da.settimana && g < da.giorno)) return;
    out.push({ date: giorniPrima(lunedi, -((w - da.settimana) * 7 + g)), settimana: w, giorno: g, giro: Math.floor(w / n), voci });
  });
  return out;
}

// Dopo una pausa: questa settimana se il giorno da riprendere deve ancora venire, o la prossima
export function lunediDiRipresa(giorno, oggi = oggiChiave()) {
  const lun = lunediDi(oggi);
  return giorniPrima(lun, -giorno) >= oggi ? lun : giorniPrima(lun, -7);
}

// Quanto spostare i kg di ogni esercizio perché la prima volta parta da quelli
// dell'ultima seduta. Le settimane dopo salgono come nel piano.
const massimo = righe => Math.max(0, ...(righe || []).map(r => numero(r.kg)));
export function scartiUltimaVolta(p, sessions = {}) {
  const out = {};
  for (const v of p.piano.flat(2)) {
    if (v.t !== "es" || v.metodo !== "kg" || out[v.nome]) continue;
    const ultimo = massimo(lastTimeForExercise(sessions, v.nome, null)?.serie);
    if (ultimo > 0) out[v.nome] = { delta: massimo(v.righe) > 0 ? ultimo - massimo(v.righe) : 0, vuoto: ultimo };
  }
  return out;
}
// pesi: { scarti?, piu, perGiro }
export function kgPrevisti(v, r, { scarti = {}, piu = 0, perGiro = 0 } = {}, giro = 0) {
  const s = scarti[v.nome], base = numero(r.kg) > 0 ? numero(r.kg) + (s?.delta || 0) : s && massimo(v.righe) === 0 ? s.vuoto : 0;
  return base > 0 ? tondo(Math.max(0, base + numero(piu) + numero(perGiro) * giro)) : r.kg ?? "";
}

// Una voce → gli esercizi che si vedono nel diario
function inDiario(v, { settimana, giro, rms, bw, pesi }) {
  const segni = { fromProtocol: true, settimana };
  const lega = l => (v.ss && l.length ? [...l.slice(0, -1), { ...l.at(-1), superset: true }] : l);
  if (v.t === "cardio") {
    const { t, ss, ...previsto } = v; // eslint-disable-line no-unused-vars
    return lega([{ nome: etichettaCardio(v.tipo), lift: null, rec: "", rir: "", serie: [], previsto, ...segni }]);
  }
  if (v.t === "circ") {
    const w = workoutDi(v);
    if (!w) return [];
    return lega([{ ...circuitoInDiario(w, v.mio ? { id: "classica", label: null, testo: null } : versioni(w).find(x => x.id === v.v) || versioni(w)[0]), ...(v.giri ? { giriCircuito: v.giri } : {}), ...(v.aft ? { aft: copia(v.aft) } : {}), ...segni }]);
  }
  if (v.t === "altro") return lega([{ lift: null, rec: "", rir: "", serie: [], ...copia(v.ex), ...segni }]);
  if (v.metodo === "kg") {
    return lega([{ nome: v.nome, lift: null, rec: v.rec || "", rir: "", ...segni,
      serie: (v.righe || []).map(r => ({ _id: newSerieId(), kg: String(kgPrevisti(v, r, pesi, giro)), reps: String(r.reps ?? ""), ...(numero(r.sec) > 0 ? { sec: r.sec } : {}) })) }]);
  }
  const m = metodoDi(v.metodo), w = m.durata ? ((Number(v.sett) || 1) - 1) % m.durata : 0;
  const mini = { id: "x", mio: true, settimane: SETTIMANE_MAX, giorni: [{ nome: "", esercizi: [{ ...compilaEsercizio({ ...v, recupero: v.rec, passo: 0 }, SETTIMANE_MAX) }] }] };
  return lega(buildSessioneProtocollo(mini, 0, w, rms, bw).sessione.map(ex => ({ ...ex, ...(v.rec ? { rec: v.rec } : {}), ...(m.durata ? { settMetodo: w } : {}) })));
}

export function sedutaDelGiorno(p, slot, { rms = {}, bw = 0, pesi = {} } = {}) {
  const sessione = slot.voci.flatMap(v => inDiario(v, { settimana: slot.settimana, giro: slot.giro, rms, bw, pesi }));
  return {
    sessione, fromProtocol: true, protocolloId: p.id, settimana: slot.settimana, giornoTipoIdx: slot.giorno, giornoNellaSettimana: slot.giorno,
    groups: recalcSession({ sessione }).groups, exs: sessione.length, sets: 0, kg: 0,
  };
}

// Riscrive in calendario un piano cambiato. Ogni giorno del piano resta dov'è adesso, anche se
// era stato spostato o rimandato; quelli nuovi seguono lo spostamento del giorno prima di loro.
export function ricolloca(p, sessions, { slots, oggi, dal, libero, dati }) {
  const chi = (w, g) => `${w}-${g}`, dove = new Map(), out = { ...sessions };
  for (const k of Object.keys(sessions)) {
    const s = sessions[k];
    if (k >= dal && s?.protocolloId === p.id) dove.set(chi(s.settimana, s.giornoNellaSettimana), k);
  }
  const restano = new Set(slots.map(s => chi(s.settimana, s.giorno)));
  for (const [c, k] of dove) if (!restano.has(c) && k >= oggi && libero(out[k])) delete out[k];
  let scarto = 0;
  for (const s of slots) {
    const ora = dove.get(chi(s.settimana, s.giorno));
    if (ora) scarto = giorniTra(s.date, ora);
    const k = ora || giorniPrima(s.date, -scarto);
    if (k >= oggi && libero(out[k]) && (ora || !out[k]?.sessione?.length)) out[k] = sedutaDelGiorno(p, s, dati);
  }
  return out;
}
