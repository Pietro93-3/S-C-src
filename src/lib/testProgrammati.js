// ─── TEST DEI MASSIMALI IN PROGRAMMA ──────────────────────────────────────────
// { "2027-01-04": ["Squat"] }, in pb_test_programmati. Stanno fuori dal diario finché non
// si fanno: così non contano come serie, né come seduta svolta. Fatto il test, in diario
// ci vanno le sue serie e da qui sparisce.
import { chiaveEsercizio } from "./carichiRiferimento.js";

const senza = (tutti, giorno, nomi) => {
  const restano = (tutti[giorno] || []).filter(n => !nomi.includes(n)), c = { ...tutti };
  if (restano.length) c[giorno] = restano; else delete c[giorno];
  return c;
};
export const programmaTest = (tutti, giorno, nomi) => ({ ...tutti, [giorno]: [...new Set([...(tutti[giorno] || []), ...nomi])] });
export const togliTest = (tutti, giorno, nomi = tutti[giorno] || []) => senza(tutti, giorno, nomi);
export const spostaTest = (tutti, da, a) => (da === a ? tutti : programmaTest(senza(tutti, da, tutti[da] || []), a, tutti[da] || []));

// Gli esercizi che quel giorno si farebbero due volte: nel test e nella seduta, ancora da fare
export function doppioni(nomi, sess, svolta) {
  const k = new Set(nomi.map(chiaveEsercizio));
  return (sess?.sessione || []).map((ex, ei) => ({ ex, ei })).filter(({ ex }) => ex.nome && !ex.testMax && !ex.condData && k.has(chiaveEsercizio(ex.nome)) && !(ex.serie || []).some(s => svolta(s, ex, sess)));
}
