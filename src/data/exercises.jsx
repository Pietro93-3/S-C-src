// ─── ESERCIZI & GRUPPI MUSCOLARI ──────────────────────────────────────────────
// Dipendenza: data/wods.js (per riconoscere i WOD famosi in groupOf)
import { FAMOUS_WODS } from "./wods.js";

// Colori per gruppo muscolare — usati in tutto il UI.
export const GROUP_COLORS = {
  Legs: "#9BCB2E", Chest: "#3FB950", Back: "#58A6FF",
  Arms: "#F85149", Shoulders: "#F0883E", Core: "#A3A9B1",
};

// Libreria esercizi organizzata per categoria.
export const EXERCISE_CATEGORIES = {
  "Fondamentali": [
    "Squat", "Panca Piana", "Deadlift",
  ],
  "Varianti di Squat": [
    "Squat Highbar", "Squat LowBar", "Front squat",
    "Squat fermo in buca 1s", "Squat fermo in buca 2s", "Squat fermo in buca 3s",
    "Squat a tempo (3s in discesa)", "Pin squat (fermo a metà)", "Squat con sovraccarico (elastici)",
    "Box squat", "Squat Zercher", "Squat sumo",
  ],
  "Varianti di Panca Piana": [
    "Panca piana con manubri", "Panca Inclinata con manubri", "Panca piana pausa al petto 3s",
    "Panca piana presa larga", "Panca paralimpica", "Panca con 2 board", "Panca presa stretta",
    "Panca inclinata con bilanciere", "Panca declinata con bilanciere", "Panca declinata con manubri",
    "Floor press con bilanciere", "Floor press con manubri", "Panca al multipower", "Panca inclinata al multipower",
  ],
  "Varianti di Stacco": [
    "Stacco deficit", "Stacco Rumeno", "Stacco con fermo 1cm da terra", "Stacco con fermo sotto il ginocchio",
    "Stacco con partenza lenta", "Stacco rumeno con manubri", "Tirata dai pin (rack pull)",
    "Stacco sumo", "Stacco a gambe tese con bilanciere", "Stacco a gambe tese con manubri",
    "Stacco presa larga (snatch grip)", "Stacco dai rialzi (block pull)", "Stacco con trapbar",
    "Stacco rumeno a una gamba con manubrio", "Good morning con bilanciere",
  ],
  "Quadricipiti e Glutei": [
    "Affondi con manubri", "Affondi indietro con manubri", "Bulgarian Split Squat", "Step up con manubrio",
    "Hip thrust con bilanciere", "Leg extension", "Leg press orizzontale", "Leg press unilaterale",
    "Hack squat", "Pendulum squat", "Belt squat", "Squat al multipower", "Squat con manubri", "Leg press 45°",
    "Leg extension a una gamba", "Affondi con bilanciere", "Affondi camminata con manubri",
    "Affondi laterali con manubri", "Step up con bilanciere", "Hip thrust alla macchina", "Slanci glutei ai cavi",
    "Pull-through ai cavi", "Macchina abduttori", "Macchina adduttori",
  ],
  "Femorali e Polpacci": [
    "Leg Curl da sdraiato con Manubrio", "Leg Curl alla macchina",
    "Polpacci a gamba singola con manubri", "Polpacci bipodalico con bilanciere", "Polpacci alla Leg Press",
    "Leg curl da seduto", "Leg curl a una gamba", "Iperestensioni", "Reverse hyperextension", "Glute ham raise",
    "Polpacci in piedi alla macchina", "Polpacci da seduto", "Tibiali (tibialis raise)",
  ],
  "Pettorali": [
    "Croci con manubri su panca piana", "Croci con manubri su panca inclinata", "Croci su panca inclinata",
    "Spinte con manubri inclinata", "Chest press", "Croci ai cavi bassi", "Croci ai cavi alti",
    "Dip alle parallele", "Dip",
    "Pectoral machine (pec deck)", "Chest press inclinata", "Croci ai cavi ad altezza petto", "Pullover con manubrio",
  ],
  "Schiena": [
    "Rematore con bilanciere", "Rematore con manubrio", "Rematore a T", "T-Bar Row",
    "Trazioni o tirata con elastico", "Trazioni", "Trazioni Zavorrate", "Lat machine",
    "Lat machine presa larga", "Lat machine presa media", "Pulldown a braccia tese",
    "Shrug con manubri", "Shrug con manubri a busto inclinato avanti",
    "Pulley basso", "Pulley basso presa larga", "Rematore alla macchina", "Rematore con petto appoggiato",
    "Rematore ai cavi a un braccio", "Rematore Pendlay", "Seal row", "Lat machine presa stretta",
    "Lat machine presa supina", "Lat machine presa neutra", "Lat machine a un braccio", "Shrug con bilanciere",
  ],
  "Spalle": [
    "Military Press", "Military press con manubri", "Military press con manubri unilaterale", "Arnold press con manubri",
    "Alzate Laterali", "Alzate laterali su panca inclinata", "Alzate laterali a un braccio", "Alzate laterali ai cavi",
    "Military press da seduto", "Military press al multipower", "Shoulder press alla macchina",
    "Push press con bilanciere", "Push press con manubri", "Z press", "Alzate laterali alla macchina",
    "Alzate frontali", "Alzate posteriori", "Alzate posteriori su panca inclinata", "Alzate posteriori ai cavi",
    "Alzate posteriori alla macchina (reverse pec deck)", "Face pull", "Tirate al mento con bilanciere",
    "Extrarotazioni ai cavi",
  ],
  "Bicipiti": [
    "Curl con bilanciere", "Curl con EZ Bar", "Curl manubri", "Curl manubri panca inclinata",
    "Curl a martello", "Curl ai cavi", "Curl concentrazione",
    "Curl panca Scott", "Spider curl", "Curl alla macchina", "Curl a martello con fune",
    "Curl ai cavi dietro il corpo (Bayesian)", "Curl inverso con bilanciere", "Curl Zottman",
    "Curl dei polsi con bilanciere", "Curl dei polsi inverso",
  ],
  "Tricipiti": [
    "French Press con manubri", "French press con bilanciere EZ", "French press con bilanciere sagomato da sdraiato",
    "French press con bilanciere sagomato su panca inclinata", "Estensione tricipiti sopra la testa con manubrio",
    "Pushdown ai cavi", "Pushdown con fune", "Dip Zavorrati",
    "Pushdown a un braccio", "Pushdown presa inversa", "Estensione tricipiti sopra la testa ai cavi",
    "Kickback con manubrio", "Kickback ai cavi", "JM press", "Macchina per dip da seduto",
  ],
  "Core": [
    "Bicycle Crunch", "Crunch su panca declinata",
    "Crunch ai cavi", "Crunch alla macchina", "Pallof press", "Woodchop ai cavi", "Flessioni laterali con manubrio",
  ],
  "Corpo libero": [
    "Piegamenti", "Piegamenti su ginocchia", "Piegamenti declinati", "Piegamenti diamante",
    "Trazioni a corpo libero", "Trazioni presa supina", "Australian pull-up", "Dip su panca",
    "Air Squat", "Affondi a corpo libero", "Affondi camminata", "Bulgarian split squat corpo libero",
    "Pistol squat", "Hip thrust a corpo libero", "Ponte glutei", "Glute bridge monopodalico",
    "Plank", "Plank laterale", "Mountain climber", "Hollow hold", "Russian twist", "Crunch", "Leg raise",
    "Burpee", "Jumping jack", "Squat jump",
    "Piegamenti con mani rialzate", "Piegamenti presa larga", "Piegamenti pliometrici", "Piegamenti zavorrati",
    "Affondi indietro a corpo libero", "Affondi laterali a corpo libero", "Affondi saltati", "Step up a corpo libero",
    "Cossack squat", "Shrimp squat", "Sissy squat", "Nordic curl", "Polpacci a corpo libero", "Wall sit", "Box jump",
    "Salto in lungo da fermo", "Superman", "Ab wheel", "Sit-up", "V-up", "Crunch inverso", "Leg raise alla sbarra",
    "Ginocchia al petto alla sbarra", "Toes to bar", "Dead bug", "Bird dog", "Flutter kick", "Bear crawl",
    "Copenhagen plank",
  ],
  "Pesistica": [
    "Power clean", "Hang power clean", "Clean", "Clean & Jerk", "Push jerk", "Power snatch", "Hang snatch", "Snatch",
    "High pull con bilanciere", "Overhead squat", "Thruster con bilanciere",
  ],
  "Kettlebell": [
    "Kettlebell Swing", "Kettlebell Swing americano", "Goblet Squat", "Kettlebell Clean", "Kettlebell Clean & Press",
    "Kettlebell Snatch", "Kettlebell Press", "Kettlebell Push Press", "Kettlebell Front Squat",
    "Kettlebell Affondi", "Kettlebell Rematore", "Kettlebell Stacco rumeno", "Turkish Get-up",
    "Kettlebell Halo", "Kettlebell Russian Twist", "Kettlebell Floor Press",
    "Stacco con kettlebell", "Kettlebell Swing a una mano", "Kettlebell Thruster", "Kettlebell High Pull",
    "Kettlebell Gorilla Row", "Kettlebell Windmill",
  ],
  "Landmine": [
    "Landmine Press", "Landmine Press unilaterale", "Landmine Push Press", "Landmine Viking Press",
    "Landmine Thruster", "Landmine Squat", "Landmine Front Squat", "Landmine Affondi",
    "Landmine Stacco rumeno", "Landmine Rematore", "Landmine Rematore unilaterale", "Landmine Meadows Row",
    "Landmine Clean", "Landmine Rotazioni", "Landmine Hack Squat",
  ],
  "Calisthenics": [
    // Trazioni e tirate
    "Trazioni alla fronte", "Trazioni al petto", "Trazioni presa larga", "Trazioni presa stretta",
    "Trazioni presa neutra", "Trazioni archer", "Trazioni L-sit", "Trazioni esplosive",
    "Scapular pull-up", "Muscle-up alla sbarra", "Muscle-up agli anelli", "Front lever row",
    // Spinta
    "Dip alle parallele", "Dip agli anelli", "Piegamenti agli anelli", "Piegamenti archer",
    "Piegamenti pseudo planche", "Piegamenti pike", "Piegamenti in verticale (HSPU)", "HSPU al muro",
    "Piegamenti un braccio (assistiti)",
    // Isometrie — front lever
    "Front lever tuck", "Front lever advanced tuck", "Front lever one leg", "Front lever half lay", "Front lever full",
    // Isometrie — back lever
    "Back lever tuck", "Back lever straddle", "Back lever full",
    // Isometrie — planche e verticale
    "Planche lean", "Planche tuck", "Planche advanced tuck", "Planche straddle", "Planche full",
    "Handstand", "Handstand al muro",
    // Isometrie — core e anelli
    "L-sit", "V-sit", "Human flag", "Dragon flag", "Skin the cat", "Support hold agli anelli",
    "Dead hang", "Trazioni commando", "Trazioni typewriter", "Front lever raise", "Wall walk", "Frog stand",
  ],
};

