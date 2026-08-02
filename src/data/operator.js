// Dati del protocollo Operator (base + varianti)
// Schema: N serie × reps @ % del Training Max, 3 giorni/settimana

// ── Base ────────────────────────────────────────────────────────────────────

export const OPERATOR_PROG_6W = [
  null,
  { reps: 5, pct: 75 },
  { reps: 5, pct: 80 },
  { reps: 3, pct: 85 },
  { reps: 5, pct: 75 },
  { reps: 5, pct: 80 },
  null, // Peak
];

export const OPERATOR_PROG_3W = [
  null,
  { reps: 5, pct: 75 },
  { reps: 5, pct: 80 },
  { reps: 3, pct: 85 },
];

// ── Manipolazione delle serie (facoltativa, solo Standard) ──────────────────
// Numero di serie per settimana di ciclo (index 0 = settimana 1)
export const OPERATOR_SERIE_ASC  = [3, 4, 5, 3, 4];
export const OPERATOR_SERIE_DESC = [5, 4, 3, 5, 4];

// ── AV Step 1: riduzione ripetizioni ────────────────────────────────────────
// Le serie rimangono invariate; le reps scendono nelle settimane ad alta %

export const OPERATOR_AV1_6W = [
  null,
  { reps: 5, pct: 75 },
  { reps: 3, pct: 80 },
  { reps: 1, pct: 85 },
  { reps: 5, pct: 75 },
  { reps: 3, pct: 80 },
  null, // Peak
];

export const OPERATOR_AV1_3W = [
  null,
  { reps: 5, pct: 75 },
  { reps: 3, pct: 80 },
  { reps: 1, pct: 85 },
];

// ── AV Step 2: riduzione serie + ripetizioni ─────────────────────────────────
// serieMax: massimo di serie per quella settimana (null = usa numSerie utente)
// rangeLabel: etichetta del range da mostrare nel DayLog

export const OPERATOR_AV2_6W = [
  null,
  { reps: 5, pct: 75, serieMax: null,  rangeLabel: "3–5" },
  { reps: 3, pct: 80, serieMax: 3,     rangeLabel: "1–3" },
  { reps: 1, pct: 85, serieMax: 3,     rangeLabel: "1–3" },
  { reps: 5, pct: 75, serieMax: null,  rangeLabel: "3–5" },
  { reps: 3, pct: 80, serieMax: 3,     rangeLabel: "1–3" },
  null, // Peak
];

export const OPERATOR_AV2_3W = [
  null,
  { reps: 5, pct: 75, serieMax: null,  rangeLabel: "3–5" },
  { reps: 3, pct: 80, serieMax: 3,     rangeLabel: "1–3" },
  { reps: 1, pct: 85, serieMax: 3,     rangeLabel: "1–3" },
];

// ── ULF: Upper / Lower / Full ───────────────────────────────────────────────
// Tre giorni con esercizi diversi. isMain → progressione principale; !isMain → supp.

export const ULF_G1 = [ // Superiore
  { nome: "Panca piana",        lift: "bench",    tipo: "barbell",            isMain: true  },
  { nome: "Trazioni zavorrate", lift: "pullupZav",tipo: "weighted_bodyweight", isMain: true  },
  { nome: "Rack pull",          lift: "rackpull", tipo: "barbell",            isMain: false },
  { nome: "Iperestensioni",     lift: null,        tipo: "bodyweight",         isMain: false },
  { nome: "Circuito addome",    lift: null,        tipo: "bodyweight",         isMain: false },
];

export const ULF_G3 = [ // Inferiore
  { nome: "Squat",              lift: "squat",    tipo: "barbell",            isMain: true  },
  { nome: "Trazioni zavorrate", lift: "pullupZav",tipo: "weighted_bodyweight", isMain: true  },
  { nome: "Military press",     lift: "military", tipo: "barbell",            isMain: false },
  { nome: "Dip zavorrati",      lift: "dipZav",   tipo: "weighted_bodyweight", isMain: false },
  { nome: "Neck curl",          lift: null,        tipo: "bodyweight",         isMain: false },
];

export const ULF_G5 = [ // Total Body
  { nome: "Panca piana",     lift: "bench", tipo: "barbell", isMain: true },
  { nome: "Squat",           lift: "squat", tipo: "barbell", isMain: true },
  { nome: "Stacco da terra", lift: "dead",  tipo: "barbell", isMain: true, serieRange: "1–5" },
];

