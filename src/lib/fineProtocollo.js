// ─── FINE DEL PROTOCOLLO ──────────────────────────────────────────────────────
// Quando non resta più niente da fare: quanti allenamenti, e ogni esercizio dalla prima
// settimana alla migliore dopo. Il meglio e non l'ultima, perché molti piani finiscono
// con una settimana leggera. Poi il confronto con un protocollo di prima.
import { epley } from "./calc.js";
import { serieSvolta } from "./serieSvolta.js";
import { sedutaFatta } from "./progressoProtocollo.js";
import { bodyweightAt } from "./weightedLifts.js";
import { minutiCardioPerGiorno } from "./caricoAcutoCronico.js";
import { giorniTra } from "./dateKeys.js";
import { chiaveEsercizio, caricoSpostato } from "./carichiRiferimento.js";

const inizioDi = st => st?.inizio || st?.startDate || "";
const sue = (sessions, st) => Object.keys(sessions || {}).filter(k => sessions[k]?.protocolloId === st.protocolloId && k >= inizioDi(st) && k <= (st.fine || "9999")).sort();

export function protocolloFinito(sessions, st, oggi) {
  if (!st?.protocolloId || st.sospeso) return false;
  const giorni = sue(sessions, st);
  return giorni.some(k => sedutaFatta(sessions[k])) && !giorni.some(k => k >= oggi && !sedutaFatta(sessions[k]));
}

// Quanto vale una serie, per dire quale è la migliore: coi kg il massimale che vale, senza
// le ripetizioni o i secondi. Fra le due non si confronta.
const vale = s => {
  const kg = Number(s.kg) || 0, reps = Number(s.reps) || 0, sec = Number(s.sec) || 0;
  if (kg > 0 && reps > 0) return { tipo: "kg", v: epley(kg, reps) || 0, kg, reps };
  if (sec > 0) return { tipo: "sec", v: sec * 1000 + kg, sec, kg };
  return reps > 0 ? { tipo: "reps", v: reps, reps } : null;
};
const migliore = l => l.reduce((m, x) => (!m || x.v > m.v ? x : m), null);

export function raccontaProtocollo(sessions, st) {
  const giorni = sue(sessions, st), fatte = giorni.filter(k => sedutaFatta(sessions[k]));
  const perEs = new Map();
  let minuti = 0;
  for (const k of fatte) {
    const s = sessions[k];
    for (const ex of s.sessione || []) {
      minuti += (Number(ex.runData?.sec) || 0) / 60;
      const serie = (ex.serie || []).filter(q => q.sforzo !== "warmup" && q.tipo !== "warmup" && serieSvolta(q, ex, s)).map(vale).filter(Boolean);
      if (!serie.length) continue;
      const c = chiaveEsercizio(ex.nome), w = Number(s.settimana) || 0;
      if (!perEs.has(c)) perEs.set(c, { nome: ex.nome, volte: 0, sett: new Map() });
      const e = perEs.get(c);
      e.volte++;
      e.sett.set(w, [...(e.sett.get(w) || []), ...serie]);
    }
  }
  const esercizi = [...perEs.values()].map(({ nome, volte, sett }) => {
    const [prima, ...dopo] = [...sett.keys()].sort((a, b) => a - b);
    const p = migliore(sett.get(prima)), m = migliore(dopo.flatMap(w => sett.get(w)).filter(x => x.tipo === p.tipo));
    if (!m) return null;
    const di = c => Math.round(((m[c] || 0) - (p[c] || 0)) * 100) / 100;
    return { nome, volte, prima: p, poi: m, meglio: m.v > p.v, kg: di("kg"), reps: di("reps"), sec: di("sec") };
  }).filter(Boolean).sort((a, b) => b.volte - a.volte);
  return { da: fatte[0] || null, a: fatte.at(-1) || null, fatte: fatte.length, pianificate: giorni.length, minuti: Math.round(minuti), esercizi };
}

