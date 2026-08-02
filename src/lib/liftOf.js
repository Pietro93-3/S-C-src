// ─── RICONOSCIMENTO DELLE TRE ALZATE ──────────────────────────────────────────
// Serve a dire se un esercizio del diario "è" squat, panca o stacco, perché su
// questo si basano massimali stimati, livello di forza, progressione e migliori
// carichi per ripetizioni.
//
// SOLO I TRE FONDAMENTALI. Nient'altro entra in questi numeri: né le varianti
// (panca coi manubri, squat lowbar, stacco rumeno, front squat…), né tantomeno
// gli esercizi che si eseguono sopra una panca senza essere una panca — curl su
// panca inclinata, croci, alzate laterali, crunch su panca declinata, french
// press, dip. Era da lì che arrivava un curl da 14,5 kg nella colonna panca.
//
// Il confronto è sul nome INTERO, non su un pezzo: "Croci su panca piana" non è
// "Panca piana". Ogni alzata ha più scritture perché libreria e protocolli le
// chiamano in modo diverso (la libreria dice "Deadlift", i protocolli "Stacco da
// terra"), e sono tutte la stessa cosa.
const NOMI = {
  squat: ["squat", "back squat"],
  bench: ["panca piana", "panca", "bench press"],
  dead:  ["stacco da terra", "stacco", "deadlift"],
};

const MAPPA = (() => {
  const m = {};
  for (const [lift, nomi] of Object.entries(NOMI)) for (const n of nomi) m[n] = lift;
  return m;
})();

export function liftOf(nome, liftDichiarato) {
  // I protocolli dichiarano squat/bench/dead soltanto sui tre fondamentali: le
  // varianti hanno un identificativo proprio (frontSq, sumoSq, trapDead…), che
  // qui non corrisponde a nulla ed è quindi già escluso.
  if (liftDichiarato && ["squat", "bench", "dead"].includes(liftDichiarato)) return liftDichiarato;
  const n = (nome || "").trim().toLowerCase().replace(/\s+/g, " ");
  return MAPPA[n] || null;
}

// Esposta per i test: quali nomi della libreria contano come alzata.
export function nomiPerAlzata(lift) {
  return Object.entries(MAPPA).filter(([, l]) => l === lift).map(([n]) => n);
}
