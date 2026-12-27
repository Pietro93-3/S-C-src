// ─── STATISTICHE DI FORZA ─────────────────────────────────────────────────────
// Due letture che il massimale da solo non dà.
//
// 1. PROGRESSIONE: quanto è cambiato il massimale stimato in un periodo. Il
//    numero assoluto dice dove sei, la variazione dice se il programma funziona.
//
// 2. EQUILIBRIO FRA LE ALZATE: i rapporti tipici fra i tre fondamentali sono
//    stabili abbastanza da segnalare uno squilibrio. Riferimenti d'uso comune
//    nella pratica di powerlifting: panca ≈ 0,75 × squat, stacco ≈ 1,2 × squat.
//    Sono indicazioni, non regole: leve lunghe o corte spostano i rapporti, e uno
//    scostamento non è un errore — è solo il punto da cui vale la pena guardare.
import { estimated1RMUpTo } from "./progressStats.js";
import { giorniPrima, oggiChiave, giorniTra } from "./dateKeys.js";

export const RAPPORTI_ATTESI = {
  panca_squat:  { valore: 0.75, label: "Bench press / Squat" },
  stacco_squat: { valore: 1.20, label: "Deadlift / Squat" },
};

// Massimali stimati oggi contro quelli di N giorni fa, per alzata e in totale.
// Se lo storico è più corto della finestra chiesta, il confronto parte dal primo
// allenamento registrato invece di sparire: `giorni` dice sempre su quale
// intervallo è stato fatto davvero il confronto.
export function progressioneForza(sessionsArr = [], { giorni = 90, todayKey } = {}) {
  const oggi = todayKey || oggiChiave();
  const ora = estimated1RMUpTo(sessionsArr, oggi);

  const richiesta = giorniPrima(oggi, giorni);
  const primoGiorno = sessionsArr.length ? sessionsArr[0].date : null;
  const riferimento = primoGiorno && primoGiorno > richiesta ? primoGiorno : richiesta;
  const prima = estimated1RMUpTo(sessionsArr, riferimento);
  const giorniEffettivi = Math.max(0, giorniTra(riferimento, oggi));

  // Punto di partenza per ogni alzata. Se all'inizio del periodo quell'alzata non
  // era ancora comparsa nel diario, il riferimento è la prima volta che compare
  // dentro il periodo: dire "da 0 kg a 132 kg" sarebbe falso, non un progresso.
  const primaNelPeriodo = primoValoreNelPeriodo(sessionsArr, riferimento, oggi);

  const perAlzata = {};
  for (const k of ["squat", "bench", "dead"]) {
    const a = Math.round(ora[k] || 0);
    const base = Math.round(prima[k] || primaNelPeriodo[k] || 0);
    perAlzata[k] = {
      ora: a,
      prima: base,
      delta: base > 0 ? a - base : null,
      variazione: base > 0 && a > 0 ? Math.round(((a - base) / base) * 1000) / 10 : null,
      confrontabile: base > 0 && a > 0,
    };
  }

  // Il totale somma solo le alzate confrontabili: mischiare un'alzata con storico
  // e una senza produrrebbe percentuali senza senso.
  const conf = ["squat", "bench", "dead"].filter(k => perAlzata[k].confrontabile);
  const totOra = conf.reduce((t, k) => t + perAlzata[k].ora, 0);
  const totPrima = conf.reduce((t, k) => t + perAlzata[k].prima, 0);

  return {
    giorni: giorniEffettivi,
    dal: riferimento,
    perAlzata,
    totale: {
      ora: totOra,
      prima: totPrima,
      alzate: conf.length,
      delta: totOra - totPrima,
      variazione: totPrima > 0 ? Math.round(((totOra - totPrima) / totPrima) * 1000) / 10 : null,
    },
  };
}

// Primo massimale stimato di ogni alzata all'interno del periodo: serve come
// punto di partenza quando prima del periodo quell'alzata non era mai comparsa.
function primoValoreNelPeriodo(sessionsArr, da, a) {
  const visto = { squat: 0, bench: 0, dead: 0 };
  for (const s of sessionsArr) {
    if (s.date < da || s.date > a) continue;
    const giorno = estimated1RMUpTo([s], s.date);
    for (const k of ["squat", "bench", "dead"]) {
      if (!visto[k] && giorno[k] > 0) visto[k] = giorno[k];
    }
  }
  return visto;
}

// Rapporti fra le alzate rispetto ai valori attesi. `scostamento` è in punti
// percentuali sul rapporto atteso: negativo = alzata indietro rispetto allo squat.
export function equilibrioAlzate({ squat = 0, bench = 0, dead = 0 } = {}) {
  if (!(squat > 0) || (!(bench > 0) && !(dead > 0))) return [];
  const righe = [];
  const aggiungi = (id, valore) => {
    const atteso = RAPPORTI_ATTESI[id].valore;
    const scostamento = Math.round(((valore - atteso) / atteso) * 100);
    let stato;
    if (scostamento <= -12) stato = { id: "indietro", label: "in ritardo", colore: "#F0883E" };
    else if (scostamento >= 12) stato = { id: "avanti", label: "in anticipo", colore: "#58A6FF" };
    else stato = { id: "equilibrato", label: "in equilibrio", colore: "#3FB950" };
    righe.push({
      id,
      label: RAPPORTI_ATTESI[id].label,
      valore: Math.round(valore * 100) / 100,
      atteso,
      scostamento,
      stato,
    });
  };
  if (bench > 0) aggiungi("panca_squat", bench / squat);
  if (dead > 0) aggiungi("stacco_squat", dead / squat);
  return righe;
}
