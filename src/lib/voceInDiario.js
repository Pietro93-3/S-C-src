// ─── CIRCUITI E CARDIO DEI PROTOCOLLI ─────────────────────────────────────────
// Le voci che non sono esercizi, uguali nei due tipi di protocollo (a sedute e a settimane):
//   { t: "circ", id, v, giri?, aft? } · { t: "circ", mio } · { t: "cardio", tipo, durataMin, … }
import { circuitoInDiario } from "./circuitoInDiario.js";
import { versioni } from "./versioni.js";
import { COND_WORKOUTS } from "../data/conditioning.js";
import { CARDIO_TYPES } from "../data/cardio.js";

export const eVoce = e => e?.t === "circ" || e?.t === "cardio";
export const workoutDi = v => v.mio || COND_WORKOUTS.find(w => w.id === v.id) || null;
export const etichettaCardio = tipo => CARDIO_TYPES.find(t => t.id === tipo)?.label || "Cardio";

// `piuMin` = minuti in più ogni settimana, solo nei protocolli a sedute: cardio e Zona 2 dell'Afterburner
export function minutiSettimana(v, w = 0) {
  if (!(v.piuMin > 0) || !w) return v;
  const max = v.t === "cardio" ? 1440 : 300, n = m => Math.min(max, (Number(m) || 0) + v.piuMin * w);
  if (v.t === "cardio") return Number(v.durataMin) > 0 ? { ...v, durataMin: n(v.durataMin) } : v;
  return v.aft ? { ...v, aft: { ...v.aft, min: n(v.aft.min) } } : v;
}

export function voceInDiario(voce, settimana, avanti = 0) {
  const { t, ss, piuMin, ...v } = minutiSettimana(voce, avanti); // eslint-disable-line no-unused-vars
  const segni = { fromProtocol: true, settimana };
  if (t === "cardio") return [{ nome: etichettaCardio(v.tipo), lift: null, rec: "", rir: "", serie: [], previsto: v, ...segni }];
  const w = workoutDi(v);
  if (!w) return [];
  return [{ ...circuitoInDiario(w, v.mio ? { id: "classica", label: null, testo: null } : versioni(w).find(x => x.id === v.v) || versioni(w)[0]), ...(v.giri ? { giriCircuito: v.giri } : {}), ...(v.aft ? { aft: JSON.parse(JSON.stringify(v.aft)) } : {}), ...segni }];
}
