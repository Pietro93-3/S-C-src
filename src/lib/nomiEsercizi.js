// ─── NOMI DEGLI ESERCIZI IN INGLESE ───────────────────────────────────────────
// SOLO A SCHERMO. Nel diario, nei protocolli e nei calcoli il nome resta quello
// italiano, perché lì il nome è la CHIAVE: "l'ultima volta", i record, i carichi
// di riferimento e il gruppo muscolare si ritrovano per nome. Rinominare i dati
// avrebbe spezzato in due lo storico di chi si allena da mesi.
//
// Quindi: si salva e si confronta il nome originale, si passa di qui soltanto
// nel momento in cui lo si scrive sullo schermo.
//
//   nomeEn(nome)    → un nome (o più nomi uniti da +, ·, /). Se non è in elenco
//                     torna com'è: gli esercizi scritti dall'utente non si toccano.
//   testoEn(testo)  → una riga di circuito: traduce gli esercizi dentro la frase.
//   chiaveNome(t)   → il contrario: da "Bench press" alla chiave "Panca Piana".
//   corrisponde()   → ricerca che trova sia l'inglese sia l'italiano.

import { linguaNomi } from "./preferenze.js";

const NOMI = {
  // Fondamentali
  "squat": "Squat", "back squat": "Back squat",
  "panca piana": "Bench press", "panca": "Bench press",
  "deadlift": "Deadlift", "stacco da terra": "Deadlift", "stacco": "Deadlift",
  // Squat
  "squat highbar": "High-bar squat", "squat lowbar": "Low-bar squat", "front squat": "Front squat", "squat frontale": "Front squat",
  "squat fermo in buca 1s": "Pause squat (1s)", "squat fermo in buca 2s": "Pause squat (2s)", "squat fermo in buca 3s": "Pause squat (3s)",
  "squat a tempo (3s in discesa)": "Tempo squat (3s descent)", "pin squat (fermo a metà)": "Pin squat (mid-range)",
  "squat con sovraccarico (elastici)": "Banded squat", "squat sumo": "Sumo squat", "squat bulgaro": "Bulgarian split squat",
  "squat con manubri": "Dumbbell squat",
  // Panca
  "panca piana con manubri": "Dumbbell bench press", "panca inclinata": "Incline bench press",
  "panca inclinata con bilanciere": "Incline barbell bench press",
  "panca inclinata con manubri": "Incline dumbbell bench press", "panca inclinata manubri": "Incline dumbbell bench press",
  "panca piana pausa al petto 3s": "Paused bench press (3s)", "panca piana presa larga": "Wide-grip bench press",
  "panca paralimpica": "Para bench press", "panca con 2 board": "2-board press", "panca presa stretta": "Close-grip bench press",
  "panca o floor press": "Bench press or floor press", "panca o floor press con manubri": "Dumbbell bench press or floor press",
  // Stacco
  "stacco deficit": "Deficit deadlift", "stacco rumeno": "Romanian deadlift",
  "stacco con fermo 1cm da terra": "Paused deadlift (1 cm off the floor)", "stacco con fermo sotto il ginocchio": "Paused deadlift (below the knee)",
  "stacco con partenza lenta": "Slow-start deadlift", "stacco rumeno con manubri": "Dumbbell Romanian deadlift",
  "tirata dai pin (rack pull)": "Rack pull", "stacco con trapbar": "Trap bar deadlift",
  "stacco a gambe tese con manubri": "Dumbbell stiff-leg deadlift", "stacco a gambe tese manubri": "Dumbbell stiff-leg deadlift",
  "stacco con kettlebell": "Kettlebell deadlift", "stacchi rumeni (romanian deadlift)": "Romanian deadlift",
  // Quadricipiti e glutei
  "affondi": "Lunge", "affondi (lunges)": "Lunge", "affondi con manubri": "Dumbbell lunge", "affondi indietro con manubri": "Dumbbell reverse lunge",
  "bulgarian split squat": "Bulgarian split squat", "step up con manubrio": "Dumbbell step-up", "hip thrust con bilanciere": "Barbell hip thrust",
  "leg press orizzontale": "Horizontal leg press", "leg press unilaterale": "Single-leg press",
  // Femorali e polpacci
  "leg curl da sdraiato con manubrio": "Lying dumbbell leg curl", "leg curl alla macchina": "Machine leg curl",
  "polpacci a gamba singola con manubri": "Single-leg dumbbell calf raise", "polpacci bipodalico con bilanciere": "Barbell calf raise",
  "polpacci alla leg press": "Leg press calf raise",
  // Petto
  "croci con manubri": "Dumbbell fly", "croci manubri": "Dumbbell fly",
  "croci con manubri su panca piana": "Flat dumbbell fly", "croci manubri su panca piana": "Flat dumbbell fly",
  "croci con manubri su panca inclinata": "Incline dumbbell fly", "croci su panca inclinata": "Incline fly",
  "spinte con manubri inclinata": "Incline dumbbell press", "croci ai cavi bassi": "Low cable fly", "croci ai cavi alti": "High cable fly",
  "dip alle parallele": "Parallel bar dip", "dips (parallele)": "Parallel bar dip",
  // Schiena
  "rematore": "Row", "rematore (row)": "Row", "rematore con bilanciere": "Barbell row", "rematore bilanciere": "Barbell row", "rematore (bilanciere)": "Barbell row",
  "rematore con manubrio": "Single-arm dumbbell row", "rematore con manubri": "Dumbbell row", "rematore manubri": "Dumbbell row",
  "rematore (manubri)": "Dumbbell row", "rematore con manubri (rows)": "Dumbbell row",
  "rematore a t": "T-row", "t-bar row": "T-bar row", "rematore t-bar": "T-bar row", "rematore con t-bar": "T-bar row",
  "trazioni o tirata con elastico": "Banded pull-up or pulldown", "trazioni": "Pull-up", "trazioni alla sbarra": "Pull-up",
  "trazioni zavorrate": "Weighted pull-up", "trazioni prone": "Overhand pull-up", "trazione prone": "Overhand pull-up", "trazioni supine": "Chin-up",
  "lat machine": "Lat pulldown", "lat machine presa larga": "Wide-grip lat pulldown", "lat machine presa media": "Medium-grip lat pulldown",
  "pulldown a braccia tese": "Straight-arm pulldown", "shrug con manubri": "Dumbbell shrug",
  "shrug con manubri a busto inclinato avanti": "Bent-over dumbbell shrug", "scrollate (shrugs)": "Shrug",
  "iperestensioni": "Back extension", "back extensions (iperestensioni)": "Back extension",
  // Spalle
  "military press": "Military press", "lento avanti (ohp)": "Overhead press (OHP)",
  "military press con manubri": "Dumbbell military press", "military press con manubri unilaterale": "Single-arm dumbbell military press",
  "arnold press con manubri": "Dumbbell Arnold press", "push press con manubri": "Dumbbell push press", "push press (manubri)": "Dumbbell push press",
  "spinte sopra la testa con manubri": "Dumbbell overhead press", "spinte sopra la testa manubri": "Dumbbell overhead press",
  "spinte sopra la testa (manubri)": "Dumbbell overhead press", "spinte in alto manubri": "Dumbbell overhead press",
  "alzate laterali": "Lateral raise", "alzate frontali": "Front raise", "alzate posteriori": "Rear delt raise",
  "alzate posteriori su panca inclinata": "Incline rear delt raise", "alzate laterali su panca inclinata": "Incline lateral raise",
  "alzate laterali a un braccio": "Single-arm lateral raise", "alzate laterali ai cavi": "Cable lateral raise",
  "floor press (manubri)": "Dumbbell floor press", "distensioni a terra a un braccio (single arm floor press)": "Single-arm floor press",
  // Braccia
  "curl con bilanciere": "Barbell curl", "curl bilanciere": "Barbell curl", "curl con ez bar": "EZ-bar curl",
  "curl manubri": "Dumbbell curl", "curl con manubri": "Dumbbell curl", "curl manubri panca inclinata": "Incline dumbbell curl",
  "curl a martello": "Hammer curl", "curl ai cavi": "Cable curl", "curl concentrazione": "Concentration curl",
  "french press con manubri": "Dumbbell French press", "french press manubri": "Dumbbell French press", "french con manubri": "Dumbbell French press",
  "french bilanciere": "Barbell French press", "french con bilanciere": "Barbell French press",
  "french press con bilanciere ez": "EZ-bar French press", "french press con bilanciere sagomato da sdraiato": "Lying EZ-bar French press",
  "french press con bilanciere sagomato su panca inclinata": "Incline EZ-bar French press",
  "estensione tricipiti sopra la testa con manubrio": "Overhead dumbbell triceps extension",
  "pushdown ai cavi": "Cable pushdown", "pushdown con fune": "Rope pushdown",
  "chin up zavorrati": "Weighted chin-up", "dip zavorrati": "Weighted dip", "dip zavorrate": "Weighted dip",
  // Core
  "crunch su panca declinata": "Decline crunch", "addominali": "Abs", "circuito addome": "Ab circuit",
  "sollevamento gambe da sdraiati": "Lying leg raise",
  // Corpo libero
  "piegamenti": "Push-up", "piegamenti (push-ups)": "Push-up", "piegamenti su ginocchia": "Knee push-up", "piegamenti declinati": "Decline push-up",
  "piegamenti diamante": "Diamond push-up", "piegamenti pliometrici": "Plyo push-up", "piegamenti su un braccio": "One-arm push-up",
  "trazioni a corpo libero": "Bodyweight pull-up", "trazioni presa supina": "Chin-up", "dip su panca": "Bench dip",
  "affondi a corpo libero": "Bodyweight lunge", "affondi camminata": "Walking lunge",
  "bulgarian split squat corpo libero": "Bodyweight Bulgarian split squat", "hip thrust a corpo libero": "Bodyweight hip thrust",
  "ponte glutei": "Glute bridge", "glute bridge monopodalico": "Single-leg glute bridge", "plank laterale": "Side plank",
  "kipping pull-ups o inverted rows": "Kipping pull-up or inverted row",
  // Kettlebell
  "kettlebell swing americano": "American kettlebell swing", "kettlebell affondi": "Kettlebell lunge", "kettlebell rematore": "Kettlebell row",
  "kettlebell stacco rumeno": "Kettlebell Romanian deadlift",
  // Landmine
  "landmine press unilaterale": "Single-arm landmine press", "landmine affondi": "Landmine lunge", "landmine stacco rumeno": "Landmine Romanian deadlift",
  "landmine rematore": "Landmine row", "landmine rematore unilaterale": "Single-arm landmine row", "landmine rotazioni": "Landmine rotation",
  // Calisthenics
  "trazioni alla fronte": "Forehead-to-bar pull-up", "trazioni al petto": "Chest-to-bar pull-up", "trazioni presa larga": "Wide-grip pull-up",
  "trazioni presa stretta": "Close-grip pull-up", "trazioni presa neutra": "Neutral-grip pull-up", "trazioni archer": "Archer pull-up",
  "trazioni l-sit": "L-sit pull-up", "trazioni esplosive": "Explosive pull-up", "trazioni pliometriche": "Plyo pull-up",
  "muscle-up alla sbarra": "Bar muscle-up", "muscle-up agli anelli": "Ring muscle-up", "muscle-up zavorrati": "Weighted muscle-up",
  "dip agli anelli": "Ring dip", "piegamenti agli anelli": "Ring push-up", "piegamenti archer": "Archer push-up",
  "piegamenti pseudo planche": "Pseudo planche push-up", "piegamenti pike": "Pike push-up",
  "piegamenti in verticale (hspu)": "Handstand push-up (HSPU)", "hspu al muro": "Wall HSPU",
  "piegamenti un braccio (assistiti)": "Assisted one-arm push-up", "handstand al muro": "Wall handstand",
  "support hold agli anelli": "Ring support hold",
  // Aggiunti alla libreria nella v116
  "squat zercher": "Zercher squat", "panca declinata con bilanciere": "Decline barbell bench press",
  "panca declinata con manubri": "Decline dumbbell bench press", "floor press con bilanciere": "Barbell floor press",
  "floor press con manubri": "Dumbbell floor press", "panca al multipower": "Smith machine bench press",
  "panca inclinata al multipower": "Smith machine incline bench press", "stacco sumo": "Sumo deadlift",
  "stacco a gambe tese con bilanciere": "Barbell stiff-leg deadlift",
  "stacco presa larga (snatch grip)": "Snatch-grip deadlift", "stacco dai rialzi (block pull)": "Block pull",
  "stacco rumeno a una gamba con manubrio": "Single-leg dumbbell Romanian deadlift",
  "good morning con bilanciere": "Barbell good morning", "squat al multipower": "Smith machine squat",
  "leg press 45°": "45° leg press", "leg extension a una gamba": "Single-leg extension",
  "affondi con bilanciere": "Barbell lunge", "affondi camminata con manubri": "Dumbbell walking lunge",
  "affondi laterali con manubri": "Dumbbell lateral lunge", "step up con bilanciere": "Barbell step-up",
  "hip thrust alla macchina": "Machine hip thrust", "slanci glutei ai cavi": "Cable glute kickback",
  "pull-through ai cavi": "Cable pull-through", "macchina abduttori": "Hip abduction machine",
  "macchina adduttori": "Hip adduction machine", "leg curl da seduto": "Seated leg curl",
  "leg curl a una gamba": "Single-leg curl", "polpacci in piedi alla macchina": "Standing machine calf raise",
  "polpacci da seduto": "Seated calf raise", "tibiali (tibialis raise)": "Tibialis raise",
  "pectoral machine (pec deck)": "Pec deck", "chest press inclinata": "Incline chest press",
  "croci ai cavi ad altezza petto": "Mid cable fly", "pullover con manubrio": "Dumbbell pullover",
  "pulley basso": "Seated cable row", "pulley basso presa larga": "Wide-grip seated cable row",
  "rematore alla macchina": "Machine row", "rematore con petto appoggiato": "Chest-supported row",
  "rematore ai cavi a un braccio": "Single-arm cable row", "rematore pendlay": "Pendlay row",
  "lat machine presa stretta": "Close-grip lat pulldown", "lat machine presa supina": "Underhand lat pulldown",
  "lat machine presa neutra": "Neutral-grip lat pulldown", "lat machine a un braccio": "Single-arm lat pulldown",
  "shrug con bilanciere": "Barbell shrug", "military press da seduto": "Seated military press",
  "military press al multipower": "Smith machine military press", "shoulder press alla macchina": "Machine shoulder press",
  "push press con bilanciere": "Barbell push press", "alzate laterali alla macchina": "Machine lateral raise",
  "alzate posteriori ai cavi": "Cable rear delt fly", "alzate posteriori alla macchina (reverse pec deck)": "Reverse pec deck",
  "tirate al mento con bilanciere": "Barbell upright row", "extrarotazioni ai cavi": "Cable external rotation",
  "curl panca scott": "Preacher curl", "curl alla macchina": "Machine biceps curl",
  "curl a martello con fune": "Rope hammer curl", "curl ai cavi dietro il corpo (bayesian)": "Bayesian curl",
  "curl inverso con bilanciere": "Reverse barbell curl", "curl zottman": "Zottman curl",
  "curl dei polsi con bilanciere": "Barbell wrist curl", "curl dei polsi inverso": "Reverse wrist curl",
  "pushdown a un braccio": "Single-arm pushdown", "pushdown presa inversa": "Reverse-grip pushdown",
  "estensione tricipiti sopra la testa ai cavi": "Overhead cable triceps extension",
  "kickback con manubrio": "Dumbbell triceps kickback", "kickback ai cavi": "Cable triceps kickback",
  "macchina per dip da seduto": "Seated dip machine", "crunch ai cavi": "Cable crunch",
  "crunch alla macchina": "Machine crunch", "woodchop ai cavi": "Cable woodchop",
  "flessioni laterali con manubrio": "Dumbbell side bend", 
  "piegamenti con mani rialzate": "Incline push-up", "piegamenti presa larga": "Wide push-up",
  "piegamenti zavorrati": "Weighted push-up", "affondi indietro a corpo libero": "Bodyweight reverse lunge",
  "affondi laterali a corpo libero": "Bodyweight lateral lunge", "affondi saltati": "Jumping lunge",
  "step up a corpo libero": "Bodyweight step-up", "polpacci a corpo libero": "Bodyweight calf raise",
  "salto in lungo da fermo": "Standing broad jump", "crunch inverso": "Reverse crunch",
  "leg raise alla sbarra": "Hanging leg raise", "ginocchia al petto alla sbarra": "Hanging knee raise",
  "kettlebell swing a una mano": "Single-arm kettlebell swing", "trazioni commando": "Commando pull-up",
  "trazioni typewriter": "Typewriter pull-up", "high pull con bilanciere": "Barbell high pull",
  "thruster con bilanciere": "Barbell thruster",
};

