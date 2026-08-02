// ─── METODO TS-BO (Top Set – Back Off) per la panca piana ─────────────────────
// Regole confermate:
//   - percentuali sul 1RM di PANCA PIANA (nessuna derivazione)
//   - tabella diretta = +2.5% sul top set per allenamento
//   - back-off fisso: 4×5 alla percentuale tabellata
//
// Tabella (6 allenamenti), percentuali sul 1RM di panca piana:
//   All. | Top set | Back-off
//    1   | 80%     | 68%
//    2   | 82.5%   | 70%
//    3   | 85%     | 72.5%
//    4   | 87.5%   | 74.5%
//    5   | 90%     | 76.5%
//    6   | 92.5%   | 78.5%

export const TSBO_TABLE = [
  { topSet: 80,   backoff: 68   },
  { topSet: 82.5, backoff: 70   },
  { topSet: 85,   backoff: 72.5 },
  { topSet: 87.5, backoff: 74.5 },
  { topSet: 90,   backoff: 76.5 },
  { topSet: 92.5, backoff: 78.5 },
];

export const TSBO_TOP_REPS = 5;
export const TSBO_BACKOFF_SETS = 4;
export const TSBO_BACKOFF_REPS = 5;

// 1RM panca inclinata derivato dalla panca piana (80%, "20% in meno").
export function inclineOneRepMax(benchOneRepMax) {
  const rm = Number(benchOneRepMax) || 0;
  if (rm <= 0) return 0;
  return Math.round((rm * 0.80) * 2) / 2;
}

function kgDa(oneRepMax, pct) {
  const rm = Number(oneRepMax) || 0;
  const p = Number(pct) || 0;
  if (rm <= 0 || p <= 0) return 0;
  return Math.round((rm * p / 100) * 2) / 2;
}

// Serie di una seduta TS-BO, dato il 1RM di PANCA PIANA e l'allenamento (0-based).
// Le percentuali si applicano direttamente al 1RM di panca piana.
// Ritorna 1 top set + 4 back-off (tutte da 5 reps).
export function serieTSBO(benchOneRepMax, allenamentoIdx) {
  const rm = Number(benchOneRepMax) || 0;
  if (rm <= 0) return [];
  const row = TSBO_TABLE[Math.max(0, Math.min(5, allenamentoIdx))];
  const kgTop = kgDa(rm, row.topSet);
  const kgBo = kgDa(rm, row.backoff);
  const out = [
    { kg: kgTop, reps: TSBO_TOP_REPS, ruolo: 'top', note: `Top set · ${TSBO_TOP_REPS} @ ${row.topSet}% (1RM panca ${rm} kg)` },
  ];
  for (let i = 0; i < TSBO_BACKOFF_SETS; i++) {
    out.push({ kg: kgBo, reps: TSBO_BACKOFF_REPS, ruolo: 'backoff', note: `Back-off · ${TSBO_BACKOFF_REPS} @ ${row.backoff}%` });
  }
  return out;
}
