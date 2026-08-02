// ─── SCHEMA TITANO 2 STANDARD ─────────────────────────────────────────────────
// 5 settimane di allenamento + 1 di test (oppure 3 settimane).
// Aumento/mantenimento della forza. 2 giorni a settimana.
// Cluster: Panca piana, Squat, Stacco da terra (default) o personalizzato.

export const FIGHTER_CLUSTER_PREDEFINITI = [
  { id: "t2_std",  esercizi: ["Panca piana", "Squat", "Stacco da terra"], tag: "Consigliato" },
  { id: "t2_dip",  esercizi: ["Dip zavorrati", "Trazioni zavorrate", "Front squat"] },
  { id: "t2_mil",  esercizi: ["Military press", "Squat", "Stacco da terra"] },
];

// Volume ridotto per esercizio nel Titano 2 — dal doc: "Stacco da terra (1-3 serie)".
// Gli altri sollevamenti del cluster restano a 3-5 serie.
export const FIGHTER_SERIE_RIDOTTE = {
  "Stacco da terra": { serie_min: 1, serie_max: 3 },
};

// ── Schema base: serie flessibili 3–5 (nessuna manipolazione) ────────────────
// 5 settimane × 2 sessioni — { serie_min, serie_max, reps, perc }
export const FIGHTER_SCHEMA = [
  [{ serie_min: 3, serie_max: 5, reps: 5, perc: 75 }, { serie_min: 3, serie_max: 5, reps: 5, perc: 75 }],
  [{ serie_min: 3, serie_max: 5, reps: 5, perc: 80 }, { serie_min: 3, serie_max: 5, reps: 5, perc: 80 }],
  [{ serie_min: 3, serie_max: 5, reps: 5, perc: 85 }, { serie_min: 3, serie_max: 5, reps: 5, perc: 85 }],
  [{ serie_min: 3, serie_max: 5, reps: 5, perc: 75 }, { serie_min: 3, serie_max: 5, reps: 5, perc: 75 }],
  [{ serie_min: 3, serie_max: 5, reps: 5, perc: 80 }, { serie_min: 3, serie_max: 5, reps: 5, perc: 80 }],
];

// ── Serie ascendenti: 3-4-5-3-4 ─────────────────────────────────────────────
export const FIGHTER_SCHEMA_ASC = [
  [{ serie: 3, reps: 5, perc: 75 }, { serie: 3, reps: 5, perc: 75 }],
  [{ serie: 4, reps: 5, perc: 80 }, { serie: 4, reps: 5, perc: 80 }],
  [{ serie: 5, reps: 5, perc: 85 }, { serie: 5, reps: 5, perc: 85 }],
  [{ serie: 3, reps: 5, perc: 75 }, { serie: 3, reps: 5, perc: 75 }],
  [{ serie: 4, reps: 5, perc: 80 }, { serie: 4, reps: 5, perc: 80 }],
];

// ── Serie discendenti: 5-4-3-5-4 ────────────────────────────────────────────
export const FIGHTER_SCHEMA_DESC = [
  [{ serie: 5, reps: 5, perc: 75 }, { serie: 5, reps: 5, perc: 75 }],
  [{ serie: 4, reps: 5, perc: 80 }, { serie: 4, reps: 5, perc: 80 }],
  [{ serie: 3, reps: 5, perc: 85 }, { serie: 3, reps: 5, perc: 85 }],
  [{ serie: 5, reps: 5, perc: 75 }, { serie: 5, reps: 5, perc: 75 }],
  [{ serie: 4, reps: 5, perc: 80 }, { serie: 4, reps: 5, perc: 80 }],
];

// Schema abbreviato: 3 settimane (solo W1-W3)
export const FIGHTER_SCHEMA_3W = FIGHTER_SCHEMA.slice(0, 3);
export const FIGHTER_SCHEMA_ASC_3W = FIGHTER_SCHEMA_ASC.slice(0, 3);
export const FIGHTER_SCHEMA_DESC_3W = FIGHTER_SCHEMA_DESC.slice(0, 3);

// ─── VARIANTI: FR / PO / WC ──────────────────────────────────────────────────

// FR: Forza Resistente — progressione reps per il 3° giorno (6 settimane)
export const FIGHTER_FR_SCHEMA = [
  { serie_min: 3, serie_max: 5, reps: 15 },
  { serie_min: 3, serie_max: 5, reps: 20 },
  { serie_min: 3, serie_max: 5, reps: 25 },
  { serie_min: 3, serie_max: 5, reps: 20 },
  { serie_min: 3, serie_max: 5, reps: 25 },
  { serie_min: 3, serie_max: 5, reps: 30 },
];

// Complementari (solo FR) — progressione % per i giorni Titano 2
export const FIGHTER_COMPL_SCHEMA = [
  { serie_min: 3, serie_max: 5, reps: "8-10", perc: 65 },
  { serie_min: 3, serie_max: 5, reps: "8-10", perc: 70 },
  { serie_min: 3, serie_max: 5, reps: "8-10", perc: 75 },
  { serie_min: 3, serie_max: 5, reps: "8-10", perc: 65 },
  { serie_min: 3, serie_max: 5, reps: "8-10", perc: 70 },
  { serie_min: 3, serie_max: 5, reps: "8-10", perc: 75 },
];

// PO: Potenza — 2 sessioni alternate preset
export const FIGHTER_PO_SESSIONI = [
  {
    label: "Sessione 1",
    esercizi: [
      { nome: "Power clean", tipo: "solo" },
      { nome: "Squat", tipo: "pair", pair: "Jump squat", pairBW: true },
      { nome: "Panca piana", tipo: "pair", pair: "Piegamenti pliometrici", pairBW: true },
    ],
  },
  {
    label: "Sessione 2",
    esercizi: [
      { nome: "Push press", tipo: "solo" },
      { nome: "Rematore bilanciere", tipo: "pair", pair: "Pendlay row", pairBW: false },
      { nome: "Squat", tipo: "pair", pair: "Jump squat", pairBW: true },
    ],
  },
];

// Progressione PO: ciclo di 3 settimane
export const FIGHTER_PO_SCHEMA = [
  { solo: { serie: 3, reps: 3, perc: 65 }, pair: { serie: 3, reps: 5 }, mainPerc: 85, mainReps: 2 },
  { solo: { serie: 4, reps: 2, perc: 70 }, pair: { serie: 4, reps: 4 }, mainPerc: 85, mainReps: 2 },
  { solo: { serie: 5, reps: 1, perc: 75 }, pair: { serie: 5, reps: 3 }, mainPerc: 85, mainReps: 2 },
];
