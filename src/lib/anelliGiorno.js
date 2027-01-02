// ─── GLI ANELLI DI UN GIORNO ──────────────────────────────────────────────────
// Cosa c'è in un giorno del calendario, in due anelli: i pesi e il resto (cardio, circuiti).
// `quando`: "passato" | "oggi" | "futuro". Finisher e Power sono addominali e potenza: stanno coi pesi.
// → { pesi, cardio, circuito }: null = non c'è; da 0 a 1 = quanto è fatto; "previsto" = in programma.
import { serieSvolta } from "./serieSvolta.js";
import { sedutaFatta } from "./progressoProtocollo.js";

export function anelliGiorno({ sess, cardioLog, timerWodLog, test, quando = "passato" }) {
  const futuro = quando === "futuro", daFare = quando === "passato" ? 0 : "previsto";
  const lista = sess?.sessione || [];
  let serie = 0, fatte = 0, circuitoDaFare = false, cardioDaFare = false;
  for (const ex of lista) {
    if (["finisher", "power"].includes(ex.condData?.categoria)) { serie++; if (!futuro && (ex.fatto || ex.finisher?.fatti > 0)) fatte++; continue; }
    if (ex.condData || ex.previsto) {
      if (ex.fatto || ex.runData?.sec || ex.enduranceData) continue;
      if (ex.previsto || ["cbi", "cai"].includes(String(ex.condData?.categoria || ex.condData?.mio?.timer?.cfg?.tipo).toLowerCase())) cardioDaFare = true; else circuitoDaFare = true;
      continue;
    }
    for (const s of ex.serie || []) { serie++; if (!futuro && serieSvolta(s, ex, sess) && [s.kg, s.reps, s.sec].some(x => Number(x) > 0 || /\d/.test(x || ""))) fatte++; }
  }
  // Quello che ha scritto il cronometro sta dove sta il suo circuito: un finisher coi pesi, un CBI o
  // un CAI nel cardio. Circuito è solo il resto: i Work Capacity, i WOD, un timer libero.
  const dove = r => {
    const suo = lista.find(e => r?.cond?.id && e.condData?.condId === r.cond.id);
    const c = String(r?.cond?.categoria || suo?.condData?.categoria || "").toLowerCase();
    return ["finisher", "power"].includes(c) ? "pesi" : ["cbi", "cai"].includes(c) || suo?.runData?.sec ? "cardio" : "circuito";
  };
  const dalTimer = new Set((timerWodLog || []).map(dove));
  const fatta = !futuro && sedutaFatta(sess);
  const cardio = (cardioLog || []).length > 0 || dalTimer.has("cardio") || lista.some(e => e.enduranceData || e.runData?.sec) ? 1 : cardioDaFare ? daFare : null;
  const circuito = dalTimer.has("circuito") || lista.some(e => e.condData && e.fatto && !e.runData?.sec && !["finisher", "power"].includes(e.condData.categoria)) ? 1 : circuitoDaFare && !cardio ? daFare : null;
  let pesi = serie ? (futuro ? "previsto" : fatte / serie) : null;
  if (pesi == null && dalTimer.has("pesi")) pesi = 1; // un finisher fatto dal Timer, senza metterlo in diario
  // Una giornata segnata senza serie (un test, una nota, un finisher) è fatta lo stesso
  if (pesi == null && cardio == null && circuito == null) pesi = fatta ? 1 : sess && (lista.length || sess.groups?.length || sess.fromProtocol) ? (futuro ? "previsto" : 0) : null;
  if (pesi === 0 && !futuro && fatta && !cardio && !circuito) pesi = 1;
  // Un test dei massimali in programma è un allenamento coi pesi ancora da fare
  if (pesi == null && test?.length) pesi = daFare;
  return { pesi, cardio, circuito };
}