// Progressione principale G1/G3 (identiche)
export const ULF_MAIN_G1G3_6W = [
  null,
  { reps: 5, pct: 75 },
  { reps: 5, pct: 80 },
  { reps: 3, pct: 85 },
  { reps: 5, pct: 75 },
  { reps: 3, pct: 80 }, // sett 5: 3 reps (diverso da sett 2)
  null, // Peak
];

export const ULF_MAIN_G1G3_3W = [
  null,
  { reps: 5, pct: 75 },
  { reps: 5, pct: 80 },
  { reps: 3, pct: 85 },
];

// Progressione principale G5 (Total Body) — 80% usa 3-5 reps
export const ULF_MAIN_G5_6W = [
  null,
  { reps: 5, pct: 75 },
  { reps: 5, pct: 80, rangeLabel: "3–5" },
  { reps: 3, pct: 85 },
  { reps: 5, pct: 75 },
  { reps: 5, pct: 80, rangeLabel: "3–5" }, // sett 5: ancora 3-5 reps
  null, // Peak
];

export const ULF_MAIN_G5_3W = [
  null,
  { reps: 5, pct: 75 },
  { reps: 5, pct: 80, rangeLabel: "3–5" },
  { reps: 3, pct: 85 },
];

// Progressione lavoro supplementare (cicla 65/70/75%)
export const ULF_SUPP_6W = [
  null,
  { reps: "8-10", pct: 65 },
  { reps: "8-10", pct: 70 },
  { reps: "8-10", pct: 75 },
  { reps: "8-10", pct: 65 }, // sett 4: riparte da 65%
  { reps: "8-10", pct: 70 },
  { reps: "8-10", pct: 75 },
];

export const ULF_SUPP_3W = [
  null,
  { reps: "8-10", pct: 65 },
  { reps: "8-10", pct: 70 },
  { reps: "8-10", pct: 75 },
];

// Peak ULF (ordine diverso da Base)
export const ULF_PEAK = [
  null,
  { nome: "Panca piana",     lift: "bench" }, // G1
  { nome: "Squat",           lift: "squat" }, // G3
  { nome: "Stacco da terra", lift: "dead"  }, // G5
];

// ── PRO: primario 2-3RM + secondari dinamici ─────────────────────────────────
// Approccio intuitivo in stile RPE con allenamento dinamico. Ogni sessione:
// un sollevamento primario (ramping fino a 2-3RM) + due secondari leggeri
// per potenza esplosiva, tonnellaggio e schemi motori.

export const OPERATOR_PRO_SEC_6W = [
  null,
  { reps: 5, pct: 65 },
  { reps: 5, pct: 70 },
  { reps: 5, pct: 75 },
  { reps: 5, pct: 65 },
  { reps: 5, pct: 70 },
  null, // Test
];

export const OPERATOR_PRO_SEC_3W = OPERATOR_PRO_SEC_6W.slice(0, 4);

// ── IV: Intensità Variabile ──────────────────────────────────────────────────
// G1 e G5 restano pesanti; G3 (metà settimana) diventa giornata leggera
// con 1–3 serie a intensità ridotta. Per intermedi/avanzati.

export const OPERATOR_IV_HEAVY_6W = [
  null,
  { reps: 5, pct: 75 },
  { reps: 5, pct: 80 },
  { reps: 5, pct: 85 },
  { reps: 5, pct: 75 },
  { reps: 5, pct: 80 },
  null, // Test
];

export const OPERATOR_IV_HEAVY_3W = OPERATOR_IV_HEAVY_6W.slice(0, 4);

export const OPERATOR_IV_LIGHT_6W = [
  null,
  { reps: 5, pct: 65, serieMax: 3, rangeLabel: "1–3" },
  { reps: 5, pct: 70, serieMax: 3, rangeLabel: "1–3" },
  { reps: 3, pct: 75, serieMax: 3, rangeLabel: "1–3" },
  { reps: 5, pct: 65, serieMax: 3, rangeLabel: "1–3" },
  { reps: 5, pct: 70, serieMax: 3, rangeLabel: "1–3" },
  null, // Test
];