// ── Un protocollo contro un altro ────────────────────────────────────────────
// Quelli fatti si ricavano dal diario, non si salvano: [{ id, da, a, fatte }], dal più vecchio.
// Rifare lo stesso ne fa un altro: si capisce perché torna un giorno già visto.
const FATTE_MIN = 3;
export function protocolliFatti(sessions = {}) {
  const aperti = new Map(), tutti = [];
  for (const k of Object.keys(sessions).sort()) {
    const s = sessions[k], id = s?.fromProtocol && s.protocolloId;
    if (!id) continue;
    const w = Number(s.settimana) || 0, giorno = typeof s.giornoNellaSettimana === "number" ? `${w}-${s.giornoNellaSettimana}` : null;
    let r = aperti.get(id);
    if (!r || r.visti.has(giorno) || w < r.max - 1) { r = { id, da: k, visti: new Set(), max: 0, fatte: 0 }; aperti.set(id, r); tutti.push(r); }
    if (giorno) r.visti.add(giorno);
    r.max = Math.max(r.max, w);
    r.fine = k; // l'ultima in calendario, anche da fare
    if (sedutaFatta(s)) { r.fatte++; r.a = k; r.prima ||= k; }
  }
  return tutti.filter(r => r.fatte >= FATTE_MIN).map(r => ({ id: r.id, da: r.prima, a: r.a, inizio: r.da, fine: r.fine, fatte: r.fatte }));
}
export const comeStato = r => ({ protocolloId: r.id, inizio: r.inizio, fine: r.fine });

// La serie migliore di ogni esercizio. Coi kg conta il massimale che vale, così 80×5 e
// 75×10 si confrontano; trazioni e dip contano anche il corpo. Oltre 12 ripetizioni la stima non regge.
const REPS_STIMA = 12;
function migliori(sessions, r, { profile, bwLog }) {
  const out = new Map();
  for (const k of sue(sessions, comeStato(r))) {
    const s = sessions[k];
    if (!sedutaFatta(s)) continue;
    const peso = bodyweightAt(bwLog, profile, k);
    for (const ex of s.sessione || []) for (const q of ex.serie || []) {
      if (q.sforzo === "warmup" || q.tipo === "warmup" || !serieSvolta(q, ex, s)) continue;
      const x = vale(q), c = chiaveEsercizio(ex.nome);
      if (!x) continue;
      const carico = x.tipo !== "sec" && x.reps <= REPS_STIMA && caricoSpostato(q, ex, s, peso);
      if (carico > 0) { x.tipo = "kg"; x.kg ||= 0; x.v = epley(carico, x.reps) || 0; } else if (x.tipo === "kg") continue;
      const e = out.get(c) || { nome: ex.nome, volte: 0 };
      e.volte++;
      if (!e[x.tipo] || x.v > e[x.tipo].v) e[x.tipo] = x;
      out.set(c, e);
    }
  }
  return out;
}

// → { esercizi: [{ nome, prima, poi, tipo, delta }], meglio, pari, peggio, settimana: { allenamenti, minuti }, peso } o null
export function confrontaProtocolli(sessions, a, b, { profile = {}, bwLog = null, cardioLog = {} } = {}) {
  const A = migliori(sessions, a, { profile, bwLog }), B = migliori(sessions, b, { profile, bwLog });
  const esercizi = [];
  for (const [c, poi] of B) {
    const prima = A.get(c), tipo = prima && ["kg", "reps", "sec"].find(t => prima[t] && poi[t]);
    if (!tipo) continue;
    const x = prima[tipo], y = poi[tipo];
    const delta = tipo === "kg" ? Math.round((y.v - x.v) * 2) / 2 : y[tipo] - x[tipo];
    esercizi.push({ nome: poi.nome, volte: poi.volte, tipo, prima: x, poi: y, delta });
  }
  if (!esercizi.length) return null;
  esercizi.sort((x, y) => y.volte - x.volte);
  const minuti = minutiCardioPerGiorno(cardioLog, sessions);
  const settimana = r => {
    const n = Math.ceil((giorniTra(r.da, r.a) + 1) / 7); // settimane intere, o tre volte a settimana diventano 3,2
    return { allenamenti: Math.round((r.fatte / n) * 10) / 10, minuti: Math.round(Object.entries(minuti).reduce((t, [k, m]) => t + (k >= r.da && k <= r.a ? m : 0), 0) / n) };
  };
  // Il peso solo se ci si è pesati in tutti e due i periodi
  const pesato = r => Object.keys(bwLog || {}).some(k => k >= r.da && k <= r.a && Number(bwLog[k]?.kg) > 0);
  return {
    esercizi, meglio: esercizi.filter(e => e.delta > 0).length, pari: esercizi.filter(e => e.delta === 0).length, peggio: esercizi.filter(e => e.delta < 0).length,
    prima: settimana(a), poi: settimana(b), peso: pesato(a) && pesato(b) ? [bodyweightAt(bwLog, profile, a.a), bodyweightAt(bwLog, profile, b.a)] : null,
  };
}
