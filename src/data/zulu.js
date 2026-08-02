// ─── PROTOCOLLO TITANO 4 (ex Zulu) ────────────────────────────────────────────
// 5 settimane di allenamento + 1 di test (oppure 3 settimane senza test).
// Aumento della forza/ipertrofia. 4 sessioni/settimana (A×2 + B×2).
// Si adatta bene ai programmi con due allenamenti giornalieri.

// Cluster predefiniti — strutturati per giorni A (1 e 4) e B (2 e 5)
export const ZULU_CLUSTER_PREDEFINITI = [
  {
    id: "t4_std",
    tag: "Consigliato",
    A: ["Panca piana", "Squat"],
    B: ["Stacco da terra", "Trazioni zavorrate"],
  },
  {
    id: "t4_rem",
    A: ["Panca piana", "Squat"],
    B: ["Stacco da terra", "Rematore bilanciere"],
  },
  {
    id: "t4_ex1",
    A: ["Military press", "Front squat", "Dip zavorrati", "Squat bulgaro"],
    B: ["Stacco da terra", "Trazioni zavorrate", "Rematore manubri", "Ab Triad"],
  },
  {
    id: "t4_ex2",
    A: ["Panca piana", "Military press", "Trazioni supine", "Rematore manubri"],
    B: ["Squat", "Iperestensioni", "Ab Triad"],
  },
  {
    id: "t4_ex3",
    A: ["Power clean", "Panca piana", "Trazioni zavorrate"],
    B: ["Military press", "Front squat", "Ab Triad"],
  },
];

// ── Schema Standard: settimane 1-5 × 4 sessioni [A¹, B¹, A², B²] ─────────────
// Serie flessibili 3-5. Settimane 1 e 4: reps 5-8 (8 reps per enfasi ipertrofia).
// La 6ª settimana (durata 6) è di test e viene generata a parte.
const W1_STD = [
  { tipo: "A", serie_min: 3, serie_max: 5, reps: "5-8", perc: 70 },
  { tipo: "B", serie_min: 3, serie_max: 5, reps: "5-8", perc: 70 },
  { tipo: "A", serie_min: 3, serie_max: 5, reps: "5-8", perc: 75 },
  { tipo: "B", serie_min: 3, serie_max: 5, reps: "5-8", perc: 75 },
];
const W2_STD = [
  { tipo: "A", serie_min: 3, serie_max: 5, reps: 5, perc: 80 },
  { tipo: "B", serie_min: 3, serie_max: 5, reps: 5, perc: 80 },
  { tipo: "A", serie_min: 3, serie_max: 5, reps: 5, perc: 80 },
  { tipo: "B", serie_min: 3, serie_max: 5, reps: 5, perc: 80 },
];
const W3_STD = [
  { tipo: "A", serie_min: 3, serie_max: 5, reps: 3, perc: 85 },
  { tipo: "B", serie_min: 3, serie_max: 5, reps: 3, perc: 85 },
  { tipo: "A", serie_min: 3, serie_max: 5, reps: 3, perc: 85 },
  { tipo: "B", serie_min: 3, serie_max: 5, reps: 3, perc: 85 },
];

export const T4_SCHEMA_STD = [W1_STD, W2_STD, W3_STD, W1_STD, W2_STD];

// ── VR Step 1: riduzione delle ripetizioni (80% → ×3, 85% → ×1) ──────────────
const W2_VR1 = [
  { tipo: "A", serie_min: 3, serie_max: 5, reps: 3, perc: 80 },
  { tipo: "B", serie_min: 3, serie_max: 5, reps: 3, perc: 80 },
  { tipo: "A", serie_min: 3, serie_max: 5, reps: 3, perc: 80 },
  { tipo: "B", serie_min: 3, serie_max: 5, reps: 3, perc: 80 },
];
const W3_VR1 = [
  { tipo: "A", serie_min: 3, serie_max: 5, reps: 1, perc: 85 },
  { tipo: "B", serie_min: 3, serie_max: 5, reps: 1, perc: 85 },
  { tipo: "A", serie_min: 3, serie_max: 5, reps: 1, perc: 85 },
  { tipo: "B", serie_min: 3, serie_max: 5, reps: 1, perc: 85 },
];