export const OPERATOR_IV_LIGHT_3W = OPERATOR_IV_LIGHT_6W.slice(0, 4);

// Esercizio focus del Peak per giorno di allenamento (1, 2, 3)
export const OPERATOR_PEAK = [
  null,
  { nome: "Squat",           lift: "squat" },
  { nome: "Panca piana",     lift: "bench" },
  { nome: "Stacco da terra", lift: "dead"  },
];

// ── Esercizi (atomi riutilizzabili) ─────────────────────────────────────────

export const EX = {
  bench:     { nome: "Panca piana",        lift: "bench",     tipo: "barbell"            },
  squat:     { nome: "Squat",              lift: "squat",     tipo: "barbell"            },
  dead:      { nome: "Stacco da terra",    lift: "dead",      tipo: "barbell"            },
  pullupZav: { nome: "Trazioni zavorrate", lift: "pullupZav", tipo: "weighted_bodyweight" },
  rackpull:  { nome: "Rack pull",          lift: "rackpull",  tipo: "barbell"            },
  clean:     { nome: "Power clean",        lift: "clean",     tipo: "barbell"            },
  military:  { nome: "Military press",     lift: "military",  tipo: "barbell"            },
  benchInc:  { nome: "Panca inclinata",    lift: "benchInc",  tipo: "barbell"            },
  frontSq:   { nome: "Front squat",        lift: "frontSq",   tipo: "barbell"            },
  trapDead:  { nome: "Stacco con trapbar", lift: "trapDead",  tipo: "barbell"            },
  sumoSq:    { nome: "Squat sumo",         lift: "sumoSq",    tipo: "barbell"            },
  dipZav:    { nome: "Dip zavorrati",      lift: "dipZav",    tipo: "weighted_bodyweight" },
  chinupZav: { nome: "Chin up zavorrati",  lift: "chinupZav", tipo: "weighted_bodyweight" },
  rematore:  { nome: "Rematore",           lift: "rematore",  tipo: "barbell"            },
  // Landmine — caricati a bilanciere, quindi carichi calcolati a % del 1RM come gli altri
  lmPress:     { nome: "Landmine Press",         lift: "lmPress",     tipo: "barbell" },
  lmPushPress: { nome: "Landmine Push Press",    lift: "lmPushPress", tipo: "barbell" },
  lmThruster:  { nome: "Landmine Thruster",      lift: "lmThruster",  tipo: "barbell" },
  lmSquat:     { nome: "Landmine Squat",         lift: "lmSquat",     tipo: "barbell" },
  lmFrontSq:   { nome: "Landmine Front Squat",   lift: "lmFrontSq",   tipo: "barbell" },
  lmRow:       { nome: "Landmine Rematore",      lift: "lmRow",       tipo: "barbell" },
  lmMeadows:   { nome: "Landmine Meadows Row",   lift: "lmMeadows",   tipo: "barbell" },
  lmRdl:       { nome: "Landmine Stacco rumeno", lift: "lmRdl",       tipo: "barbell" },
};

// Giorni PRO — primario (P) + due secondari (S) + accessori a sensazione
export const PRO_GIORNI = [
  null,
  { primario: EX.squat, secondari: [EX.bench, EX.rematore], accessori: "Addominali + Trazioni" }, // G1
  { primario: EX.bench, secondari: [EX.squat, EX.rematore], accessori: "Addominali + Trazioni" }, // G3
  { primario: EX.dead,  secondari: [EX.bench, EX.rematore], accessori: "Collo + Presa" },          // G5
];

