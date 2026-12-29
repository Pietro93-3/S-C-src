// ─── I NOMI DEI CIRCUITI NEL DIARIO ───────────────────────────────────────────
// Diario e risultati tengono una copia del nome e del testo della versione. Quando il
// catalogo li cambia, le copie si riallineano all'avvio: comanda l'id, che non cambia mai.
import { COND_WORKOUTS } from "../data/conditioning.js";
import { FAMOUS_WODS } from "../data/wods.js";
import { versioni } from "./versioni.js";

const CATALOGO = new Map(COND_WORKOUTS.map(w => [w.id, w]));

const WOD = new Map(FAMOUS_WODS.map(w => [w.id, w]));

export function sessioniConNomi(sessions = {}) {
  let cambiato = false;
  const out = {};
  for (const [k, s] of Object.entries(sessions || {})) {
    let titolo = s?.titolo, toccata = false;
    const sessione = Array.isArray(s?.sessione) ? s.sessione.map(ex => {
      const wod = WOD.get(ex?.wodData?.wodId);
      if (wod && ex.nome !== wod.nome) { toccata = true; return { ...ex, nome: wod.nome }; }
      const cd = ex?.condData, w = !cd?.mio && CATALOGO.get(cd?.condId);
      if (!w) return ex;
      const v = versioni(w).find(x => x.id === (cd.versione || "classica"));
      const testo = v ? v.testo : cd.versioneTesto ?? null;
      if (ex.nome === w.nome && (cd.versioneTesto ?? null) === testo) return ex;
      if (typeof titolo === "string" && ex.nome) titolo = titolo.replace(ex.nome, () => w.nome);
      toccata = true;
      return { ...ex, nome: w.nome, condData: { ...cd, versioneTesto: testo } };
    }) : null;
    if (toccata) cambiato = true;
    out[k] = toccata ? { ...s, sessione, ...(titolo !== s.titolo ? { titolo } : {}) } : s;
  }
  return cambiato ? out : sessions;
}

export function risultatiConNomi(log = {}) {
  let cambiato = false;
  const out = {};
  for (const [k, lista] of Object.entries(log || {})) {
    out[k] = Array.isArray(lista) ? lista.map(e => {
      const w = !e?.cond?.mio && CATALOGO.get(e?.cond?.id);
      if (!w || e.cond.nome === w.nome) return e;
      cambiato = true;
      return { ...e, cond: { ...e.cond, nome: w.nome } };
    }) : lista;
  }
  return cambiato ? out : log;
}

// Lo storico dei WOD: { data: [{ wodId, nome, … }] }
export function wodConNomi(log = {}) {
  let cambiato = false;
  const out = {};
  for (const [k, lista] of Object.entries(log || {})) {
    out[k] = Array.isArray(lista) ? lista.map(e => {
      const w = WOD.get(e?.wodId);
      if (!w || e.nome === w.nome) return e;
      cambiato = true;
      return { ...e, nome: w.nome };
    }) : lista;
  }
  return cambiato ? out : log;
}