export const T4_SCHEMA_VR1 = [W1_STD, W2_VR1, W3_VR1, W1_STD, W2_VR1];

// ── VR Step 2: riduzione anche delle serie (1-3 nelle settimane pesanti) ─────
const W1_VR2 = [
  { tipo: "A", serie_min: 3, serie_max: 5, reps: "5-8", perc: 70 },
  { tipo: "B", serie_min: 3, serie_max: 5, reps: "5-8", perc: 70 },
  { tipo: "A", serie_min: 3, serie_max: 5, reps: "5-8", perc: 70 },
  { tipo: "B", serie_min: 3, serie_max: 5, reps: "5-8", perc: 70 },
];
const W2_VR2 = [
  { tipo: "A", serie_min: 1, serie_max: 3, reps: 3, perc: 80 },
  { tipo: "B", serie_min: 1, serie_max: 3, reps: 3, perc: 80 },
  { tipo: "A", serie_min: 1, serie_max: 3, reps: 3, perc: 80 },
  { tipo: "B", serie_min: 1, serie_max: 3, reps: 3, perc: 80 },
];
const W3_VR2 = [
  { tipo: "A", serie_min: 1, serie_max: 3, reps: 1, perc: 85 },
  { tipo: "B", serie_min: 1, serie_max: 3, reps: 1, perc: 85 },
  { tipo: "A", serie_min: 1, serie_max: 3, reps: 1, perc: 85 },
  { tipo: "B", serie_min: 1, serie_max: 3, reps: 1, perc: 85 },
];

export const T4_SCHEMA_VR2 = [W1_VR2, W2_VR2, W3_VR2, W1_VR2, W2_VR2];

// ── Lavoro complementare: 3-5×8-10, % per settimana (1 e 4: 65 · 2 e 5: 70 · 3 e 6: 75)
export const T4_COMPL_SCHEMA = [
  { serie_min: 3, serie_max: 5, reps: "8-10", perc: 65 },
  { serie_min: 3, serie_max: 5, reps: "8-10", perc: 70 },
  { serie_min: 3, serie_max: 5, reps: "8-10", perc: 75 },
  { serie_min: 3, serie_max: 5, reps: "8-10", perc: 65 },
  { serie_min: 3, serie_max: 5, reps: "8-10", perc: 70 },
  { serie_min: 3, serie_max: 5, reps: "8-10", perc: 75 },
];

// ── Manipolazione delle serie (facoltativa, solo Standard) ───────────────────
export const T4_SERIE_ASC  = [3, 4, 5, 3, 4];
export const T4_SERIE_DESC = [5, 4, 3, 5, 4];

// ── PRO: primario 2-3RM + un secondario 3-5×8-10 + complementari ─────────────
// pull = "Rematore bilanciere" o "Trazioni zavorrate" (scelta nel setup).
// Giorni [A¹, B¹, A², B²]: { primario, secondario, compl }
export const T4_PRO_GIORNI = (pull) => [
  { primario: "Panca piana",     secondario: pull,              compl: "A" },
  { primario: "Squat",           secondario: "Stacco da terra", compl: "B" },
  { primario: pull,              secondario: "Panca piana",     compl: "A" },
  { primario: "Stacco da terra", secondario: "Squat",           compl: "B" },
];

// Secondari PRO: 3-5×8-10, % per settimana (come i complementari)
export const T4_PRO_SEC_SCHEMA = T4_COMPL_SCHEMA;

// Complementari consigliati per PRO
export const T4_PRO_COMPL_DEFAULT = {
  A: ["Spinte sopra la testa con manubri", "Trazioni supine"],
  B: ["Iperestensioni", "Ab Triad"],
};

// Test settimana 6 — un esercizio per giorno; i giorni A testano gli esercizi
// della sessione A, i giorni B quelli della sessione B.
