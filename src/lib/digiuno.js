// ─── DOPO UN DIGIUNO ──────────────────────────────────────────────────────────
// L'obiettivo di calorie è una media. Un giorno a zero la abbassa di un settimo e si
// dimagrisce più in fretta del piano: quelle calorie si dividono sui sei giorni dopo.
// Guardando solo indietro vale anche per un digiuno deciso la mattina, e con lo stesso
// ritmo ogni settimana la media torna esatta.
import { giorniPrima } from "./dateKeys.js";
import { eDigiuno } from "./nutrizione.js";

const MAX = 2;   // con tre digiuni i giorni pieni salirebbero quasi del doppio

// Per quanto moltiplicare l'obiettivo di quel giorno, e per quali digiuni
export function recuperoDigiuni(foodLog = {}, dkey) {
  const giorni = [];
  if (!eDigiuno(foodLog[dkey])) for (let i = 1; i <= 6; i++) { const k = giorniPrima(dkey, i); if (eDigiuno(foodLog[k])) giorni.push(k); }
  return { fattore: 7 / (7 - Math.min(MAX, giorni.length)), giorni };
}

// L'obiettivo di un giorno: base, digiuni dei giorni prima, allenamento.
export function obiettivoGiorno({ g, foodLog, sessions, dkey, dividi = true }) {
  const base = Number(g?.kcal) || 0, bonus = sessions?.[dkey]?.sessione?.length ? Number(g?.bonusAllenamento) || 0 : 0;
  if (!dividi) return base + bonus;
  return eDigiuno(foodLog?.[dkey]) ? 0 : Math.round(base * recuperoDigiuni(foodLog, dkey).fattore) + bonus;
}
