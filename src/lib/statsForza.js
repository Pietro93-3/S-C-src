// ─── STATISTICHE DI FORZA ─────────────────────────────────────────────────────

export const RAPPORTI_ATTESI = {
  panca_squat:  { valore: 0.75, label: "Bench press / Squat" },
  stacco_squat: { valore: 1.20, label: "Deadlift / Squat" },
};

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
