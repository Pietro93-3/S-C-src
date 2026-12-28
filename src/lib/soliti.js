// ─── I TUOI SOLITI ────────────────────────────────────────────────────────────
// Gli esercizi che si fanno più spesso, per gruppo: stanno in cima alla scelta,
// così la libreria lunga non si scorre ogni volta. Contano i giorni in cui
// l'esercizio è stato svolto davvero, non le serie né le sedute programmate.
import { EXERCISE_LIBRARY, groupOf } from "../data/exercises.jsx";
import { chiaveEsercizio, serieSvolta } from "./carichiRiferimento.js";
import { giorniPrima } from "./dateKeys.js";

export const SOLITI_GIORNI = 90;
export const SOLITI_MAX = 6;
const METODO = /\s*\((TUT|Plus Set|Rest pause|Drop set|Cluster|Iso hold)\)$/i;

// "Stacco da terra" dei vecchi protocolli è il "Deadlift" della libreria
const DI_LIBRERIA = new Map();
for (const n of EXERCISE_LIBRARY) if (!DI_LIBRERIA.has(chiaveEsercizio(n))) DI_LIBRERIA.set(chiaveEsercizio(n), n);

// { Legs: ["Squat", …], Chest: […] } — dal più frequente, a parità il più recente
export function soliti(sessions = {}, miei = [], oggi) {
  const dal = giorniPrima(oggi, SOLITI_GIORNI);
  const suoi = new Map(miei.map(e => [chiaveEsercizio(e.name), e]));
  const conta = new Map();
  for (const [data, sess] of Object.entries(sessions || {})) {
    if (data < dal || data > oggi) continue;
    const visti = new Set();
    for (const ex of sess?.sessione || []) {
      if (!ex?.nome || ex.condData || /^superset:/i.test(ex.nome)) continue;
      const nome = ex.nome.replace(METODO, "").trim(), k = chiaveEsercizio(nome);
      if (visti.has(k) || !(ex.serie || []).some(s => serieSvolta(s, ex, sess))) continue;
      visti.add(k);
      const v = conta.get(k) || { nome: suoi.get(k)?.name || DI_LIBRERIA.get(k) || nome, volte: 0, ultima: "" };
      v.volte++;
      if (data > v.ultima) v.ultima = data;
      conta.set(k, v);
    }
  }
  const out = {};
  const fila = [...conta].filter(([, v]) => v.volte >= 2)
    .sort(([, a], [, b]) => b.volte - a.volte || b.ultima.localeCompare(a.ultima) || a.nome.localeCompare(b.nome));
  for (const [k, v] of fila) {
    const g = suoi.get(k)?.group || groupOf(v.nome);
    if (g && (out[g] ||= []).length < SOLITI_MAX) out[g].push(v.nome);
  }
  return out;
}
