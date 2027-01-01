// ─── UNA RIGA DI CIRCUITO, SCRITTA SEMPRE ALLO STESSO MODO ────────────────────
// Gli schemi sono nati in momenti diversi: "10' riscaldamento" e "Riscaldamento: 10 min",
// "400m" e "400 metri", round e giri. Si uniformano solo a schermo: il cronometro legge
// l'originale (timerDaCondizionamento.js), che non va toccato per questo.
import { testoEn } from "./nomiEsercizi.js";

const minIniziale = s => s[0].toUpperCase() + s.slice(1);

export function rigaCircuito(r) {
  if (typeof r !== "string" || !r) return r;
  let t = r.replace(/^Protocollo: /, "").replace(/\bround\.$/, "round").replace(/^(Per tempo|AMRAP)[.:]?$/, (_, p) => (p === "AMRAP" ? p : "A tempo"));
  t = t.replace(/^(\d+(?:-\d+)?)' (riscaldamento|defaticamento)$/, (_, n, c) => `${minIniziale(c)}: ${n} min`)
    .replace(/· (\d+)' (defaticamento)$/, (_, n, c) => `· ${minIniziale(c)}: ${n} min`);
  // Una fila di tempi ("1', 2', 3'") e "2'30"" restano coi segni: con le parole non si leggono più
  if (!/\d', \d|\d'\d/.test(t)) t = t.replace(/(\d)'(?!\d)/g, "$1 min").replace(/(\d)"/g, "$1 sec");
  t = t.replace(/(\d) ?(?:minuti|secondi)\b/g, (m, n) => `${n} ${/minuti/.test(m) ? "min" : "sec"}`)
    .replace(/(\d) ?s(?= riposo|\)|\/)/g, "$1 sec").replace(/(\d)sec\b/g, "$1 sec")
    .replace(/^(\d+ min) AMRAP$/, "AMRAP $1").replace(/^(\d+ min)\.$/, "$1")
    .replace(/(\d) metri\b/g, "$1 m").replace(/(\d)(m|km)\b/g, "$1 $2").replace(/^Timer (?=\d)/, "Timer: ")
    .replace(/Massimo Sforzo/g, "massimo sforzo").replace(/\bKB\b/g, "Kettlebell").replace(/Sprint\/Corsa/g, "Sprint")
    .replace(/\b(1|nuovo|fine) round\b/g, "$1 giro").replace(/\bround\b/g, "giri")
    .replace(/(\d)-(?=\d+ (?:min|sec|m|km|giri)\b)/g, "$1–").replace(/(\d)-(?=\d+%)/g, "$1–");
  return testoEn(t);
}
