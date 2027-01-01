// ─── TEST DEI MASSIMALI ───────────────────────────────────────────────────────
// Triple sempre più pesanti finché non se ne chiude più una. Il test finisce nel
// diario come le altre serie, ed è da lì che i carichi lo leggono. Se dice meno di
// quanto si credeva e lo si vuole usare, l'esercizio porta `riparti: true`: per quel
// nome contano solo le serie da quel giorno in poi (`ripartenze`).
import { epley } from "./calc.js";
import { aCorpoLibero, isTimedExercise, groupOf, EXERCISE_CATEGORIES } from "../data/exercises.jsx";
import { chiaveEsercizio, eZavorrato, carichiRiferimento, indiceEsercizi, REPS_MAX_STIMA, REPS_MAX_INDICATIVA, CAMPO_PROFILO } from "./carichiRiferimento.js";
import { corrisponde, nomeEn } from "./nomiEsercizi.js";

// Gli stessi nomi di Progressi, così il test finisce nella stessa storia
export const BASE = ["Squat", "Panca Piana", "Stacco da terra", "Trazioni Zavorrate", "Dip Zavorrati", "Military Press"];
export const RECUPERO_TEST = 180;

// Serve un peso da scrivere: a tempo, circuiti e corpo libero non hanno un massimale
export const misurabile = nome => !!nome && !isTimedExercise(nome) && groupOf(nome) !== "Conditioning" && (eZavorrato(nome) || !aCorpoLibero(nome));

// Libreria, esercizi creati e quelli del diario, una volta sola per chiave
export function cercaTestabili(testo, { sessions = {}, miei = [] } = {}) {
  const visti = new Set(BASE.map(chiaveEsercizio)), out = [];
  const diario = new Set();
  for (const s of Object.values(sessions)) for (const ex of s?.sessione || []) if (ex.serie?.length && !ex.condData && ex.nome) diario.add(ex.nome);
  for (const nome of [...diario, ...miei, ...Object.values(EXERCISE_CATEGORIES).flat()]) {
    const k = chiaveEsercizio(nome);
    if (visti.has(k) || !misurabile(nome) || (testo.trim() && !corrisponde(nome, testo))) continue;
    visti.add(k); out.push(nome);
  }
  return out.sort((a, b) => diario.has(b) - diario.has(a) || nomeEn(a).localeCompare(nomeEn(b)));
}

// Il massimale (col corpo, per trazioni e dip). Oltre le 6 ripetizioni la stima si
// allontana e i carichi non la usano: vale solo se non c'è di meglio, ed è `indicativa`.
export function stimaTest(serie, corpo = 0) {
  const con = max => serie.filter(s => s.reps >= 1 && s.reps <= max).map(s => ({ s, v: epley(s.kg + corpo, s.reps) || 0 })).filter(x => x.v > 0);
  const buone = con(REPS_MAX_STIMA), tutte = buone.length ? buone : con(REPS_MAX_INDICATIVA);
  if (!tutte.length) return null;
  const m = tutte.reduce((a, b) => (b.v > a.v ? b : a));
  return { migliore: m.s, valore: m.v, indicativa: !buone.length };
}

const mezzo = n => Math.round(n * 2) / 2;
export const senzaCorpo = (totale, corpo = 0) => Math.max(0, mezzo(totale - corpo));
export const tabella = (valore, corpo = 0) => [1, 2, 3, 4, 5, 6].map(reps => ({ reps, kg: senzaCorpo(reps === 1 ? valore : valore / (1 + reps / 30), corpo) }));

// Da quanto si parte adesso: { valore, fonte } o null
export function attuale(nome, { sessions, profile, bwLog, todayKey }) {
  const k = chiaveEsercizio(nome), i = indiceEsercizi(sessions, { profile, bwLog, todayKey })[k] || {};
  const r = carichiRiferimento(sessions, profile, { bwLog, todayKey, dettaglio: true })[k];
  if (r) return r;
  const fonte = ["recente", "indicativo", "storico"].find(f => i[f]);
  return fonte ? { ...i[fonte], fonte } : null;
}

// La prossima tripla. Si sale a passi larghi e poi stretti, verso il 3RM che ci si
// aspetta (circa 91% del massimale); oltre quello, un 2,5% alla volta. null = basta così.
const SCALA = [0.4, 0.55, 0.67, 0.76, 0.83, 0.88, 0.915];
export function prossimoCarico(serie, { riferimento = 0, corpo = 0 } = {}) {
  const ultima = serie.at(-1), passo = 2.5;
  if (ultima && ultima.reps < 3) return null;
  const adesso = ultima ? ultima.kg : -1;
  if (riferimento > 0) {
    for (const q of SCALA) {
      const kg = Math.max(0, Math.round((riferimento * q - corpo) / passo) * passo);
      if (kg > adesso && (kg > 0 || corpo > 0)) return kg;
    }
  }
  if (!ultima) return corpo > 0 ? 0 : null;
  return Math.max((Math.floor(adesso / passo) + 1) * passo, Math.round(((adesso + corpo) * 1.025 - corpo) / passo) * passo);
}

// La scala da mostrare: le serie fatte, poi quelle che mancano se si chiudono tutte.
// Si ferma al 3RM atteso: oltre, si sale una serie alla volta. Al massimo `max` gradini.
export function scalaTest(serie, { riferimento = 0, corpo = 0, max = 7 } = {}) {
  const tutte = [...serie];
  for (let k = prossimoCarico(tutte, { riferimento, corpo }); k != null && tutte.length < serie.length + max; k = prossimoCarico(tutte, { riferimento, corpo })) {
    if (tutte.length > serie.length && k + corpo > riferimento * SCALA.at(-1) + 1.25) break;
    tutte.push({ kg: k, reps: 3, daFare: true });
  }
  const da = Math.max(0, Math.min(serie.length - 3, tutte.length - max));
  return tutte.slice(da, da + max);
}

// L'esercizio come va nel diario. Le triple leggere sono avvicinamento: non devono
// contare come serie allenanti per i muscoli.
export function esercizioDaTest(nome, serie, { corpo = 0, riparti = false, id }) {
  const st = stimaTest(serie, corpo);
  return {
    nome, lift: null, rec: "", rir: "", testMax: true, oneRM: st.valore, ...(riparti ? { riparti: true } : {}),
    serie: serie.map(s => ({ _id: id(), kg: s.kg, reps: s.reps, eseguita: true, sforzo: s === st.migliore ? "hard" : (epley(s.kg + corpo, s.reps) || 0) < st.valore * 0.8 ? "warmup" : null })),
  };
}
export const campoProfilo = nome => CAMPO_PROFILO[chiaveEsercizio(nome)] || null;