// Cluster predefiniti — ogni cluster definisce g1/g3/g5 per supportare
// sia strutture flat (stesso ogni giorno) che rotating (G5 diverso).
export const OPERATOR_CLUSTERS = [
  {
    id: "standard",
    nome: "Standard — BP / SQ / Trazioni",
    desc: "Il cluster classico. Massimo peso totale per sessione.",
    g1: [EX.bench, EX.squat, EX.pullupZav],
    g3: [EX.bench, EX.squat, EX.pullupZav],
    g5: [EX.bench, EX.squat, EX.pullupZav],
  },
  {
    id: "cluster_a",
    nome: "Cluster A — G5: Clean / BP / Pull",
    desc: "G1/G3 uguale allo Standard. G5 introduce Power clean.",
    g1: [EX.bench, EX.squat,  EX.pullupZav],
    g3: [EX.bench, EX.squat,  EX.pullupZav],
    g5: [EX.clean, EX.bench,  EX.pullupZav],
  },
  {
    id: "cluster_b",
    nome: "Cluster B — Rack pull / G5: Clean",
    desc: "G1/G3: BP / SQ / Rack pull. G5: Clean / BP / Rack pull.",
    g1: [EX.bench, EX.squat,  EX.rackpull],
    g3: [EX.bench, EX.squat,  EX.rackpull],
    g5: [EX.clean, EX.bench,  EX.rackpull],
  },
  {
    id: "cluster_c",
    nome: "Cluster C — Power clean ogni giorno",
    desc: "BP / SQ / Power clean — stesso schema per tutti e 3 i giorni.",
    g1: [EX.bench, EX.squat, EX.clean],
    g3: [EX.bench, EX.squat, EX.clean],
    g5: [EX.bench, EX.squat, EX.clean],
  },
  {
    id: "personalizzato",
    nome: "Personalizzato",
    desc: "Scegli tu gli esercizi per ogni slot.",
    g1: null, g3: null, g5: null,
  },
];

// Alternative per slot nel cluster personalizzato
export const SLOT_PRESS  = [EX.bench, EX.military, EX.benchInc, EX.dipZav, EX.lmPress, EX.lmPushPress, EX.lmThruster];
export const SLOT_SQUAT  = [EX.squat, EX.frontSq, EX.sumoSq, EX.lmSquat, EX.lmFrontSq];
export const SLOT_PULL   = [EX.pullupZav, EX.clean, EX.rackpull, EX.trapDead, EX.dead, EX.chinupZav, EX.rematore, EX.lmRow, EX.lmMeadows, EX.lmRdl];

// Metadati per i campi 1RM nel wizard
export const LIFT_META = {
  bench:     { label: "Panca piana",        wbw: false },
  squat:     { label: "Squat",              wbw: false },
  dead:      { label: "Stacco da terra",    wbw: false },
  pullupZav: { label: "Trazioni zavorrate", wbw: true  },
  rackpull:  { label: "Rack pull",          wbw: false },
  clean:     { label: "Power clean",        wbw: false },
  military:  { label: "Military press",     wbw: false },
  benchInc:  { label: "Panca inclinata",    wbw: false },
  frontSq:   { label: "Front squat",        wbw: false },
  trapDead:  { label: "Stacco con trapbar", wbw: false },
  sumoSq:    { label: "Squat sumo",         wbw: false },
  dipZav:    { label: "Dip zavorrati",      wbw: true  },
  chinupZav: { label: "Chin up zavorrati",  wbw: true  },
  rematore:  { label: "Rematore",           wbw: false },
  lmPress:     { label: "Landmine Press",         wbw: false },
  lmPushPress: { label: "Landmine Push Press",    wbw: false },
  lmThruster:  { label: "Landmine Thruster",      wbw: false },
  lmSquat:     { label: "Landmine Squat",         wbw: false },
  lmFrontSq:   { label: "Landmine Front Squat",   wbw: false },
  lmRow:       { label: "Landmine Rematore",      wbw: false },
  lmMeadows:   { label: "Landmine Meadows Row",   wbw: false },
  lmRdl:       { label: "Landmine Stacco rumeno", wbw: false },
};

// Backward compat — mantenuto per vecchie sessioni salvate
export const PULL_OPTIONS = [
  { id: "pullupZav", nome: "Trazioni zavorrate",     tipo: "weighted_bodyweight", lift: "pullupZav" },
  { id: "rematore",  nome: "Rematore con bilanciere", tipo: "barbell",            lift: "rematore"  },
  { id: "sbarra",    nome: "Trazioni alla sbarra",    tipo: "bodyweight",         lift: "sbarra"    },
];
export function buildCluster(pullId = "pullupZav") {
  const pull = PULL_OPTIONS.find(p => p.id === pullId) || PULL_OPTIONS[0];
  return { id: "standard", g1: [EX.bench, EX.squat, EX[pull.lift] || EX.pullupZav], g3: [EX.bench, EX.squat, EX[pull.lift] || EX.pullupZav], g5: [EX.bench, EX.squat, EX[pull.lift] || EX.pullupZav] };
}
