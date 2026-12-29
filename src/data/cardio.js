// Fonte di verità per i tipi di attività aerobica.
// id: chiave salvata in cardioLog.tipo · label: testo UI · icon: nome icona (vedi iconForCardio) · hasDist: mostra campo distanza ·
// kmFacoltativi: il campo c'è, ma non si chiede di riempirlo.
// salita: anche luogo e dislivello · montagna: la durata in ore, e non è un mezzo con cui fare un circuito.
// Nessuna emoji: le icone sono componenti SVG coerenti col resto dell'app.
export const CARDIO_TYPES = [
  { id: "corsa",      label: "Corsa",       icon: "run",      hasDist: true },
  { id: "camminata",  label: "Camminata",   icon: "walk",     hasDist: true },
  { id: "escursione", label: "Escursione",  icon: "mountain", hasDist: true, kmFacoltativi: true, salita: true, montagna: true },
  { id: "trail",      label: "Trail",       icon: "mountain", hasDist: true, salita: true, montagna: true },
  { id: "bici",       label: "Bici",        icon: "bike",     hasDist: true, salita: true },
  { id: "nuoto",      label: "Nuoto",       icon: "waves",    hasDist: true },
  { id: "vogatore",   label: "Vogatore",    icon: "rowing",   hasDist: true },
  { id: "ellittica",  label: "Ellittica",   icon: "activity", hasDist: true, kmFacoltativi: true },
  { id: "cyclette",   label: "Cyclette",    icon: "bike",     hasDist: true, kmFacoltativi: true },
  { id: "altro",      label: "Altro",       icon: "activity", hasDist: false },
];

export const MEZZI_CIRCUITO = CARDIO_TYPES.filter(t => !t.montagna);

// Livelli di intensità per l'attività aerobica.
// id: chiave salvata in cardioLog.intensita · label: testo UI · color: token stato.
export const CARDIO_INTENSITIES = [
  { id: "facile",   label: "Facile",   color: "#3FB950" },
  { id: "moderata", label: "Moderata", color: "#CFEF32" },
  { id: "intensa",  label: "Intensa",  color: "#F85149" },
];

// Modulo vuoto dell'attività aerobica
export const BOZZA_CARDIO = { tipo: "corsa", durataMin: "", durataSec: "", intensita: "facile", distanzaKm: "", nota: "", bpm: "", luogo: "", dislivello: "" };
// Salire conta come sforzo moderato: da "facile" non entrerebbe nei 150 minuti
export const bozzaDi = tipo => ({ ...BOZZA_CARDIO, tipo, ...(["escursione", "trail"].includes(tipo) ? { intensita: "moderata" } : {}) });