const norm = t => String(t ?? "").trim().toLowerCase().replace(/\s+/g, " ");
const SUFFISSO = /\s*\((TUT|Plus Set|Rest pause|Drop set|Cluster|Iso hold)\)$/i;

function esatto(nome) {
  const diretto = NOMI[norm(nome)];
  if (diretto) return diretto;
  const suff = String(nome).match(SUFFISSO);
  const base = suff && NOMI[norm(String(nome).replace(SUFFISSO, ""))];
  return base ? `${base} ${suff[0].trim()}` : null;
}

// Quelli che la libreria salva già in inglese, per chi li vuole vedere in italiano. Gli altri
// (Face pull, Hack squat…) in palestra si chiamano così anche da noi.
const ITALIANI = {
  "deadlift": "Stacco da terra", "front squat": "Squat frontale", "australian pull-up": "Trazioni australiane",
  "scapular pull-up": "Trazioni scapolari", "squat jump": "Squat con salto", "leg raise": "Sollevamento gambe",
  "wall sit": "Sedia al muro", "handstand": "Verticale", "dead hang": "Sospensione alla sbarra", "human flag": "Bandiera umana",
};
const inItaliano = nome => ITALIANI[norm(nome)] || nome;

// Il nome da mostrare: in inglese, o in italiano se si è scelto così nelle impostazioni.
// Per confrontare o cercare usare inInglese(), che non dipende dalla scelta.
export const nomeEn = nome => (typeof nome === "string" && linguaNomi === "it" ? inItaliano(nome) : inInglese(nome));

