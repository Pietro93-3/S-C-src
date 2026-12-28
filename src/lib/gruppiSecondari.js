// ─── VOLUME INDIRETTO: LE MEZZE SERIE ─────────────────────────────────────────
// Una panca piana non allena solo il petto: i tricipiti e i deltoidi anteriori
// lavorano parecchio. Una trazione non allena solo la schiena: i bicipiti pure.
// Contando ogni serie su un gruppo solo — com'era prima — braccia e spalle
// risultavano quasi sempre "sotto la soglia" anche in chi le allena eccome,
// perché tutto il lavoro dei fondamentali finiva su petto e schiena.
//
// La convenzione che regge meglio i dati è il conteggio frazionario: la serie
// vale 1 per il gruppo bersaglio e 0,5 per quelli coinvolti indirettamente. Nel
// confronto fra i metodi di conteggio è quello che spiega meglio la crescita
// misurata, meglio sia dell'ignorare il lavoro indiretto sia del contarlo pieno.
//
// Cosa NON si conta, per scelta: l'addome nei fondamentali. Squat e stacco
// impegnano il core isometricamente, ma contarlo come volume di addome
// gonfierebbe un numero che poi si legge come "addome allenato", e chi guarda
// smetterebbe di fare lavoro diretto.

export const QUOTA_INDIRETTA = 0.5;

// I gruppi sono quelli della libreria: Legs, Chest, Back, Shoulders, Arms, Core.
//
// Nota sui pattern: le desinenze italiane vanno lasciate aperte (trazion\w* prende
// "trazione" e "trazioni", stacc\w* prende "stacco" e "stacchi") e i termini inglesi
// vanno accompagnati dal plurale — un \b subito dopo la radice non trova nulla, e la
// mezza serie sparirebbe in silenzio proprio sui nomi più comuni.
const REGOLE = [
  // ── Spinte orizzontali: petto bersaglio, tricipiti e deltoide anteriore dietro
  {
    test: /\b(panca|bench|spinte|chest press|piegament\w*|push[- ]?ups?|floor press|board)\b/i,
    // "panca" compare anche in esercizi che panca non sono: "Croci su panca piana",
    // "Curl su panca inclinata", "Dip su panca" sono la panchina, non la spinta.
    escludi: /\b(croci|alzate|curl|french|pullover|rematore|crunch|dips?|estensioni)\b/i,
    secondari: ["Arms", "Shoulders"],
  },
  // ── Spinte verticali: spalle bersaglio, tricipiti dietro
  {
    test: /\b(military|overhead press|shoulder press|z press|arnold|push press|jerk|thruster\w*|lento avanti|handstand push)\b/i,
    escludi: /\b(alzate|curl)\b/i,
    secondari: ["Arms"],
  },
  // ── Dip: petto/tricipiti insieme, qui il petto è il bersaglio dichiarato
  {
    test: /\bdips?\b/i,
    escludi: /\bsu panca\b/i,          // "Dip su panca" è lavoro di tricipiti da seduto
    secondari: ["Arms"],
  },
  // ── Trazioni verticali: schiena bersaglio, bicipiti dietro
  {
    test: /\b(trazion\w*|pull[- ]?ups?|chin[- ]?ups?|lat machine|pulldown\w*|muscle[- ]?ups?|australian)\b/i,
    escludi: /\bscapular\b/i,          // scapular pull-up è lavoro scapolare, non di braccia
    secondari: ["Arms"],
  },
  // ── Trazioni orizzontali: schiena bersaglio, bicipiti e deltoide posteriore
  {
    test: /\b(remator\w*|rows?|t[- ]?bar|pulley|tirata al petto)\b/i,
    escludi: /\bupright\b/i,
    secondari: ["Arms", "Shoulders"],
  },
  // ── Stacchi e catena posteriore: la schiena lavora, ma non è il bersaglio
  {
    test: /\b(stacc\w*|deadlift\w*|good morning|rdl|romen\w*|rumen\w*|iperestension\w*)\b/i,
    escludi: null,
    secondari: ["Back"],
  },
];

// Gruppi che ricevono mezza serie da questo esercizio, escluso il suo bersaglio.
export function gruppiSecondari(nome, gruppoPrimario = null) {
  const n = String(nome || "").trim();
  if (!n) return [];
  const trovati = new Set();
  for (const r of REGOLE) {
    if (!r.test.test(n)) continue;
    if (r.escludi && r.escludi.test(n)) continue;
    for (const g of r.secondari) trovati.add(g);
  }
  if (gruppoPrimario) trovati.delete(gruppoPrimario);
  return [...trovati];
}
