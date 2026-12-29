// Fonte di verità per i WOD famosi (Cindy, Fran, Annie, Helen, Karen). "Murph" è un marchio: quel circuito qui ha un nome
// suo, ma l'id resta, perché è la chiave dei risultati.
// Nessuna dipendenza esterna.
export const FAMOUS_WODS = [
  {
    id: "cindy", nome: "Cindy", tipo: "AMRAP", durataMin: 20,
    rx: "5 Pull-up, 10 Push-up, 15 Air Squat — ripeti per 20 minuti",
    scaled: "5 Ring Row, 8 Push-up (ginocchia se serve), 15 Air Squat — ripeti per 20 minuti",
    note: "Classico AMRAP a corpo libero puro. Obiettivo: più round possibili mantenendo un ritmo costante, non a scatti.",
  },
  {
    id: "fran", nome: "Fran", tipo: "For Time", durataMin: 10,
    rx: "21-15-9 Thruster (43kg) e Pull-up",
    scaled: "21-15-9 Thruster (carico leggero) e Ring Row",
    note: "Uno dei WOD più brevi e intensi in assoluto. Il volume scende a ogni blocco (21→15→9), l'intensità sale.",
  },
  {
    id: "annie", nome: "Annie", tipo: "For Time", durataMin: 12,
    rx: "50-40-30-20-10 Double-under e Sit-up",
    scaled: "50-40-30-20-10 Single-under e Sit-up",
    note: "Doppi salti con la corda + addominali, schema piramidale discendente su 5 blocchi.",
  },
  {
    id: "helen", nome: "Helen", tipo: "For Time", durataMin: 12,
    rx: "3 round: 400m Run, 21 Kettlebell Swing (24kg), 12 Pull-up",
    scaled: "3 round: 400m Run, 21 Kettlebell Swing (16kg), 12 Ring Row",
    note: "Mix corsa/kettlebell/trazioni, 3 round identici: il punto è la gestione del ritmo su tre stazioni diverse.",
  },
  {
    id: "karen", nome: "Karen", tipo: "For Time", durataMin: 15,
    rx: "150 Wall Ball (9kg, target 3m)",
    scaled: "150 Wall Ball (4-6kg, target 2,5m)",
    note: "Un solo movimento, 150 ripetizioni: pura gestione del fiato e della tecnica sotto fatica.",
  },
  {
    id: "murph", nome: "Miglio, 100-200-300, miglio", tipo: "For Time", durataMin: 45,
    rx: "1 Mile Run, 100 Pull-up, 200 Push-up, 300 Air Squat, 1 Mile Run",
    scaled: "1 Mile Run, 100 Ring Row, 200 Push-up (ginocchia), 300 Air Squat, 1 Mile Run — spezza pull-up/push-up/squat in round tipo 5-10-15 se utile",
    note: "Il più lungo della lista. Dividi trazioni, piegamenti e squat in giri piccoli, e affrontalo solo con una buona base di corsa e di forza.",
  },
];

// Pool di movimenti a corpo libero per la generazione casuale di WOD.
// Ogni movimento ha una versione rx (standard) e scaled (adattata).
const WOD_MOVES = [
  { rx: "10 Burpee", scaled: "8 Burpee step-back" },
  { rx: "15 Air Squat", scaled: "15 Air Squat" },
  { rx: "10 Push-up", scaled: "8 Push-up dalle ginocchia" },
  { rx: "12 Sit-up", scaled: "10 Sit-up" },
  { rx: "10 Jumping Lunge", scaled: "12 Affondi alternati" },
  { rx: "15 Mountain Climber", scaled: "12 Mountain Climber" },
  { rx: "10 Pike Push-up", scaled: "8 Push-up inclinati" },
  { rx: "20 High Knees", scaled: "15 High Knees" },
  { rx: "10 Tuck Jump", scaled: "12 Squat Jump" },
  { rx: "15 Plank Shoulder Tap", scaled: "12 Plank Shoulder Tap" },
  { rx: "12 V-up", scaled: "12 Tuck-up" },
  { rx: "10 Broad Jump", scaled: "10 Squat Jump" },
];

const WOD_FORMATS = [
  { tipo: "AMRAP", durataMin: 12 },
  { tipo: "AMRAP", durataMin: 15 },
  { tipo: "AMRAP", durataMin: 20 },
  { tipo: "For Time", durataMin: 10 },
  { tipo: "For Time", durataMin: 15 },
];

// Genera un WOD casuale deterministico a partire da un seed (es. Date.now()).
// Ritorna un oggetto con la stessa forma dei FAMOUS_WODS (più id "random_<seed>").
export function generateRandomWOD(seed = Date.now()) {
  // PRNG semplice e deterministico dal seed (mulberry32).
  let s = seed >>> 0;
  const rand = () => {
    s |= 0; s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pick = arr => arr[Math.floor(rand() * arr.length)];
  const shuffle = arr => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  const fmt = pick(WOD_FORMATS);
  const nMoves = 3 + Math.floor(rand() * 2); // 3 o 4 movimenti
  const moves = shuffle(WOD_MOVES).slice(0, nMoves);
  const rxLine = moves.map(m => m.rx).join(", ");
  const scaledLine = moves.map(m => m.scaled).join(", ");
  const suffix = fmt.tipo === "AMRAP" ? `— ripeti per ${fmt.durataMin} minuti` : `— il più veloce possibile`;

  return {
    id: `random_${seed}`,
    nome: "WOD generato",
    tipo: fmt.tipo,
    durataMin: fmt.durataMin,
    movimenti: moves.map(m => m.rx),
    rx: `${rxLine} ${suffix}`,
    scaled: `${scaledLine} ${suffix}`,
    note: "Combinazione generata casualmente a corpo libero. Mantieni un ritmo costante e una tecnica pulita.",
  };
}

// ── WOD → configurazione del Timer standalone ────────────────────────────────
// Mappa tipo/durata sul modo del timer e prova a estrarre i movimenti come lista
// {nome, reps}. I WOD con schema a piramide (es. 21-15-9) non hanno reps fisse:
// in quel caso restano righe descrittive senza numero.
export function wodToTimerConfig(wod, scaling) {
  const desc = (scaling === "scaled" ? wod.scaled : wod.rx) || "";
  const movPart = desc.split("—")[0].split(/ripeti per|il più veloce/i)[0];
  // `movimenti` è la versione RX: per la Scaled si legge il suo testo
  const esercizi = (scaling !== "scaled" && wod.movimenti?.length
    ? wod.movimenti
    : movPart.split(/,(?![^(]*\))/).map(s => s.trim()).filter(Boolean)
  ).map(piece => {
    const m = String(piece).match(/^(\d+)\s+(.+)/);
    return m ? { reps: Number(m[1]), nome: m[2] } : { reps: null, nome: String(piece).trim() };
  });
  const dur = wod.durataMin || 12;
  if (wod.tipo === "AMRAP") return { mode: "amrap", cfg: { amrapMin: dur }, esercizi };
  if (wod.tipo === "EMOM")  return { mode: "emom",  cfg: { emomIntSec: 60, emomRounds: dur }, esercizi };
  // For Time (default): la durata diventa il time cap
  return { mode: "fortime", cfg: { capMin: dur }, esercizi };
}