export const EXERCISE_LIBRARY = Object.values(EXERCISE_CATEGORIES).flat();

// Gruppo muscolare ESPLICITO per ogni categoria.
const CATEGORY_GROUP = {
  "Varianti di Squat": "Legs", "Varianti di Panca Piana": "Chest", "Varianti di Stacco": "Legs",
  "Quadricipiti e Glutei": "Legs", "Femorali e Polpacci": "Legs", "Pettorali": "Chest",
  "Schiena": "Back", "Spalle": "Shoulders", "Bicipiti": "Arms", "Tricipiti": "Arms", "Core": "Core",
  "Corpo libero": "Core", "Pesistica": "Legs", "Kettlebell": "Legs", "Landmine": "Shoulders",
  "Calisthenics": "Back", // le tirate sono l'archetipo: le eccezioni sotto
};

// Override per movimenti a corpo libero/kettlebell il cui gruppo prevalente differisce dalla categoria.
const FREEBODY_GROUP_OVERRIDE = {
  "Piegamenti": "Chest", "Piegamenti su ginocchia": "Chest", "Piegamenti declinati": "Chest", "Piegamenti diamante": "Arms",
  "Trazioni a corpo libero": "Back", "Trazioni presa supina": "Back", "Australian pull-up": "Back", "Dip su panca": "Arms",
  "Air Squat": "Legs", "Affondi a corpo libero": "Legs", "Affondi camminata": "Legs", "Bulgarian split squat corpo libero": "Legs",
  "Pistol squat": "Legs", "Hip thrust a corpo libero": "Legs", "Ponte glutei": "Legs", "Glute bridge monopodalico": "Legs",
  "Mountain climber": "Core", "Burpee": "Legs", "Jumping jack": "Shoulders", "Squat jump": "Legs",
  "Kettlebell Press": "Shoulders", "Kettlebell Push Press": "Shoulders", "Kettlebell Clean & Press": "Shoulders",
  "Kettlebell Snatch": "Shoulders", "Kettlebell Rematore": "Back", "Kettlebell Affondi": "Legs",
  "Kettlebell Floor Press": "Chest", "Turkish Get-up": "Core", "Kettlebell Halo": "Shoulders", "Goblet Squat": "Legs",
  "Piegamenti con mani rialzate": "Chest", "Piegamenti presa larga": "Chest", "Piegamenti pliometrici": "Chest",
  "Piegamenti zavorrati": "Chest", "Affondi indietro a corpo libero": "Legs", "Affondi laterali a corpo libero": "Legs",
  "Affondi saltati": "Legs", "Step up a corpo libero": "Legs", "Cossack squat": "Legs", "Shrimp squat": "Legs",
  "Sissy squat": "Legs", "Nordic curl": "Legs", "Polpacci a corpo libero": "Legs", "Wall sit": "Legs", "Box jump": "Legs",
  "Salto in lungo da fermo": "Legs", "Superman": "Back", "Kettlebell High Pull": "Shoulders", "Kettlebell Gorilla Row": "Back",
  "Kettlebell Windmill": "Core", "Wall walk": "Shoulders", "Frog stand": "Shoulders", "Push jerk": "Shoulders",
  // Landmine — la categoria è Shoulders (il press è l'archetipo): qui solo le eccezioni
  "Landmine Squat": "Legs", "Landmine Front Squat": "Legs", "Landmine Affondi": "Legs",
  "Landmine Stacco rumeno": "Legs", "Landmine Hack Squat": "Legs", "Landmine Clean": "Legs",
  "Landmine Rematore": "Back", "Landmine Rematore unilaterale": "Back", "Landmine Meadows Row": "Back",
  "Landmine Rotazioni": "Core",
  // Calisthenics — la categoria è Back (tirate): qui solo le eccezioni
  "Dip alle parallele": "Chest", "Dip agli anelli": "Chest", "Piegamenti agli anelli": "Chest",
  "Piegamenti archer": "Chest", "Piegamenti pseudo planche": "Shoulders", "Piegamenti pike": "Shoulders",
  "Piegamenti in verticale (HSPU)": "Shoulders", "HSPU al muro": "Shoulders", "Piegamenti un braccio (assistiti)": "Chest",
  "Planche lean": "Shoulders", "Planche tuck": "Shoulders", "Planche advanced tuck": "Shoulders",
  "Planche straddle": "Shoulders", "Planche full": "Shoulders",
  "Handstand": "Shoulders", "Handstand al muro": "Shoulders",
  "L-sit": "Core", "V-sit": "Core", "Human flag": "Core", "Dragon flag": "Core",
  "Support hold agli anelli": "Shoulders",
};

