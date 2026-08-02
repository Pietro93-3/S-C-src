// ─── DAL CONDIZIONAMENTO AL TIMER ─────────────────────────────────────────────
// I circuiti di condizionamento sono descritti a parole, non con campi
// strutturati come i WOD: "AMRAP 10'", "Ogni minuto per 12'", "Tabata 20/10",
// "Completa nel minor tempo possibile". Qui quel testo viene letto per capire
// che tipo di timer serve, così partire richiede un tocco invece di
// riconfigurare la modalità a mano ogni volta.
//
// Quando il formato non è dichiarato si sceglie il cronometro (FOR TIME senza
// tetto): è il modo che non impone niente — misura e basta — ed è quello giusto
// per un circuito "a tempo" di cui non si conosce la durata.

const num = (m, i = 1) => (m ? Number(m[i]) : null);

export function timerDaCondizionamento(workout) {
  if (!workout) return null;
  const testo = [workout.nome, ...(workout.schema || []), ...(workout.corpo || [])].join(" ");

  // Elenco degli esercizi per la schermata del timer: dalle righe dello schema
  // che iniziano con una quantità ("20 Burpees", "400 m corsa").
  //
  // Due righe vanno escluse o non sono esercizi: quella che dichiara il formato
  // ("45 minuti AMRAP" diventava un esercizio da 45 ripetizioni) e le distanze,
  // dove il numero è metri e non ripetizioni — "400 metri corsa" resta intero
  // come nome, senza contatore.
  const FORMATO = /\b(amrap|emom|tabata|round|ogni minuto|riposo|riposa)\b/i;
  const UNITA = /^(m|mt|metri|km|min|minuti|sec|secondi|["'])\b/i;
  const esercizi = (workout.schema || [])
    .flatMap(r => String(r).split("·"))
    .map(s => s.trim())
    .filter(s => /^\d/.test(s) && !FORMATO.test(s))
    .map(s => {
      const m = s.match(/^(\d+)\s+(.+)$/);
      if (!m) return { reps: null, nome: s };
      return UNITA.test(m[2]) ? { reps: null, nome: s } : { reps: Number(m[1]), nome: m[2] };
    })
    .slice(0, 8);

  // TABATA — "Tabata 20/10", "20"/10""
  if (/tabata/i.test(testo) || /\b20\s*["']?\s*\/\s*10\b/.test(testo)) {
    const round = num(testo.match(/(\d+)\s*round/i)) || 8;
    return { mode: "tabata", cfg: { tabWorkSec: 20, tabRestSec: 10, tabRounds: round, tabSets: 1, tabSetRest: 60 }, esercizi };
  }

  // DEATH BY — "Ogni minuto parte un nuovo round", "Death by"
  if (/death by/i.test(testo) || /ogni minuto parte un nuovo round/i.test(testo)) {
    return { mode: "deathby", cfg: { dbIntSec: 60, dbStartRep: 1 }, esercizi };
  }

  // EMOM — "EMOM 12'", "Ogni minuto per 12'", "Minuto 1: … Minuto 2: …"
  const emom = testo.match(/EMOM\s*(\d+)/i) || testo.match(/ogni minuto per\s*(\d+)/i);
  if (emom) return { mode: "emom", cfg: { emomIntSec: 60, emomRounds: Number(emom[1]) }, esercizi };
  if (/ogni minuto/i.test(testo) && /minuto\s*1/i.test(testo)) {
    return { mode: "emom", cfg: { emomIntSec: 60, emomRounds: 10 }, esercizi };
  }

  // AMRAP — "AMRAP 10'", "45 minuti AMRAP". Il numero deve portare un'unità di
  // tempo: senza, "45 minuti AMRAP 400 metri corsa" leggeva 400 come durata.
  const amrap = testo.match(/(\d+)\s*(?:minuti|min\b|')\s*AMRAP/i)
    || testo.match(/AMRAP\s*(\d+)\s*(?:minuti|min\b|')/i);
  if (amrap) return { mode: "amrap", cfg: { amrapMin: Number(amrap[1]) }, esercizi };
  if (/AMRAP/i.test(testo)) return { mode: "amrap", cfg: { amrapMin: 12 }, esercizi };

  // FOR TIME con tetto dichiarato — "Imposta un timer da 30 a 120 minuti"
  const cap = testo.match(/timer\s+da\s+(\d+)\s*a\s*(\d+)\s*minuti/i);
  if (cap) return { mode: "fortime", cfg: { capMin: Number(cap[1]) }, esercizi };

  // Cronometro semplice: nessun tetto, si ferma al traguardo.
  return { mode: "fortime", cfg: { capMin: 0 }, esercizi };
}

// Etichetta breve per il pulsante, così si sa cosa parte prima di toccarlo.
export function etichettaTimer(conf) {
  if (!conf) return "Timer";
  const { mode, cfg } = conf;
  if (mode === "amrap") return `AMRAP ${cfg.amrapMin}'`;
  if (mode === "emom") return `EMOM ${cfg.emomRounds}'`;
  if (mode === "tabata") return `Tabata ${cfg.tabRounds}×`;
  if (mode === "deathby") return "Death by";
  return cfg.capMin > 0 ? `A tempo ${cfg.capMin}'` : "Cronometro";
}
