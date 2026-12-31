// ─── MENO SPAZIO PER LO STESSO DIARIO ─────────────────────────────────────────
// Due cose pesavano senza servire: il codice di ogni serie (36 caratteri: bastano 8, serve solo
// a distinguerla dalle altre dello stesso esercizio) e la `note` scritta dai metodi, che si mostra
// solo nei vecchi ibridi. Si tolgono all'avvio. La `nota` dell'utente è un'altra cosa e resta.
// E un segno che mancava alle serie preparate prima della v86: senza peso, da oggi in poi e
// mai toccate sembravano già fatte.
import { serieSvolta, segnata } from "./serieSvolta.js";
import { oggiChiave } from "./dateKeys.js";

const LUNGO = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function alleggerisci(sessions = {}, oggi = oggiChiave()) {
  let cambiato = false;
  const out = {};
  for (const [k, s] of Object.entries(sessions || {})) {
    let toccata = false;
    const sessione = Array.isArray(s?.sessione) ? s.sessione.map(ex => {
      if (!Array.isArray(ex?.serie)) return ex;
      const superflua = q => q && "note" in q && !ex.fromHybrid;
      const preparata = q => k >= oggi && q && !segnata(q) && !(Number(q.kg) > 0 || Number(q.sec) > 0) && serieSvolta(q, ex, s);
      if (!ex.serie.some(q => superflua(q) || preparata(q) || LUNGO.test(q?._id))) return ex;
      toccata = true;
      return { ...ex, serie: ex.serie.map(q => {
        const n = preparata(q) ? { ...q, daFare: true } : { ...q };
        if (superflua(q)) delete n.note;
        if (LUNGO.test(q?._id)) n._id = q._id.slice(0, 8);
        return q ? n : q;
      }) };
    }) : null;
    out[k] = toccata ? { ...s, sessione } : s;
    cambiato ||= toccata;
  }
  return cambiato ? out : sessions;
}
