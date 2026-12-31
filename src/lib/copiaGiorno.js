// ─── DA CHE GIORNO COPIARE ────────────────────────────────────────────────────
// Un protocollo riempie mesi di sedute uguali: si elencano gli allenamenti diversi fra loro,
// ciascuno una volta sola. Prima i fatti, dal più recente; poi quelli mai fatti, dal più vicino.
import { sedutaFatta } from "./progressoProtocollo.js";
import { oggiChiave } from "./dateKeys.js";

const firma = s => s.sessione.map(ex => ex.nome).sort().join("|");

export function giorniDaCopiare(sessions = {}, escluso, oggi = oggiChiave()) {
  const giorni = Object.keys(sessions).filter(k => k !== escluso && sessions[k]?.sessione?.length).sort();
  const fatti = new Map(), altri = new Map(), mai = [];
  for (const k of [...giorni].reverse()) {
    if (k > oggi || !sedutaFatta(sessions[k])) { mai.push(k); continue; }
    const f = firma(sessions[k]);
    if (fatti.has(f)) fatti.get(f).volte++; else fatti.set(f, { chiave: k, volte: 1 });
  }
  const inOrdine = [...mai.filter(k => k >= oggi).reverse(), ...mai.filter(k => k < oggi)];
  for (const k of inOrdine) {
    const f = firma(sessions[k]);
    if (!fatti.has(f) && !altri.has(f)) altri.set(f, { chiave: k, volte: 0 });
  }
  return { fatti: [...fatti.values()], altri: [...altri.values()] };
}
