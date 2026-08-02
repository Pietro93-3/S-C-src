// ─── METODO 5/3/1 ─────────────────────────────────────────────────────────────
// Regole BLINDATE (confermate esplicitamente):
//   - punto di partenza: il vero 1RM dell'atleta
//   - Training Max (TM) = 90% del 1RM reale
//   - TUTTE le percentuali del programma si calcolano sul TM, mai sul 1RM
//   - la 3ª serie della settimana 3 è AMRAP al 95% TM
//   - incrementi FISSI per ciclo di 4 settimane (5/3/1 classico):
//       parte sopra (+2.5 kg): panca, military, dip zavorrate, trazioni zavorrate
//       parte sotto (+5 kg):   squat, stacco
//   - l'AMRAP fa da GUARDIA per-lift: se l'atleta raggiunge/supera le reps minime
//     prescritte, il TM sale dell'incremento fisso; se resta sotto, il TM resta fermo
//   - l'AMRAP alimenta comunque la stima e1RM (Epley) per Dashboard/PR
//   - alternanza dei cicli di forza: 3A (RIRR) ↔ 3B (5/3/1) ad ogni nuovo blocco

// Lift di "parte sopra" → incremento +2.5 kg. Gli altri fondamentali → +5 kg.
const UPPER_LIFTS = new Set(['bench', 'military', 'dipZav', 'pullupZav']);

export function trainingMax(oneRepMax) {
  const rm = Number(oneRepMax) || 0;
  return rm > 0 ? Math.round(rm * 0.90 * 2) / 2 : 0; // 90%, arrotondato a 0.5
}

export function incrementoTM(lift) {
  return UPPER_LIFTS.has(lift) ? 2.5 : 5;
}

// Schema settimanale del 5/3/1. Ogni settimana: 3 serie (reps @ %TM).
// La 3ª serie con amrap:true è "minimo+" (AMRAP). Settimana 4 = deload.
// reps: numero minimo prescritto; pct: percentuale del TM.
export const SCHEMA_531 = [
  { settimana: 1, serie: [{ reps: 5, pct: 75 }, { reps: 5, pct: 80 }, { reps: 5, pct: 85, amrap: true }] },
  { settimana: 2, serie: [{ reps: 3, pct: 80 }, { reps: 3, pct: 85 }, { reps: 3, pct: 90, amrap: true }] },
  { settimana: 3, serie: [{ reps: 5, pct: 75 }, { reps: 3, pct: 85 }, { reps: 1, pct: 95, amrap: true }] },
  { settimana: 4, serie: [{ reps: 5, pct: 60 }, { reps: 5, pct: 65 }, { reps: 5, pct: 70 }], deload: true },
];

// Carico assoluto di una serie: pct del TM, arrotondato a 0.5 kg.
export function carico531(tm, pct) {
  const t = Number(tm) || 0;
  const p = Number(pct) || 0;
  if (t <= 0 || p <= 0) return 0;
  return Math.round((t * p / 100) * 2) / 2;
}

// Serie di una settimana (1-based) dato il TM.
export function serie531(tm, settimana1based) {
  const wk = SCHEMA_531[Math.max(0, Math.min(3, settimana1based - 1))];
  return wk.serie.map(s => ({
    reps: s.reps,
    pct: s.pct,
    amrap: !!s.amrap,
    kg: carico531(tm, s.pct),
    note: `${s.reps}${s.amrap ? '+' : ''} @ ${s.pct}% TM`,
  }));
}

// Stima e1RM (Epley) dalla serie AMRAP: carico effettivo × (1 + reps/30).
export function e1rmFromAmrap(kg, reps) {
  const k = Number(kg) || 0;
  const r = Number(reps) || 0;
  if (k <= 0 || r <= 0) return 0;
  return Math.round(k * (1 + r / 30) * 2) / 2;
}

// Guardia di sicurezza dell'AMRAP (settimana 3, per singolo lift).
// repsEseguite = reps reali sulla serie AMRAP; repsMinime = minimo prescritto (1 in sett.3).
// Ritorna il nuovo TM: sale dell'incremento fisso se reps ≥ minimo, altrimenti resta fermo.
export function aggiornaTMdopoAmrap(tmCorrente, lift, repsEseguite, repsMinime = 1) {
  const tm = Number(tmCorrente) || 0;
  if (tm <= 0) return tm;
  const reps = Number(repsEseguite) || 0;
  if (reps >= repsMinime) return Math.round((tm + incrementoTM(lift)) * 2) / 2;
  return tm; // sotto il minimo → TM invariato per questo lift
}
