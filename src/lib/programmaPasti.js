// ─── PASTI PREVISTI ───────────────────────────────────────────────────────────
// "Ripeti la settimana": gli stessi pasti, sette giorni dopo. Stanno in una chiave
// loro (`pb_piano_pasti`) e non in foodLog, così finché non si confermano non contano
// da nessuna parte: calorie, stime, spesa, andamento.
import { giorniPrima } from "./dateKeys.js";

const TIENI = 7;   // un giorno passato si può ancora confermare per una settimana
let n = 0;
const idNuovo = () => `food_${Date.now()}_p${n++}`;

// giorni: [{ data, voci }] → { "YYYY-MM-DD": [voci] }, da oggi in poi. Digiuni e totali no;
// nemmeno i pasti che quel giorno sono già segnati.
export function programma(giorni, foodLog, oggi) {
  const out = {};
  for (const { data, voci } of giorni) {
    const k = giorniPrima(data, -7);
    if (k < oggi) continue;
    const fatti = new Set((foodLog[k] || []).filter(v => !v.riepilogo).map(v => v.pasto));
    const previsti = voci.filter(v => !v.riepilogo && !fatti.has(v.pasto)).map(v => ({ ...v, id: idNuovo() }));
    if (previsti.length) out[k] = previsti;
  }
  return out;
}

export const pulisciPiano = (piano, oggi) => Object.fromEntries(Object.entries(piano || {}).filter(([k, v]) => k >= giorniPrima(oggi, TIENI) && Array.isArray(v) && v.length));

// Divide un giorno: quello che si conferma (o si toglie) e quello che resta. pasto null = tutto
export function stacca(piano, dkey, pasto = null) {
  const voci = piano[dkey] || [], presi = pasto ? voci.filter(v => v.pasto === pasto) : voci, resto = pasto ? voci.filter(v => v.pasto !== pasto) : [];
  const nuovo = { ...piano };
  if (resto.length) nuovo[dkey] = resto; else delete nuovo[dkey];
  return { presi, piano: nuovo };
}
