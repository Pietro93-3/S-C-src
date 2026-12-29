// ─── LIVELLI DI FORZA ─────────────────────────────────────────────────────────
// Calcolati da noi (strumenti/standardForza.py) sui risultati di gara di OpenPowerlifting,
// di pubblico dominio: 409.851 atleti dal 2015, senza attrezzatura. Il confronto è con chi
// gareggia: Intermedio = più forte di 1 su 20, Avanzato di 1 su 4, Elite di 4 su 5.
//   ln(kg) = a + b·x + c·x²,  x = ln(peso / 75), una curva per livello, uomini e donne a parte
// Non copiare qui tabelle di libri o siti: anche se sono numeri, la raccolta è loro.
const STANDARD = {
  M: {
    squat: { curve: [[4.8409, 1.0506, -1.1919], [5.0662, 0.8455, -0.6512], [5.3318, 0.74, -0.2888]], eta: [0.803, 0.998, 0.909, 0.814, 0.7, 0.548] },
    bench: { curve: [[4.433, 0.9553, -1.015], [4.6481, 0.8579, -0.5307], [4.9276, 0.8062, -0.1833]], eta: [0.771, 1.001, 1.009, 0.935, 0.82, 0.688] },
    dead: { curve: [[5.0431, 0.8562, -1.0095], [5.2432, 0.7049, -0.6579], [5.4755, 0.624, -0.3955]], eta: [0.814, 1.0, 0.931, 0.858, 0.764, 0.647] },
  },
  F: {
    squat: { curve: [[4.3776, 0.2594, -0.9513], [4.6409, 0.3543, -0.6693], [4.9755, 0.44, -0.3593]], eta: [0.818, 1.004, 0.901, 0.795, 0.666, 0.532] },
    bench: { curve: [[3.7706, 0.3296, -0.57], [4.0207, 0.3358, -0.5579], [4.3921, 0.3314, -0.5085]], eta: [0.811, 0.999, 0.978, 0.899, 0.787, 0.678] },
    dead: { curve: [[4.6121, 0.3039, -0.8163], [4.829, 0.3106, -0.5913], [5.1089, 0.2894, -0.4229]], eta: [0.828, 1.002, 0.957, 0.887, 0.795, 0.672] },
  },
};
// Il fattore dell'età vale al centro della fascia, in mezzo si va in linea retta. Fra i 20 e
// i 38 anni la forza è piena.
const CENTRI = [[16, 0], [20, 1], [38, 1], [45, 2], [55, 3], [65, 4], [75, 5]];
const PESI = { M: [52, 125], F: [43, 100] };   // fuori di qui gli atleti sono pochi: vale il bordo

export const LEVEL_LABELS = ["Principiante", "Intermedio", "Avanzato", "Elite"];
export const LEVEL_COLORS = ["#A3A9B1", "#58A6FF", "#F0883E", "#CFEF32"];
const IGNOTO = { label: "—", idx: 0, pct: 0, color: "#8B9199", ratio: 0, next: null };

function fattoreEta(eta, anni) {
  if (anni <= CENTRI[0][0]) return eta[0];
  for (let i = 1; i < CENTRI.length; i++) {
    const [a, fa] = CENTRI[i - 1], [b, fb] = CENTRI[i];
    if (anni <= b) return eta[fa] + (eta[fb] - eta[fa]) * (anni - a) / (b - a);
  }
  return eta.at(-1);
}

// [0, Intermedio, Avanzato, Elite] in kg
export function soglieForza(bwKg, sex, age, liftKey) {
  const s = String(sex).toUpperCase() === "F" ? "F" : "M", dati = STANDARD[s][liftKey];
  if (!dati) return null;
  const x = Math.log(Math.min(PESI[s][1], Math.max(PESI[s][0], bwKg)) / 75), eta = fattoreEta(dati.eta, age);
  return [0, ...dati.curve.map(([a, b, c]) => Math.round(Math.exp(a + b * x + c * x * x) * eta))];
}

// Classifica un 1RM per peso corporeo, sesso ed età. Solo squat, panca e stacco: per le
// altre alzate non ci sono dati di gara.
export function classifyLift(kg, bwKg, sex, age, liftKey) {
  // Guardie su valori biologicamente impossibili: evitiamo classificazioni prive di senso.
  if (!kg || kg <= 0 || !age || age < 10 || age > 100 || !bwKg || bwKg < 20 || bwKg > 400) return IGNOTO;
  const soglie = soglieForza(bwKg, sex, age, liftKey);
  if (!soglie) return IGNOTO;
  const idx = kg >= soglie[3] ? 3 : kg >= soglie[2] ? 2 : kg >= soglie[1] ? 1 : 0;
  const next = idx < 3 ? soglie[idx + 1] : null;
  return {
    label: LEVEL_LABELS[idx], idx, color: LEVEL_COLORS[idx], next, thresholds: soglie,
    // Quanta strada è fatta fra questo livello e il prossimo
    pct: idx >= 3 ? 100 : Math.min(100, Math.max(0, Math.round(((kg - soglie[idx]) / (next - soglie[idx])) * 100))),
    ratio: Math.round((kg / bwKg) * 100) / 100,
  };
}