const FUND_GROUP = { "Squat": "Legs", "Panca Piana": "Chest", "Deadlift": "Legs" };

// Mappa nome esercizio → gruppo muscolare (costruita una volta, O(1) in lookup).
export const EXERCISE_GROUP = {};
Object.entries(EXERCISE_CATEGORIES).forEach(([cat, list]) => {
  list.forEach(n => {
    EXERCISE_GROUP[n] = FREEBODY_GROUP_OVERRIDE[n] || (cat === "Fondamentali" ? FUND_GROUP[n] : CATEGORY_GROUP[cat]);
  });
});

// Esercizi isometrici / a tempo: si registrano in secondi, non in ripetizioni.
const TIMED_EXERCISES = new Set([
  "Plank", "Plank laterale", "Hollow hold", "Ponte glutei", "Glute bridge monopodalico",
  "Wall sit", "Hang", "L-sit", "Dead hang",
  "Copenhagen plank", "Frog stand",
  // Isometrie calisthenics
  "Front lever tuck", "Front lever advanced tuck", "Front lever one leg", "Front lever half lay", "Front lever full",
  "Back lever tuck", "Back lever straddle", "Back lever full",
  "Planche lean", "Planche tuck", "Planche advanced tuck", "Planche straddle", "Planche full",
  "Handstand", "Handstand al muro", "V-sit", "Human flag", "Support hold agli anelli",
]);
const CORPO_LIBERO = new Set([...EXERCISE_CATEGORIES["Corpo libero"], ...EXERCISE_CATEGORIES["Calisthenics"]].map(n => n.toLowerCase()));
const pulito = nome => String(nome || "").trim().toLowerCase();
export const aCorpoLibero = nome => CORPO_LIBERO.has(pulito(nome));
// Senza un peso scritto non dice niente. Un nome che non è in libreria non si sa: vale no.
const ANCHE_SENZA = new Set(["trazioni", "dip", "trazioni o tirata con elastico", "iperestensioni", "reverse hyperextension", "glute ham raise", "bicycle crunch", "crunch su panca declinata"]);
const LIBRERIA = new Set(EXERCISE_LIBRARY.map(pulito));
export const vuoleIlPeso = nome => LIBRERIA.has(pulito(nome)) && !aCorpoLibero(nome) && !ANCHE_SENZA.has(pulito(nome));
export const isTimedExercise = (name) => TIMED_EXERCISES.has(name);