export function inInglese(nome) {
  if (typeof nome !== "string" || !nome) return nome;
  const uno = esatto(nome);
  if (uno) return uno;
  // "Superset: Affondi + Stacco a gambe tese con manubri", "Panca / Squat"
  const pre = nome.match(/^Superset:\s*/i)?.[0] || "";
  const parti = nome.slice(pre.length).split(/(\s\+\s|\s·\s|\s\/\s)/);
  if (!pre && parti.length === 1) return nome;
  return pre + parti.map((p, i) => (i % 2 ? p : esatto(p) || p)).join("");
}

// Dentro una frase: prima le forme lunghe, poi quelle corte. La maiuscola segue
// quella dell'originale. "Corsa" si traduce solo quando è una voce del circuito
// ("Corsa 400m"), non quando è una parola del discorso ("20' di corsa").
const FRASI = [
  ["plank laterale (?:sinistro|sx)", "left side plank"], ["plank laterale (?:destro|dx)", "right side plank"], ["plank laterale", "side plank"],
  ["piegamenti pliometrici", "plyo push-up"], ["piegamenti su un braccio", "one-arm push-up"], ["piegamenti", "push-up"],
  ["trazion[ei] pliometric(?:he|a)", "plyo pull-up"], ["trazioni esplosive al petto", "explosive chest-to-bar pull-up"],
  ["trazioni zavorrate", "weighted pull-up"], ["trazioni a corpo libero", "bodyweight pull-up"], ["trazioni alla sbarra", "pull-up"], ["trazioni", "pull-up"],
  ["affondi saltati(?: pliometrici)?", "jumping lunge"], ["affondi camminati", "walking lunge"], ["affondi alternati", "alternating lunge"], ["affondi", "lunge"],
  ["stacchi da terra", "deadlift"], ["stacchi rumeni", "Romanian deadlift"], ["stacchi", "deadlift"], ["stacco da terra", "deadlift"],
  ["distensioni su panca piana", "bench press"], ["panca piana", "bench press"], ["panca inclinata", "incline bench press"], ["(?<!su |sulla |alla )panca", "bench press"], ["stacco", "deadlift"],
  ["iperestensioni a terra", "floor back extension"], ["iperestensioni", "back extension"],
  ["lanci (?:con |della |di )?palla medica sopra la testa", "overhead med ball throw"], ["lanci (?:con |della |di )?palla medica", "med ball throw"],
  ["salti su box alto", "high box jump"], ["salti sul box", "box jump"], ["salti in lungo da fermo", "standing broad jump"],
  ["doppi salti con la corda", "double-under"], ["salto (?:della|con la) corda", "jump rope"],
  ["crunch inversi", "reverse crunch"], ["ginocchia al gomito", "knees-to-elbow"], ["barchetta", "hollow hold"],
  ["push[- ]press con bilanciere(?! o )", "barbell push press"], ["push[- ]press con manubri(?! o )", "dumbbell push press"], ["push[- ]press bilanciere", "barbell push press"],
  ["squat frontale", "front squat"], ["rematore", "row"],
].map(([it, en]) => [new RegExp(`(?<![\\p{L}-])${it}(?![\\p{L}])`, "giu"), en]);

