// ─── I CIRCUITI CHE SI FANNO ──────────────────────────────────────────────────
// Stanno in cima a Condizionamento. Come i soliti esercizi (soliti.js): contano i giorni in
// cui il circuito è stato finito, in diario o col cronometro, non quelli solo programmati.
import { eFinisher, leggiFinisher } from "./finisher.js";
import { giorniPrima, giorniTra, oggiChiave } from "./dateKeys.js";

// Oggi un finisher segnato a mano è finito solo ai giri minimi: a metà lavoro, tornando
// dal timer o da un'altra sezione, deve restare aperto.
export function circuitoFinito(ex, dkey) {
  if (!ex?.condData) return false;
  if (ex.fatto || ex.runData?.sec > 0) return true;
  const fatti = eFinisher(ex) ? ex.finisher?.fatti || 0 : 0;
  return fatti > 0 && (dkey < oggiChiave() || fatti >= (leggiFinisher(ex.condData)?.giriMin || 1));
}

const GIORNI = 90;
export const CIRCUITI_SOLITI_MAX = 5;

// { id: { volte, data, min, risultato } }: data e numeri sono dell'ultima volta
export function voltePerCircuito(sessions = {}, timerWodLog = {}, oggi = oggiChiave()) {
  const dal = giorniPrima(oggi, GIORNI), out = {};
  const dentro = k => k >= dal && k <= oggi;
  const segna = (id, k, dati) => {
    const v = (out[id] ||= { giorni: new Set(), data: "" });
    v.giorni.add(k);
    if (k > v.data) { v.data = k; v.min = null; v.risultato = null; }
    if (k === v.data) Object.assign(v, dati);
  };
  for (const k of Object.keys(sessions || {}).filter(dentro)) {
    for (const ex of sessions[k]?.sessione || []) {
      if (ex?.condData?.condId && circuitoFinito(ex, k)) segna(ex.condData.condId, k, ex.runData?.sec > 0 ? { min: Math.round(ex.runData.sec / 60) } : {});
    }
  }
  for (const k of Object.keys(timerWodLog || {}).filter(dentro)) for (const e of timerWodLog[k] || []) if (e?.cond?.id) segna(e.cond.id, k, e.mode === "fasi" ? {} : { risultato: e });
  return Object.fromEntries(Object.entries(out).map(([id, { giorni, ...v }]) => [id, { ...v, volte: giorni.size }]));
}

// Gli id, dal più frequente; a parità il più recente
export const ordineSoliti = volte => Object.entries(volte).sort(([, a], [, b]) => b.volte - a.volte || b.data.localeCompare(a.data)).map(([id]) => id);

export function quandoUltima(data, oggi = oggiChiave()) {
  const g = giorniTra(data, oggi);
  return g <= 0 ? "oggi" : g === 1 ? "ieri" : new Date(`${data}T12:00`).toLocaleDateString("it-IT", { day: "numeric", month: "long" });
}
