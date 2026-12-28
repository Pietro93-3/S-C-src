// ─── CALCOLO CARICHI ESERCIZI ZAVORRATI (trazioni/dip) ────────────────────────
// Regola del metodo (dal file protocolli): negli esercizi zavorrati il carico
// realmente mosso è "peso corporeo + zavorra". Tutti i massimali e le percentuali
// ragionano sul TOTALE; la zavorra è solo ciò che si aggiunge/toglie da quel totale.
//
// - 1RM totale     = (peso_corporeo + zavorra) × (1 + reps/30)      [Epley sul totale]
// - carico(%)      = 1RM_totale × %                                 [carico totale bersaglio]
// - zavorra mostrata = max(0, carico(%) − peso_corporeo)            [clamp a 0]
//
// Il clamp tocca SOLO il valore mostrato all'utente: i calcoli interni (1RM, %)
// restano sul totale reale. Se il carico totale è sotto il peso corporeo, si lavora
// a corpo libero (eventualmente con assistenza dell'elastico).

// I lift che seguono questa logica. Gli altri usano il carico diretto del bilanciere.
export const WEIGHTED_LIFTS = new Set(['pullupZav', 'dipZav']);

export function isWeightedLift(lift) {
  return WEIGHTED_LIFTS.has(lift);
}

// Peso corporeo corrente: ultimo valore datato in bwLog ({ [dateKey]: { kg, ts } }),
// altrimenti il weight del profilo. Un log non vuoto vince sempre sul profilo.
export function latestBodyweight(bwLog, profile) {
  if (bwLog && typeof bwLog === 'object') {
    const keys = Object.keys(bwLog).sort(); // date "YYYY-MM-DD" ordinabili lessicograficamente
    for (let i = keys.length - 1; i >= 0; i--) {
      const entry = bwLog[keys[i]];
      const kg = entry && Number(entry.kg);
      if (kg && kg > 0) return kg;
    }
  }
  const w = profile && Number(profile.weight);
  return w && w > 0 ? w : 0;
}

// Peso corporeo che si aveva in un certo giorno: l'ultima pesata fino ad allora,
// altrimenti la prima dopo, altrimenti il profilo. Una trazione di due mesi fa ha
// spostato il corpo di due mesi fa: sommarle il peso di oggi falsa il massimale.
// Si chiede una volta per ogni seduta del diario: l'elenco delle pesate si ordina una
// volta sola per diario del peso, non a ogni domanda.
const ordinate = new WeakMap();
function pesate(bwLog) {
  let v = ordinate.get(bwLog);
  if (!v) ordinate.set(bwLog, v = Object.keys(bwLog).filter(k => Number(bwLog[k]?.kg) > 0).sort());
  return v;
}
export function bodyweightAt(bwLog, profile, dateKey) {
  const keys = bwLog && typeof bwLog === 'object' ? pesate(bwLog) : [];
  if (!keys.length) return latestBodyweight(null, profile);
  let giu = 0, su = keys.length;              // la prima pesata dopo quel giorno
  while (giu < su) { const m = (giu + su) >> 1; if (keys[m] <= dateKey) giu = m + 1; else su = m; }
  return Number(bwLog[keys[Math.max(0, giu - 1)]].kg);
}

// Carico totale bersaglio per una percentuale del 1RM totale.
export function totalTargetLoad(oneRepMaxTotal, pct) {
  const rm = Number(oneRepMaxTotal) || 0;
  const p = Number(pct) || 0;
  if (rm <= 0 || p <= 0) return 0;
  return rm * p / 100;
}

// Zavorra da mostrare all'utente per un carico totale bersaglio.
// Clampa a 0 (mai negativa): sotto il peso corporeo → corpo libero.
// Arrotonda a 0.5 kg, coerente con calcolaKgSuggerito.
export function zavorraFromTotal(totalLoadKg, bodyweightKg) {
  const total = Number(totalLoadKg) || 0;
  const bw = Number(bodyweightKg) || 0;
  const raw = total - bw;
  const clamped = raw > 0 ? raw : 0;
  return Math.round(clamped * 2) / 2;
}

// true se a quella percentuale si lavora a corpo libero (carico totale ≤ peso corporeo).
export function isBodyweightOnly(totalLoadKg, bodyweightKg) {
  return (Number(totalLoadKg) || 0) <= (Number(bodyweightKg) || 0);
}

// Helper componibile: dalla percentuale e dal 1RM totale, ritorna sia la zavorra
// da mostrare sia il flag "corpo libero". rmTotal è il massimale TOTALE memorizzato.
export function zavorraSuggerita(rmTotal, pct, bodyweightKg) {
  const total = totalTargetLoad(rmTotal, pct);
  return {
    zavorra: zavorraFromTotal(total, bodyweightKg),
    corpoLibero: isBodyweightOnly(total, bodyweightKg),
    caricoTotale: Math.round(total * 2) / 2,
  };
}