// Derivazione gruppo da nome esercizio (con fallback regex per nomi liberi e WOD).
export function groupOf(nome) {
  const base = (nome || "").replace(/\s*\((TUT|Plus Set|Rest pause|Drop set|Cluster|Iso hold)\)/ig, "").trim();
  if (EXERCISE_GROUP[base]) return EXERCISE_GROUP[base];
  if (FAMOUS_WODS.some(w => w.nome === base) || base === "WOD generato") return "Conditioning";
  const n = base.toLowerCase();
  if (/(curl|french|tricip|bicip|hammer|pushdown)/.test(n) && !/\bleg curl\b/.test(n)) return "Arms";
  if (/crunch|plank|bicycle|russian twist|sit.?up|addominal|\bcore\b/.test(n)) return "Core";
  if (/shrug|trapezi/.test(n)) return "Back";
  if (/squat|stacco|deadlift|lunge|affond|\bleg\b|leg press|leg curl|leg extension|polpacc|calf|hip thrust|step up|glute|femoral|quadr/.test(n)) return "Legs";
  if (/military|shoulder|overhead press|alzate|lateral|rear delt|delt|spalle/.test(n)) return "Shoulders";
  if (/trazion|pull.?up|pull up|rematore|row|lat machine|pulley|tirata|dorso/.test(n)) return "Back";
  if (/panca|bench|chest|croci|fly|dip|pectoral|spinte|push.?up/.test(n)) return "Chest";
  return null; // esercizio non riconosciuto: NON conta come Core (Core solo con addominali diretti)
}


// Traduzione chiavi interne gruppo → etichetta UI italiana.
// Le chiavi del DB restano invariate (Legs, Chest, ecc.) — solo la visualizzazione cambia.
export const GROUP_LABELS = {
  Legs:         "Gambe",
  Chest:        "Petto",
  Back:         "Schiena",
  Shoulders:    "Spalle",
  Arms:         "Braccia",
  Core:         "Addome",
  Conditioning: "Conditioning",
};
export const groupLabel = (key) => GROUP_LABELS[key] ?? key;
