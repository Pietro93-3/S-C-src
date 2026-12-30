// ─── FINE DEL PROTOCOLLO ──────────────────────────────────────────────────────
// Quando non resta più niente da fare: quanti allenamenti, e ogni esercizio dalla prima
// settimana alla migliore dopo. Il meglio e non l'ultima, perché molti piani finiscono
// con una settimana leggera.
import { epley } from "./calc.js";
import { serieSvolta } from "./serieSvolta.js";
import { sedutaFatta } from "./progressoProtocollo.js";
import { chiaveEsercizio } from "./carichiRiferimento.js";

const inizioDi = st => st?.inizio || st?.startDate || "";
const sue = (sessions, st) => Object.keys(sessions || {}).filter(k => sessions[k]?.protocolloId === st.protocolloId && k >= inizioDi(st)).sort();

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
