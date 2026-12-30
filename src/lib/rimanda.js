// ─── RIMANDARE UN PROTOCOLLO ──────────────────────────────────────────────────
// Quando si salta un allenamento, da quel giorno in poi tutto quello che resta del
// protocollo si sposta in avanti, nello stesso ordine. Quello già fatto non si muove.
import { giorniPrima, giorniTra } from "./dateKeys.js";
import { sedutaFatta } from "./progressoProtocollo.js";

const giornoDi = k => (new Date(k + "T00:00:00").getDay() + 6) % 7;

// → { quante, scelte: [{ id, nome, mappa: { da: a }, riparte, finisce, occupati }] } o null
export function rimandi(sessions = {}, id, da, oggi) {
  const sue = Object.keys(sessions).filter(k => k >= da && sessions[k]?.protocolloId === id && !sedutaFatta(sessions[k])).sort();
  if (!sue.length || sue[0] !== da) return null;
  const preso = k => !!sessions[k]?.sessione?.length && !sue.includes(k);
  const scelta = (sceltaId, nome, date) => ({
    id: sceltaId, nome, mappa: Object.fromEntries(sue.map((k, i) => [k, date[i]])), riparte: date[0], finisce: date.at(-1), occupati: date.filter(preso).length,
  });
  const slitta = n => sue.map(k => giorniPrima(k, -n));
  const scelte = [];

  // Al prossimo allenamento: ognuno prende il posto di quello dopo. In fondo se ne
  // aggiungono, negli stessi giorni della settimana e solo dove non c'è già altro.
  if (sue.length > 1) {
    const date = sue.filter(k => k >= oggi && k !== da), abituali = new Set(sue.map(giornoDi));
    let k = date.at(-1) || giorniPrima(oggi, 1);
    for (let giri = 0; date.length < sue.length && giri < 1000; giri++) { k = giorniPrima(k, -1); if (abituali.has(giornoDi(k)) && !preso(k)) date.push(k); }
    scelte.push(scelta("prossimo", "Al prossimo allenamento", date));
  }
  const passati = Math.max(0, giorniTra(da, oggi));
  scelte.push(scelta("giorno", passati ? "Riparti da oggi" : "Di un giorno", slitta(Math.max(1, passati))));
  scelte.push(scelta("settimana", passati > 7 ? "Allo stesso giorno della settimana" : "Di una settimana", slitta(7 * Math.max(1, Math.ceil(passati / 7)))));
  return { quante: sue.length, scelte: scelte.filter((s, i) => scelte.findIndex(x => x.riparte === s.riparte && x.finisce === s.finisce) === i) };
}

export function applicaRimando(sessions, mappa) {
  const out = { ...sessions };
  for (const k of Object.keys(mappa)) delete out[k];
  for (const [k, a] of Object.entries(mappa)) out[a] = sessions[k];
  return out;
}
