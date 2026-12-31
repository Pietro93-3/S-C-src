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
  const conf = leggi(workout);
  // Circuiti in due parti: il formato è di una sola, e il pulsante lo dice
  const riga = (workout.schema || []).find(r => /^parte [AB]\b/i.test(r) && /amrap|emom|tabata/i.test(r));
  return riga && conf.mode !== "fortime" ? { ...conf, parte: riga[6] } : conf;
}

function leggi(workout) {
  // Il formato sta nello schema. La descrizione conta solo se lo schema manca: racconta
  // anche altro ("come un Tabata…", "20/10") e faceva partire il timer sbagliato.
  const testo = [workout.nome, ...(workout.schema?.length ? workout.schema : workout.corpo || [])].join(" ");

  // Elenco degli esercizi per la schermata del timer: dalle righe dello schema
  // che iniziano con una quantità ("20 Burpees", "400 m corsa").
  //
  // Due righe vanno escluse o non sono esercizi: quella che dichiara il formato
  // ("45 minuti AMRAP" diventava un esercizio da 45 ripetizioni) e le distanze,
  // dove il numero è metri e non ripetizioni — "400 metri corsa" resta intero
  // come nome, senza contatore.
  const FORMATO = /\b(amrap|emom|tabata|round|ogni minuto|riposo|riposa)\b/i;
  const UNITA = /^(m|mt|metri|km|min|minuti|sec|secondi|["'])\b/i;
  // Righe fatte solo di numeri o tempi: "30 minuti.", '20"/10"', "10-9-8-…", "1000 ripetizioni totali"
  const NON_ESERCIZIO = /^(\d+\s*(minuti|min|')\.?|\d+\s*["'s]?\s*\/\s*\d+\s*["'s]?|[\d\s–-]+|\d+ ripetizioni totali\.?)$/i;
  const esercizi = (workout.schema || [])
    .flatMap(r => String(r).split("·"))
    .map(s => s.trim())
    .filter(s => /^\d/.test(s) && !FORMATO.test(s) && !NON_ESERCIZIO.test(s))
    .map(s => {
      const m = s.match(/^(\d+)\s+(.+)$/);
      if (!m) return { reps: null, nome: s };
      return UNITA.test(m[2]) ? { reps: null, nome: s } : { reps: Number(m[1]), nome: m[2] };
    })
    .slice(0, 8);

  // EMOM con i minuti dichiarati: "Minuto dispari: … Minuto pari: …", "Min 1: 15 Swing · Min 2: …"
  const aMinuti = () => {
    const out = []; let min = null;
    for (const r of (workout.schema || []).flatMap(x => String(x).split("·")).map(x => x.trim())) {
      const m = r.match(/^min(?:uto)?\s+(\d+|dispari|pari)\s*:\s*(.*)$/i);
      if (m) min = /dispari/i.test(m[1]) ? 1 : /pari/i.test(m[1]) ? 2 : Number(m[1]);
      const testoEs = m ? m[2] : r, e = min && testoEs.match(/^(\d+)(["'])?\s+(.+)$/);
      if (e) out.push(e[2] ? { reps: null, nome: testoEs, min } : { reps: Number(e[1]), nome: e[3], min });
    }
    if (out.length) return { esercizi: out, minuti: Math.max(...out.map(e => e.min)) };
    // "Ogni minuto: 5 Burpees. Alla fine di ogni 5 minuti: 400 metri corsa"
    const ogni = num(testo.match(/fine di ogni (\d+) minuti:/i));
    if (!ogni || esercizi.length !== 2) return null;
    return { minuti: ogni, esercizi: [...Array.from({ length: ogni }, (_, i) => ({ ...esercizi[0], min: i + 1 })), { ...esercizi[1], min: ogni }] };
  };
  const emomDi = giri => { const a = aMinuti(); return { mode: "emom", cfg: { emomIntSec: 60, emomRounds: giri, ...(a ? { emomMinuti: a.minuti } : {}) }, esercizi: a ? a.esercizi : esercizi }; };

  // TABATA — "Tabata 20/10", "20"/10""
  if (/tabata/i.test(testo) || /\b20\s*["']?\s*\/\s*10\b/.test(testo)) {
    // I tempi sono quelli scritti ("Tabata 30s/10s"), altrimenti il 20/10 classico
    const tempi = testo.match(/(\d+)\s*(?:s|sec|["'])?\s*\/\s*(\d+)\s*(?:s|sec|["'])/i);
    const base = { tabWorkSec: num(tempi) || 20, tabRestSec: num(tempi, 2) || 10 };
    // Se sotto c'è l'elenco delle stazioni, un giro è una stazione dopo l'altra e
    // "× 2 round" dice quante volte ripeterlo. Il "4 round" di una Parte A non c'entra.
    const righe = workout.schema || [];
    const i = righe.findIndex(r => /tabata|\d+\s*["'s]?\s*\/\s*\d+/i.test(r));
    const elenco = String(righe[i + 1] || "").split(/[·,]/).map(x => x.trim()), stazioni = elenco.length;
    const dopo = righe.slice(Math.max(0, i)).join(" ");
    const round = num(dopo.match(/(\d+)\s*round/i));
    // "Alterna:" e sotto i nomi, fino a "Poi: …"
    const a = righe.findIndex(r => /^alterna:$/i.test(r)), fine = righe.findIndex((r, k) => k > a && /:/.test(r));
    const alterna = a < 0 ? [] : righe.slice(a + 1, fine < 0 ? undefined : fine).map(nome => ({ reps: null, nome }));
    if (stazioni >= 3) {
      const pausa = dopo.match(/riposo\s*(\d+)\s*(['"])/i);
      return { mode: "tabata", cfg: { ...base, tabRounds: stazioni, tabSets: round || 1, tabSetRest: pausa ? num(pausa) * (pausa[2] === "'" ? 60 : 1) : 60 }, esercizi: elenco.map(nome => ({ reps: null, nome })) };
    }
    return { mode: "tabata", cfg: { ...base, tabRounds: round || num(testo.match(/(\d+)\s*round/i)) || 8, tabSets: 1, tabSetRest: 60 }, esercizi: alterna.length ? alterna : esercizi };
  }

  // DEATH BY — "Ogni minuto parte un nuovo round", "Death by"
  if (/death by/i.test(testo) || /ogni minuto parte un nuovo round/i.test(testo)) {
    return { mode: "deathby", cfg: { dbIntSec: 60, dbStartRep: 1 }, esercizi };
  }

  // EMOM — "EMOM 12'", "Ogni minuto per 12'", "Minuto 1: … Minuto 2: …"
  const emom = testo.match(/EMOM\s*(\d+)/i) || testo.match(/ogni minuto per\s*(\d+)/i);
  // "30 minuti. Ogni minuto: 5 Burpees"
  const ogniMinuto = testo.match(/(\d+)\s*minuti\.?\s+ogni minuto:/i);
  if (ogniMinuto) return emomDi(num(ogniMinuto));
  if (emom) return emomDi(Number(emom[1]));
  if (/ogni minuto/i.test(testo) && /minuto\s*1/i.test(testo)) return emomDi(10);
  if (/minuto dispari/i.test(testo)) return emomDi(num(testo.match(/(\d+)\s*minuti/i)) || 10);

  // AMRAP — "AMRAP 10'", "45 minuti AMRAP". Il numero deve portare un'unità di
  // tempo: senza, "45 minuti AMRAP 400 metri corsa" leggeva 400 come durata.
  const amrap = testo.match(/(\d+)\s*(?:minuti|min\b|')\.?\s*AMRAP/i)
    || testo.match(/AMRAP\s*(?:in\s*)?(\d+)\s*(?:minuti|min\b|')/i);
  if (amrap) {
    const min = Number(amrap[1]);
    // "AMRAP in 5 min → Riposo 60–90 sec / Ripetere × 3 round": tre blocchi, col riposo più corto
    const blocchi = testo.match(/AMRAP in .*?riposo\s*(\d+)[^.]*?sec.*?ripetere\s*×\s*(\d+)/i);
    const extra = blocchi ? { amrapExtra: Array.from({ length: Number(blocchi[2]) - 1 }, () => ({ rest: Number(blocchi[1]), min })) } : {};
    return { mode: "amrap", cfg: { amrapMin: min, ...extra }, esercizi };
  }
  if (/AMRAP/i.test(testo)) return { mode: "amrap", cfg: { amrapMin: 12 }, esercizi };

  // FOR TIME con tetto dichiarato — "Imposta un timer da 30 a 120 minuti"
  // o "Timer: 30–120 minuti". La versione scelta, se dice la sua ("Timer 120 minuti"), comanda.
  const TETTO = /timer:?\s+(?:da\s+)?(\d+)\s*(?:(?:a|[–-])\s*\d+\s*)?min/i;
  const cap = (workout.corpo || []).join(" ").match(TETTO) || testo.match(TETTO);
  // Con una forbice ("30–120 minuti") la durata si sceglie prima di partire
  const forbice = testo.match(/timer:?\s+(?:da\s+)?(\d+)\s*(?:a|[–-])\s*(\d+)\s*min/i);
  const durate = forbice ? [30, 45, 60, 90, 120].filter(d => d >= Number(forbice[1]) && d <= Number(forbice[2])) : null;
  if (cap) return { mode: "fortime", cfg: { capMin: Number(cap[1]) }, esercizi, ...(durate?.length > 1 ? { durate } : {}) };

  // Cronometro semplice: nessun tetto, si ferma al traguardo.
  return { mode: "fortime", cfg: { capMin: 0 }, esercizi };
}

// Come il diario chiama un AMRAP: serve identico a chi lo salva dal timer e a chi
// lo scrive a mano, perché due risultati si confrontano solo se è la stessa prova.
export function nomeAmrap(cfg) {
  const blocchi = [{ min: cfg.amrapMin }, ...(cfg.amrapExtra || [])];
  return blocchi.length > 1 ? `${blocchi.length} × AMRAP (${blocchi.map(b => `${b.min}'`).join(" + ")})` : `AMRAP ${cfg.amrapMin}'`;
}
export const nomeDeathby = ({ dbIntSec: s = 60 }) => `Death By · ogni ${s % 60 === 0 ? `${s / 60}'` : `${s}"`}`;

// Etichetta breve per il pulsante, così si sa cosa parte prima di toccarlo.
export function etichettaTimer(conf) {
  if (!conf) return "Timer";
  if (conf.parte) return `Parte ${conf.parte} · ${etichettaTimer({ ...conf, parte: null })}`;
  const { mode, cfg } = conf;
  if (mode === "fasi") return "Avvia";
  if (mode === "amrap") return cfg.amrapExtra?.length ? `${cfg.amrapExtra.length + 1} × AMRAP ${cfg.amrapMin}'` : `AMRAP ${cfg.amrapMin}'`;
  if (mode === "emom") return `EMOM ${cfg.emomRounds}'`;
  if (mode === "tabata") return `Tabata ${cfg.tabRounds * (cfg.tabSets || 1)}×`;
  if (mode === "deathby") return "Death by";
  return cfg.capMin > 0 ? `A tempo ${cfg.capMin}'` : "Cronometro";
}
