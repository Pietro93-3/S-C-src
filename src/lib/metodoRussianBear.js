// ─── METODO RUSSIAN BEAR (per squat e stacco) ─────────────────────────────────
// Regole BLINDATE (confermate esplicitamente):
//   - percentuali sul 1RM REALE (RB-A)
//   - tabella diretta = +2.5% sul money set per allenamento (RB-B)
//   - due back-off: 90% e 80% del carico del MONEY SET (RB-C), valori tabellati
//   - struttura seduta: 1 money set (5) + 1 back-off 90% (5) + N back-off 80% (5) (RB-E)
//   - le N serie del back-off 80% sono dinamiche ("finché non cali a 4 reps"):
//     si genera 1 slot iniziale + commento che istruisce a proseguire (RB-D)
//   - la colonna RIR NON viene mostrata (RB-F)
//
// Tabella (6 allenamenti), percentuali sul 1RM reale:
//   All. | Money set | Back-off 90% | Back-off 80%
//    1   | 80%       | 72.5%        | 65%
//    2   | 82.5%     | 75%          | 65%
//    3   | 85%       | 77.5%        | 67.5%
//    4   | 87.5%     | 80%          | 70%
//    5   | 90%       | 80%          | 72.5%
//    6   | 92.5%     | 82.5%        | 75%

export const RUSSIAN_BEAR_TABLE = [
  { moneySet: 80,   backoff90: 72.5, backoff80: 65   },
  { moneySet: 82.5, backoff90: 75,   backoff80: 65   },
  { moneySet: 85,   backoff90: 77.5, backoff80: 67.5 },
  { moneySet: 87.5, backoff90: 80,   backoff80: 70   },
  { moneySet: 90,   backoff90: 80,   backoff80: 72.5 },
  { moneySet: 92.5, backoff90: 82.5, backoff80: 75   },
];

export const RB_REPS = 5;

function kgDa(oneRepMax, pct) {
  const rm = Number(oneRepMax) || 0;
  const p = Number(pct) || 0;
  if (rm <= 0 || p <= 0) return 0;
  return Math.round((rm * p / 100) * 2) / 2;
}

// Carichi di una seduta Russian Bear, dato il 1RM e l'allenamento (0-based).
// Ritorna { moneySet, backoff90, backoff80 } in kg. La riga si clampa a 0..5.
export function carichiRussianBear(oneRepMax, allenamentoIdx) {
  const row = RUSSIAN_BEAR_TABLE[Math.max(0, Math.min(5, allenamentoIdx))];
  return {
    moneySet: kgDa(oneRepMax, row.moneySet),
    backoff90: kgDa(oneRepMax, row.backoff90),
    backoff80: kgDa(oneRepMax, row.backoff80),
    pctMoneySet: row.moneySet,
    pctBackoff90: row.backoff90,
    pctBackoff80: row.backoff80,
  };
}

// Serie iniziali di una seduta: 1 money set + 1 back-off 90% + 1 back-off 80%.
// Le ulteriori serie del back-off 80% le aggiunge l'utente (dinamiche).
export function serieRussianBear(oneRepMax, allenamentoIdx) {
  const c = carichiRussianBear(oneRepMax, allenamentoIdx);
  if (c.moneySet <= 0) return [];
  return [
    { kg: c.moneySet,  reps: RB_REPS, ruolo: 'money',     note: `Money set · ${RB_REPS} @ ${c.pctMoneySet}% 1RM (RIR 2-3)` },
    { kg: c.backoff90, reps: RB_REPS, ruolo: 'backoff90', note: `Back-off · ${RB_REPS} @ ${c.pctBackoff90}% 1RM (−10% money)` },
    { kg: c.backoff80, reps: RB_REPS, ruolo: 'backoff80', note: `Back-off · ${RB_REPS} @ ${c.pctBackoff80}% 1RM (−20% money) · continua finché non caleresti a 4 reps` },
  ];
}
