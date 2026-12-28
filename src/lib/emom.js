// ─── MINUTI DI UN EMOM ────────────────────────────────────────────────────────
// Ogni esercizio può dire in quale minuto sta (`min`, da 1): più esercizi nello
// stesso minuto si fanno insieme, e finiti i minuti si ricomincia dal primo. Un
// minuto vuoto è riposo. Senza `min` (circuiti del catalogo, dati di prima) vale
// la regola vecchia: uno per minuto, a rotazione.
export function minutiEmom(esercizi, quanti = 0) {
  const lista = esercizi || [];
  const conMin = lista.some(e => e.min > 0);
  const posto = (e, i) => (conMin ? Math.max(1, e.min || 1) : i + 1);
  const n = Math.max(quanti || 0, ...lista.map(posto), 0);
  return Array.from({ length: n }, (_, m) => lista.filter((e, i) => posto(e, i) === m + 1));
}

export const daMinuti = minuti => ({
  esercizi: minuti.flatMap((g, m) => g.map(e => ({ nome: e.nome, reps: e.reps || null, min: m + 1 }))),
  emomMinuti: minuti.length,
});

// Tutti nello stesso minuto: è quello che ci si aspetta aggiungendoli a mano
export const insieme = esercizi => ((esercizi || []).some(e => e.min) ? esercizi : (esercizi || []).map(e => ({ ...e, min: 1 })));

export const nomeMinuto = (i, cfg) => `${(cfg?.emomIntSec ?? 60) === 60 ? "Minuto" : "Intervallo"} ${i + 1}`;
export const testoEsercizio = e => (e.reps ? `${e.reps} ${e.nome}` : e.nome);
