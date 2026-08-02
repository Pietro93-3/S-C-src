// ─── METODO EVAt (per squat e stacco) ─────────────────────────────────────────
// Regole BLINDATE (confermate esplicitamente):
//   - base = 70% del 1RM (già noto: si arriva a EVAt da protocolli precedenti).
//     6 serie da 6 ripetizioni (6×6) a quel carico. L'app propone il 70%;
//     l'eventuale scalo manuale al 67% è a discrezione dell'utente (non generato).
//   - incremento e recupero per fascia di CARICO DI LAVORO (non di 1RM):
//       50-90 kg  → +2,5 kg · rec 2'30''-3'
//       90-140 kg → +5 kg   · rec 3'
//       >140 kg   → +10 kg  · rec 3'-4'
//     L'intestazione della tabella dice "Kg 1RM", ma l'esempio del documento la
//     smentisce: con un massimale di 150 kg (fascia >140 → +10) gli incrementi
//     mostrati sono di +5, coerenti con il carico di lavoro di 105 kg
//     (fascia 90-140). La fascia si legge quindi sul carico effettivo.
//   - progressione: ogni settimana una serie in più (dalla prima) riceve un
//     incremento cumulativo. La serie n alla settimana w (1-based) sale di:
//       carico(n, w) = base + inc × max(0, w − n)
//     Su 6 settimane la 6ª serie resta sempre al base (max(0, w−6)=0 per w≤6).

export const EVAT_NUM_SERIE = 6;
export const EVAT_REPS = 6;

// Base 6×6: 70% del 1RM, arrotondato a 0.5 kg.
export function baseEvat(oneRepMax) {
  const rm = Number(oneRepMax) || 0;
  if (rm <= 0) return 0;
  return Math.round((rm * 0.70) * 2) / 2;
}

// Fascia della tabella, letta sul carico di lavoro. Confini: estremo inferiore incluso.
function fasciaEvat(caricoLavoro) {
  const c = Number(caricoLavoro) || 0;
  if (c <= 0) return null;
  if (c < 90) return { inc: 2.5, rec: "2'30''-3'" };  // 50-90
  if (c < 140) return { inc: 5, rec: "3'" };          // 90-140
  return { inc: 10, rec: "3'-4'" };                   // >140
}

// Incremento in kg: si legge sul carico di lavoro (base 70%), non sul massimale.
export function incrementoEvat(oneRepMax) {
  const f = fasciaEvat(baseEvat(oneRepMax));
  return f ? f.inc : 0;
}

// Recupero fra le serie, dalla stessa fascia dell'incremento.
export function recuperoEvat(oneRepMax) {
  const f = fasciaEvat(baseEvat(oneRepMax));
  return f ? f.rec : null;
}

// Carico di una serie. serieIdx 0-based, settimana 1-based.
export function caricoEvat(base, inc, serieIdx, settimana1based) {
  const b = Number(base) || 0;
  if (b <= 0) return 0;
  const n = serieIdx + 1;                       // serie 1-based
  const k = Math.max(0, settimana1based - n);   // settimane in cui è stata incrementata
  const kg = b + (Number(inc) || 0) * k;
  return Math.round(kg * 2) / 2;
}

// Tutti i carichi di una settimana (6 serie), dato il 1RM e la settimana 1-based.
export function carichiEvat(oneRepMax, settimana1based, numSerie = EVAT_NUM_SERIE) {
  const base = baseEvat(oneRepMax);
  const inc = incrementoEvat(oneRepMax);
  const out = [];
  for (let i = 0; i < numSerie; i++) out.push(caricoEvat(base, inc, i, settimana1based));
  return out;
}
