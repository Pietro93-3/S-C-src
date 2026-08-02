// ─── SCHEMA GLADIATOR ─────────────────────────────────────────────────────────
// Schema specialistico ad alto volume/frequenza/intensità, uso temporaneo
// (1-2 blocchi max). 6 settimane · 2 soli esercizi · 3 sessioni/settimana.

export const GLADIATOR_CLUSTER_PREDEFINITI = [
  { id: "g1",  esercizi: ["Panca piana", "Squat"], tag: "Consigliato principianti" },
  { id: "g2",  esercizi: ["Stacco da terra", "Lento avanti (OHP)"], tag: "Consigliato principianti" },
  { id: "g3",  esercizi: ["Stacco da terra", "Panca piana"], tag: "Consigliato principianti" },
  { id: "g4",  esercizi: ["Squat", "Lento avanti (OHP)"], tag: "Consigliato principianti" },
  { id: "g5",  esercizi: ["Squat", "Trazioni zavorrate"] },
  { id: "g6",  esercizi: ["Muscle-up", "Squat"] },
  { id: "g7",  esercizi: ["Muscle-up zavorrati", "Squat"] },
  { id: "g8",  esercizi: ["Muscle-up", "Pistol Squat"] },
  { id: "g9",  esercizi: ["Piegamenti su un braccio", "Stacco da terra"] },
  { id: "g10", esercizi: ["Piegamenti su un braccio", "Squat"] },
  { id: "g11", esercizi: ["Dip zavorrate", "Squat"] },
  { id: "g12", esercizi: ["Dip agli anelli", "Stacco da terra"] },
  { id: "g13", esercizi: ["Dip agli anelli", "Squat frontale"] },
];

// 6 settimane × 3 sessioni — { serie, reps, perc }
// W6: i tre giorni differiscono (5×3@90 · 5×2@95 · 5×1@95)
export const GLADIATOR_SCHEMA = [
  [ // W1
    { serie: 5, reps: 5, perc: 70 },
    { serie: 5, reps: 5, perc: 70 },
    { serie: 5, reps: 5, perc: 70 },
  ],
  [ // W2
    { serie: 5, reps: 5, perc: 80 },
    { serie: 5, reps: 5, perc: 80 },
    { serie: 5, reps: 5, perc: 80 },
  ],
  [ // W3
    { serie: 5, reps: 3, perc: 90 },
    { serie: 5, reps: 3, perc: 90 },
    { serie: 5, reps: 3, perc: 90 },
  ],
  [ // W4
    { serie: 5, reps: 5, perc: 75 },
    { serie: 5, reps: 5, perc: 75 },
    { serie: 5, reps: 5, perc: 75 },
  ],
  [ // W5
    { serie: 5, reps: 5, perc: 85 },
    { serie: 5, reps: 5, perc: 85 },
    { serie: 5, reps: 5, perc: 85 },
  ],
  [ // W6
    { serie: 5, reps: 3, perc: 90 },
    { serie: 5, reps: 2, perc: 95 },
    { serie: 5, reps: 1, perc: 95 },
  ],
];
