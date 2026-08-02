// ─── METODI Pyr7 e Wave6 (fase definizione, per squat/panca/front squat/military) ─
// Regole BLINDATE (confermate esplicitamente):
//   - percentuali sul 1RM REALE (PW-A)
//   - tabelle esatte verbatim: Pyr7 = 7 serie, Wave6 = 6 serie (2 onde da 3)
//   - front squat derivato: 1RM_front = 1RM_squat × 0.75 (PW-C), per entrambi i metodi (PW-D)
//   - scarico = 2×6-8 standard, non una 7ª riga (PW-E) → gestito a livello di protocollo
//
// Ogni cella = { reps, pct }. La percentuale si applica al 1RM reale del lift
// (o al front squat derivato). settimana/allenamento 1-based nelle tabelle.

// Pyr7 — piramide 7 serie (sale all'apice S4, poi scende).
export const PYR7_TABLE = [
  [ {reps:5,pct:78},{reps:4,pct:82},{reps:3,pct:86},{reps:2,pct:90},{reps:3,pct:86},{reps:4,pct:82},{reps:5,pct:78} ],
  [ {reps:5,pct:78},{reps:4,pct:82},{reps:3,pct:88},{reps:2,pct:92},{reps:3,pct:88},{reps:4,pct:82},{reps:5,pct:78} ],
  [ {reps:5,pct:80},{reps:4,pct:84},{reps:3,pct:88},{reps:2,pct:92},{reps:3,pct:88},{reps:4,pct:84},{reps:5,pct:80} ],
  [ {reps:5,pct:80},{reps:4,pct:84},{reps:2,pct:90},{reps:1,pct:94},{reps:2,pct:90},{reps:4,pct:84},{reps:5,pct:80} ],
  [ {reps:4,pct:82},{reps:3,pct:86},{reps:2,pct:90},{reps:1,pct:94},{reps:2,pct:90},{reps:3,pct:86},{reps:4,pct:82} ],
  [ {reps:4,pct:82},{reps:3,pct:86},{reps:2,pct:92},{reps:1,pct:96},{reps:2,pct:92},{reps:3,pct:86},{reps:4,pct:82} ],
];

// Recuperi dichiarati nella tabella del documento, allenamento per allenamento.
// Nel Pyr7 crescono man mano che le percentuali salgono: agli ultimi allenamenti
// l'apice è al 96% del massimale e due minuti e mezzo servono davvero.
export const PYR7_RECUPERO = ["1'30-2'", "1'30-2'", "2'", "2'", "2'", "2'30''"];
export const WAVE6_RECUPERO = ["2-3'", "2-3'", "2-3'", "2-3'", "2-3'", "2-3'"];

export function recuperoPyr7(allenamentoIdx) {
  return PYR7_RECUPERO[Math.max(0, Math.min(PYR7_RECUPERO.length - 1, allenamentoIdx))];
}
export function recuperoWave6(allenamentoIdx) {
  return WAVE6_RECUPERO[Math.max(0, Math.min(WAVE6_RECUPERO.length - 1, allenamentoIdx))];
}

// Wave6 — wave loading 6 serie: due onde identiche da 3 serie.
export const WAVE6_TABLE = [
  [ {reps:4,pct:78},{reps:3,pct:82},{reps:2,pct:86},{reps:4,pct:78},{reps:3,pct:82},{reps:2,pct:86} ],
  [ {reps:4,pct:80},{reps:3,pct:84},{reps:2,pct:88},{reps:4,pct:80},{reps:3,pct:84},{reps:2,pct:88} ],
  [ {reps:4,pct:82},{reps:3,pct:86},{reps:2,pct:90},{reps:4,pct:82},{reps:3,pct:86},{reps:2,pct:90} ],
  [ {reps:3,pct:84},{reps:2,pct:88},{reps:1,pct:92},{reps:3,pct:84},{reps:2,pct:88},{reps:1,pct:92} ],
  [ {reps:3,pct:84},{reps:2,pct:88},{reps:1,pct:92},{reps:3,pct:86},{reps:2,pct:90},{reps:1,pct:94} ],
  [ {reps:3,pct:86},{reps:2,pct:90},{reps:1,pct:94},{reps:3,pct:86},{reps:2,pct:90},{reps:1,pct:94} ],
];

// Lift che nel P5 usano il 1RM derivato (front squat = 75% dello squat).
export function oneRepMaxPerLift(lift, rms) {
  if (lift === 'frontSquat') {
    const sq = Number(rms?.squat) || 0;
    return sq > 0 ? Math.round((sq * 0.75) * 2) / 2 : 0;
  }
  return Number(rms?.[lift]) || 0;
}

function kgDa(oneRepMax, pct) {
  const rm = Number(oneRepMax) || 0;
  const p = Number(pct) || 0;
  if (rm <= 0 || p <= 0) return 0;
  return Math.round((rm * p / 100) * 2) / 2;
}

// Serie di una seduta da una tabella (Pyr7 o Wave6), dato il 1RM e l'allenamento (0-based).
export function serieDaTabella(table, oneRepMax, allenamentoIdx) {
  if (!(oneRepMax > 0)) return [];
  const row = table[Math.max(0, Math.min(table.length - 1, allenamentoIdx))];
  return row.map((cell) => ({
    reps: cell.reps,
    pct: cell.pct,
    kg: kgDa(oneRepMax, cell.pct),
  }));
}

export function seriePyr7(oneRepMax, allenamentoIdx) {
  return serieDaTabella(PYR7_TABLE, oneRepMax, allenamentoIdx);
}
export function serieWave6(oneRepMax, allenamentoIdx) {
  return serieDaTabella(WAVE6_TABLE, oneRepMax, allenamentoIdx);
}
