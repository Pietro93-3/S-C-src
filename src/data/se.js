// ─── CIRCUITI DI FORZA-RESISTENZA (SE) ────────────────────────────────────────

export const SE_INTRO = {
  titolo: "Come funziona l'FR",
  paragrafi: [
    "Scegli un cluster di 3-8 esercizi. Puoi usare bilancieri, manubri, esercizi a corpo libero o un mix. Controlla la tua tabella per il numero di circuiti e le ripetizioni da eseguire.",
    "Prima di iniziare, prepara tutta l'attrezzatura nell'area di lavoro: non vuoi perdere tempo a cercare pesi nel mezzo dell'allenamento.",
    "Esegui ogni esercizio, riposa 0-90 secondi, poi passa al successivo. Dopo un circuito completo, riposa 2-5 minuti e ripeti. Riduci il riposo tra gli esercizi il più possibile — l'obiettivo è arrivare a zero.",
    "Se non riesci a completare tutte le ripetizioni, fai brevi rest-pause (2-3 reps, riposo, ripeti) finché non completi la serie. Con il tempo migliorerai.",
    "Usa circa il 15-30% del tuo 1RM per gli esercizi con bilanciere o manubri. Si tratta di allenamento per la resistenza muscolare, non per la forza massima.",
  ],
  principi: [
    "Resistenza leggera — 15-30% 1RM",
    "Alte ripetizioni — 15-30 reps (progressivo)",
    "Riposo breve — 0-90\" tra esercizi/serie, 2-5' tra circuiti",
  ],
};

// Programmazione a blocco 4 settimane
export const SE_PROGRAMMA = {
  intro: "Usa lo stesso cluster per l'intero blocco. L'FR riguarda le ripetizioni, non il peso. 3 sessioni a settimana (giorni 1-3-5).",
  settimane: [
    { num: 1, target: "3-5 × 15 reps" },
    { num: 2, target: "3-5 × 20 reps" },
    { num: 3, target: "3-5 × 25 reps" },
    { num: 4, target: "3-5 × 30 reps" },
  ],
  riposo: "0-90\" tra esercizi e serie · 2-5' tra i circuiti",
  progressione: "Se esegui più di un blocco FR, lavora per ridurre gli intervalli di riposo a zero. Quando riesci a fare 3-5 circuiti senza riposo con peso esterno, aumenta leggermente il peso o usa varianti più impegnative.",
};

// Finisher Ab Triad
export const SE_FINISHER = {
  nome: "Ab Triad (Finisher)",
  esercizi: [
    "Hanging Leg Raise × 5",
    "Hanging Knee Raise × 5",
    "Hanging Toes to Bar × 5",
  ],
  schema: "3-5 circuiti × 5 reps — eseguito a fine sessione",
  progressione: [
    "Obiettivo 1: concatena tutti e 3 i movimenti senza riposo (15 reps continue).",
    "Obiettivo 2: esegui tutti e 3 i circuiti in modo continuo senza riposo.",
    "Obiettivo 3: aumenta a 10 reps per esercizio e ripeti il processo.",
    "Aumenta di 5 reps ogni volta che padroneggi i circuiti ininterrotti.",
  ],
  alternativa: "Se stare appeso è un problema, usa la stazione con i poggiagomiti (captain's chair).",
};

// Esercizi suggeriti per il cluster personalizzato (dai 3 cluster di esempio)
export const SE_ESERCIZI_SUGGERITI = [
  // Double KB
  "Double KB Jerk", "Double KB Squat", "Double KB Press",
  // Corpo libero
  "Push-up", "Squat", "Dips", "Body Row", "Chin-up", "Air Squat", "Affondi",
  // Manubri
  "Spinte sopra la testa (manubri)", "Rematore (manubri)", "Push Press (manubri)", "Floor Press (manubri)",
  // Bilanciere
  "Push Press", "Rematore (bilanciere)", "Front Squat",
];

// Protocollo multi-blocco (7 blocchi × 4 settimane)
export const SE_BLOCCHI = [
  { num: 1, circuiti: 3, reps: [15, 20, 25, 30] },
  { num: 2, circuiti: 4, reps: [15, 20, 25, 30] },
  { num: 3, circuiti: 5, reps: [15, 20, 25, 30] },
  { num: 4, circuiti: 3, reps: [20, 25, 30, 35] },
  { num: 5, circuiti: 4, reps: [20, 25, 30, 35] },
  { num: 6, circuiti: 5, reps: [20, 25, 30, 35] },
  { num: 7, circuiti: 3, reps: [25, 30, 35, 40], note: "Al completamento: scegli esercizi più complessi e/o aumenta i carichi per proseguire." },
];

export const SE_CLUSTERS = [
  {
    id: "corpo-libero",
    nome: "Cluster Corpo Libero",
    sottotitolo: "Solo bodyweight, opzionale giubbotto zavorrato",
    colore: "#CFEF32",
    esercizi: [
      "Piegamenti (Push-Ups)",
      "Squat",
      "Kipping Pull-ups o Inverted Rows",
      "Bicycle Crunches",
      "Dips (Parallele)",
      "Back Extensions (Iperestensioni)",
    ],
    note: "Per rendere il circuito più impegnativo o creare una progressione, usa un giubbotto zavorrato o uno zaino con 4-5 kg aggiuntivi.",
  },
  {
    id: "bilanciere",
    nome: "Cluster Bilanciere",
    sottotitolo: "Stesso bilanciere per tutti gli esercizi",
    colore: "#F0883E",
    esercizi: [
      "Push Press",
      "Front Squat",
      "Rematore (Row)",
      "Panca o Floor Press",
      "Scrollate (Shrugs)",
      "Stacchi Rumeni (Romanian Deadlift)",
    ],
    note: "Puoi eseguire l'intero circuito con lo stesso bilanciere e carico. Usa un bilanciere olimpico con un paio di dischi da 2,5-5 kg. 15-30% del tuo 1RM.",
  },
  {
    id: "kettlebell",
    nome: "Cluster Kettlebell",
    sottotitolo: "Kettlebell e corpo libero: abbinamento perfetto",
    colore: "#58A6FF",
    esercizi: [
      "Swing",
      "Goblet Squat",
      "Renegade Rows",
      "Distensioni a terra a un braccio (Single Arm Floor Press)",
      "Stacco con Kettlebell",
    ],
    note: "Per gli esercizi unilaterali dividi le ripetizioni: 30 reps = 15 per braccio/gamba.",
  },
  {
    id: "manubri",
    nome: "Cluster Manubri",
    sottotitolo: "Coppia di manubri leggeri",
    colore: "#3FB950",
    esercizi: [
      "Panca o Floor Press con manubri",
      "Affondi (Lunges)",
      "Rematore con manubri (Rows)",
      "Push Press con manubri",
      "Squat con manubri",
      "Sollevamento gambe da sdraiati",
    ],
    note: "Per gli esercizi unilaterali come affondi o rematore, dividi le reps: 30 affondi = 15 per gamba.",
  },
  {
    id: "misto",
    nome: "Cluster Misto",
    sottotitolo: "Combina liberamente kettlebell, corpo libero, bilancieri, manubri",
    colore: "#C084FC",
    esercizi: [
      "Scegli 3-8 esercizi che coprano tutte le principali parti del corpo",
      "Combina diverse modalità: KB + corpo libero, manubri + bilanciere, ecc.",
      "Principio guida: petto · schiena · gambe · spalle · core",
    ],
    note: "Evita esercizi per cui dovrai fare la fila in palestra. Non inserire esercizi che non riesci a fare almeno 15-20 volte: costruisci prima la forza di base.",
  },
];
