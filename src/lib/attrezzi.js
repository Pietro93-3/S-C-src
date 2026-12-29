// ─── BILANCIERE E DISCHI DELLA PALESTRA ───────────────────────────────────────
// Da qui li prende il riscaldamento. Senza una scelta: 20 kg e dischi da 25 in giù.
import { loadLS, saveLS } from "./storage.js";

export const BARRE = [20, 15, 10];
export const TUTTI_I_DISCHI = [25, 20, 15, 10, 5, 2.5, 1.25, 0.5];
export const PREDEFINITI = { barra: 20, dischi: [25, 20, 15, 10, 5, 2.5, 1.25] };
const CHIAVE = "pb_attrezzi";

export function attrezzi() {
  const a = loadLS(CHIAVE, null);
  const dischi = TUTTI_I_DISCHI.filter(d => a?.dischi?.includes?.(d));
  return { barra: BARRE.includes(a?.barra) ? a.barra : PREDEFINITI.barra, dischi: dischi.length ? dischi : PREDEFINITI.dischi };
}
export function cambiaAttrezzi(patch) {
  const n = { ...attrezzi(), ...patch };
  if (!n.dischi.length) return attrezzi(); // almeno un disco resta
  saveLS(CHIAVE, n);
  return attrezzi();
}
