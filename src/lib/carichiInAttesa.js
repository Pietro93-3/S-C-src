// ─── UN PROTOCOLLO CHE DEVE ANCORA COMINCIARE ─────────────────────────────────
// I kg si scrivono quando lo si mette in calendario. Se comincia fra un mese e intanto i
// massimali salgono, le sue sedute seguono: fino alla prima serie svolta, poi restano ferme,
// perché le percentuali di un ciclo si calcolano tutte sullo stesso massimale.
// Si va solo in su: un massimale che esce dai 30 giorni non vuol dire che si è perso forza.
import { trainingMax } from "./metodo531.js";
import { sedutaToccata } from "./progressoProtocollo.js";

export function inAttesa(sessions = {}, st) {
  if (!st?.protocolloId || st.sospeso) return false;
  const sue = Object.entries(sessions).filter(([k, s]) => k >= (st.inizio || st.startDate || "") && s?.protocolloId === st.protocolloId);
  return sue.length > 0 && !sue.some(([, s]) => sedutaToccata(s));
}

// I due insiemi di massimali → quello più alto voce per voce, o null se niente è salito
export function massimaliSaliti(prima = {}, ora = {}) {
  const out = { ...prima };
  let saliti = false;
  for (const [k, v] of Object.entries(ora)) {
    if (k.endsWith("_tm") || !(Number(v) > (Number(prima[k]) || 0))) continue;
    out[k] = v; saliti = true;
    // Il Training Max del 5/3/1 può essere quello raggiunto in un ciclo prima: non scende
    if (`${k}_tm` in ora) out[`${k}_tm`] = Math.max(Number(prima[`${k}_tm`]) || 0, trainingMax(v));
  }
  return saliti ? out : null;
}

// `costruisci(sess, carichi)` rifà la seduta com'era e come sarebbe adesso: cambiano solo i kg
// ancora uguali a quelli proposti, quelli scritti a mano restano.
export function alzaCarichi(sessions, st, { oggi, costruisci, prima, ora }) {
  const out = { ...sessions };
  for (const [k, s] of Object.entries(sessions)) {
    if (k < oggi || k < (st.inizio || "") || s?.protocolloId !== st.protocolloId) continue;
    const a = costruisci(s, prima)?.sessione, b = costruisci(s, ora)?.sessione;
    if (!a || !b) continue;
    out[k] = { ...s, sessione: s.sessione.map((ex, i) => {
      const x = a[i], y = b[i];
      if (!x?.serie?.length || x.nome !== ex.nome || !ex.serie) return ex;
      return {
        ...ex, ...(ex.commento && ex.commento === x.commento ? { commento: y.commento } : {}),
        serie: ex.serie.map((q, j) => (x.serie[j] && String(q.kg ?? "") === String(x.serie[j].kg ?? "") && y.serie[j].kg !== "" ? { ...q, kg: y.serie[j].kg } : q)),
      };
    }) };
  }
  return out;
}