const comeOriginale = (orig, en) => {
  if (orig.length > 3 && orig === orig.toUpperCase()) return en.toUpperCase();
  return orig[0] === orig[0].toUpperCase() ? en[0].toUpperCase() + en.slice(1) : en;
};

export function testoEn(testo) {
  if (typeof testo !== "string" || !testo) return testo;
  if (linguaNomi === "it") return inItaliano(testo);
  const uno = esatto(testo);
  if (uno) return uno;
  let t = testo;
  for (const [re, en] of FRASI) t = t.replace(re, m => comeOriginale(m, en));
  return t
    .replace(/(?<![\p{L}'’/])Corsa (\d+) metri\b/gu, "Run $1 m").replace(/(?<![\p{L}'’/])Corsa (?=\d)/gu, "Run ")
    .replace(/(\d+(?:[.,]\d+)?) ?(m|km|metri) corsa\b(?! lenta| leggera| veloce)/g, (_, n, u) => `${n} ${u === "metri" ? "m" : u} run`);
}

// Dal nome inglese alla chiave italiana della libreria, così chi scrive "Bench
// press" a mano finisce sullo stesso storico di "Panca Piana" e non su un doppione.
let inverso = null;
export function chiaveNome(testo, libreria = []) {
  if (!inverso) {
    inverso = new Map();
    for (const n of libreria) { for (const e of [norm(inInglese(n)), norm(inItaliano(n))]) if (!inverso.has(e)) inverso.set(e, n); }
  }
  const n = norm(testo);
  return libreria.find(x => norm(x) === n) || inverso.get(n) || String(testo).trim();
}

export function corrisponde(nome, ricerca) {
  const q = norm(ricerca);
  return !q || norm(nome).includes(q) || norm(inInglese(nome)).includes(q) || norm(inItaliano(nome)).includes(q);
}
