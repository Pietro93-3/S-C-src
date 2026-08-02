// ─── STORICO DI UN CIRCUITO ───────────────────────────────────────────────────
// "GC#22 fatto oggi" contro "GC#22 fatto fra un anno": perché il confronto sia
// possibile, il risultato salvato dal timer deve sapere DA QUALE circuito arriva.
// Prima non lo sapeva — restava un AMRAP da 45 minuti come tanti — quindi lo
// storico non era ricostruibile nemmeno a posteriori.
//
// Il verso del miglioramento cambia col formato: in un AMRAP più giri è meglio,
// in un lavoro a tempo meno secondi è meglio. Confrontare i numeri senza sapere
// questo produrrebbe record al contrario.
import { giorniTra } from "./dateKeys.js";

export function risultatiDiCircuito(timerWodLog = {}, condId) {
  if (!condId) return [];
  const out = [];
  for (const [data, lista] of Object.entries(timerWodLog)) {
    for (const e of lista || []) {
      if (e?.cond?.id !== condId) continue;
      out.push({ ...e, data });
    }
  }
  // Dal più recente: è l'ordine in cui si guarda uno storico.
  return out.sort((a, b) => (a.data === b.data ? (b.ts || 0) - (a.ts || 0) : b.data.localeCompare(a.data)));
}

// Valore confrontabile di un risultato, con il verso del miglioramento.
// { valore, unita, piuAltoMeglio }
export function valoreRisultato(entry) {
  if (!entry) return null;
  const r = entry.risultato || {};
  if (entry.mode === "amrap") {
    const giri = Number(r.round ?? r.rounds ?? (entry.giri || []).filter(g => g.completo).length);
    return Number.isFinite(giri) ? { valore: giri, unita: giri === 1 ? "giro" : "giri", piuAltoMeglio: true } : null;
  }
  const sec = Number(r.sec ?? r.secondi ?? r.tempo);
  if (Number.isFinite(sec) && sec > 0) return { valore: sec, unita: "s", piuAltoMeglio: false };
  return null;
}

// Il migliore di sempre, secondo il verso giusto.
export function miglioreDiSempre(risultati = []) {
  let best = null, bestVal = null;
  for (const r of risultati) {
    const v = valoreRisultato(r);
    if (!v) continue;
    if (bestVal == null || (v.piuAltoMeglio ? v.valore > bestVal : v.valore < bestVal)) {
      bestVal = v.valore; best = r;
    }
  }
  return best;
}

// Confronto fra l'ultimo risultato e quello prima: cosa è cambiato, e in quanto
// tempo. Restituisce null quando non c'è un termine di paragone — dire "primo
// tentativo" è più onesto che mostrare un +0%.
export function confrontoUltimo(risultati = []) {
  if (risultati.length < 2) return null;
  const ora = valoreRisultato(risultati[0]);
  const prima = valoreRisultato(risultati[1]);
  if (!ora || !prima || !prima.valore) return null;

  const delta = ora.valore - prima.valore;
  const migliorato = ora.piuAltoMeglio ? delta > 0 : delta < 0;
  const uguale = delta === 0;

  return {
    delta,
    variazionePct: Math.round((delta / prima.valore) * 100),
    migliorato: uguale ? null : migliorato,
    giorniDaAllora: giorniTra(risultati[1].data, risultati[0].data),
    unita: ora.unita,
  };
}
