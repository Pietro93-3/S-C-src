// ─── I MIEI CIRCUITI ──────────────────────────────────────────────────────────
// Un circuito creato dall'utente: { id, nome, mode, cfg, esercizi, cardio }.
// Lo stesso oggetto serve al Timer (parte con quei tempi) e a Condizionamento (si
// mette in diario). Nel diario ne resta una copia dentro `condData`, così
// modificarlo o eliminarlo non cambia quello che si è già fatto.
import { riassuntoFasi, righeFasi, tappeFasi, eCostante, nomeMezzo, testoTotale, PREP } from "./fasi.js";
import { minutiEmom, nomeMinuto, testoEsercizio } from "./emom.js";
import { nomeAmrap } from "./timerDaCondizionamento.js";

export const CATEGORIA_MIO = "mio";
export const eMio = id => String(id || "").startsWith("mio-");
export const NOME_MAX = 40;

// Solo le voci che contano per quel formato: il resto sono impostazioni del Timer
const CAMPI = {
  amrap: ["amrapMin", "amrapExtra"],
  fortime: ["capMin", "ftSets", "ftSetRest", "ftSignal", "ftSignalSec"],
  emom: ["emomRounds", "emomIntSec", "emomSets", "emomSetRest", "emomMinuti"],
  tabata: ["tabWorkSec", "tabRestSec", "tabRounds", "tabSets", "tabSetRest"],
  deathby: ["dbIntSec", "dbStartRep"],
  fasi: ["mezzo", "tipo", "riscaldamento", "blocchi", "defaticamento", "prep"], // cardio CBI/CAI, lib/fasi.js
};
export const soloDelModo = (mode, cfg = {}) =>
  Object.fromEntries((CAMPI[mode] || []).filter(k => cfg[k] !== undefined).map(k => [k, cfg[k]]));

export function creaCircuito({ id, nome, mode, cfg, esercizi, cardio }) {
  return {
    id: id || `mio-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
    nome: String(nome || "").trim().slice(0, NOME_MAX),
    mode, cfg: soloDelModo(mode, cfg),
    esercizi: (esercizi || []).map(e => ({ nome: e.nome, reps: e.reps || null, ...(mode === "emom" && e.min ? { min: e.min } : {}) })),
    cardio: cardio || null,
  };
}

const durata = s => (s % 60 === 0 ? `${s / 60}'` : s > 60 ? `${Math.floor(s / 60)}'${s % 60}"` : `${s}"`);
const perSet = n => (n > 1 ? ` × ${n} set` : "");

export function riassunto({ mode, cfg }) {
  if (mode === "fasi") return riassuntoFasi(cfg);
  if (mode === "amrap") return nomeAmrap(cfg);
  if (mode === "emom") return `Ogni ${durata(cfg.emomIntSec)} × ${cfg.emomRounds}${perSet(cfg.emomSets)}`;
  if (mode === "tabata") return `Tabata ${cfg.tabRounds} × ${cfg.tabWorkSec}/${cfg.tabRestSec}${perSet(cfg.tabSets)}`;
  if (mode === "deathby") return `Death by, ogni ${durata(cfg.dbIntSec)}`;
  return cfg.capMin > 0 ? `A tempo, massimo ${cfg.capMin}'${perSet(cfg.ftSets)}` : "A tempo";
}

// Cosa identifica la prova: cambiati i tempi o gli esercizi, i risultati di prima
// non sono più confrontabili. Il nome no, e nemmeno il segnale acustico.
export function firmaProva({ mode, cfg = {}, esercizi }) {
  const { ftSignal, ftSignalSec, ...tempi } = cfg; // eslint-disable-line no-unused-vars
  for (const [set, riposo] of [["ftSets", "ftSetRest"], ["emomSets", "emomSetRest"], ["tabSets", "tabSetRest"]]) if (!(tempi[set] > 1)) { delete tempi[riposo]; delete tempi[set]; }
  if (!tempi.amrapExtra?.length) delete tempi.amrapExtra;
  return JSON.stringify([mode, Object.keys(tempi).sort().map(k => tempi[k]), (esercizi || []).map(e => [e.nome.toLowerCase(), e.reps || 0, ...(mode === "emom" && e.min ? [e.min] : [])])]);
}

export function righeEsercizi({ mode, cfg, esercizi }) {
  if (mode === "fasi") return righeFasi(cfg);
  const minuti = mode === "emom" ? minutiEmom(esercizi, cfg.emomMinuti) : [];
  if (minuti.length < 2 || !esercizi?.length) return (esercizi || []).map(testoEsercizio);
  return minuti.map((g, i) => `${nomeMinuto(i, cfg)}: ${g.map(testoEsercizio).join(" + ") || "riposo"}`);
}
// Per un cardio a intervalli il riassunto ripeterebbe i blocchi: basta mezzo e durata
const righe = c => (c.mode === "fasi" && !eCostante(c.cfg)
  ? [`${nomeMezzo(c.cfg.mezzo)}, ${testoTotale(c.cfg)}`, ...righeFasi(c.cfg).slice(0, -1)]
  : [riassunto(c), ...righeEsercizi(c)]);

// Nella forma dei circuiti del catalogo, per diario, sostituzione e storico
export function comeWorkout(c) {
  return {
    id: c.id, nome: c.nome, categoria: CATEGORIA_MIO, schema: righe(c), corpo: [],
    mio: { timer: { mode: c.mode, cfg: c.cfg, esercizi: c.esercizi || [] }, cardio: c.cardio || null, prova: firmaProva(c) },
  };
}
export const versioneMio = { id: "classica", label: null, testo: null };

// L'identità che viaggia col timer e resta nel risultato salvato
export function condDelMio(workout) {
  return { id: workout.id, nome: workout.nome, categoria: CATEGORIA_MIO, schema: [], versione: null, testo: null, mio: workout.mio };
}

export function sessioneTimer(c, { dkey, prepSec = 10 }) {
  const w = comeWorkout(c);
  // Un cardio a fasi parte subito, col conto alla rovescia: è il cronometro a tappe
  if (c.mode === "fasi") {
    prepSec = c.cfg.prep ?? PREP;
    return { mode: "tappe", cfg: { prepSec }, tappe: tappeFasi(c.cfg), cond: condDelMio(w), dkey, startTs: Date.now() + prepSec * 1000, pausedAt: null, marks: [], fermato: null };
  }
  return {
    mode: c.mode, cfg: { prepSec, ...c.cfg }, esercizi: c.esercizi?.length ? c.esercizi : null,
    cond: condDelMio(w), dkey, startTs: null, pausedAt: null, marks: [], fermato: null,
  };
}
