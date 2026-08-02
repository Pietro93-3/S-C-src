// ─── PROTOCOLLO ATTIVO ────────────────────────────────────────────────────────
// Riepilogo del protocollo in corso (nome + settimana + avanzamento) per la
// testata del drawer. Più protocolli possono essere attivi insieme: si mostra il
// principale per priorità — il Super Programma per primo, perché è l'ombrello che
// contiene gli altri blocchi.

import { getSP } from "./scheduleSuperProgram.js";

const settimanaDa = (startDate, tot) => {
  if (!startDate) return null;
  const diff = Math.floor((Date.now() - new Date(startDate + "T12:00:00")) / 86400000 / 7) + 1;
  return Math.min(Math.max(diff, 1), tot);
};

const t4Var = (v) => (v && v !== "standard")
  ? `/${v === "pro" ? "PRO" : v === "vr1" ? "VR-1" : "VR-2"}` : "";
const t3Var = (v) => v === "av_step1" ? "/VR-1" : v === "av_step2" ? "/VR-2"
  : v === "vi" ? "/IV" : v === "ulf" ? "/SIT" : v === "pro" ? "/PRO" : "";
const t2Var = (v) => (v && v !== "standard") ? `/${v.toUpperCase()}` : "";

// Ordine = priorità di visualizzazione
function candidati(ctx) {
  const {
    spState, kratosState, atlanteState, aresState,
    zuluState, operatorState, fighterState, gladiatorState,
    ipertrofiaState, bbState, wcBlockState, zeusState, frState,
  } = ctx;
  return [
    spState && { nome: getSP(spState.spId)?.nome || "Super Programma", s: spState, tot: spState.durataSettimane || 12 },
    kratosState  && { nome: "Kratos",  s: kratosState,  tot: kratosState.durataSettimane || 6 },
    atlanteState && { nome: "Atlante", s: atlanteState, tot: atlanteState.durataSettimane || 6 },
    aresState    && { nome: "Ares",    s: aresState,    tot: aresState.durataSettimane || 6 },
    zuluState    && { nome: `Titano 4${t4Var(zuluState.variante)}`, s: zuluState, tot: zuluState.durataSettimane || 6 },
    operatorState?.startDate && !operatorState.bilancioConsumato
      && { nome: `Titano 3${t3Var(operatorState.variante)}`, s: operatorState, tot: operatorState.durataSettimane || 6 },
    fighterState   && { nome: `Titano 2${t2Var(fighterState.variante)}`, s: fighterState, tot: fighterState.durataSettimane || 6 },
    gladiatorState && { nome: "Gladiator", s: gladiatorState, tot: gladiatorState.durataSettimane || 6 },
    ipertrofiaState && { nome: "Blocco Ipertrofia", s: ipertrofiaState, tot: ipertrofiaState.durataSettimane || 6 },
    zeusState    && { nome: "Zeus", s: zeusState, tot: zeusState.durataSettimane || 3 },
    bbState      && { nome: "Blocco Base", s: bbState, tot: 4 },
    wcBlockState && { nome: "Blocco Work Capacity", s: wcBlockState, tot: 3 },
    frState      && { nome: `Circuiti FR — Blocco ${frState.blocco}`, s: frState, tot: 4 },
  ].filter(Boolean);
}

// → { nome, sett, tot, pct, nonIniziato, altri } | null
export function activeProtocol(ctx) {
  const list = candidati(ctx);
  if (!list.length) return null;
  const p = list[0];
  const startDate = p.s?.startDate;
  const sett = settimanaDa(startDate, p.tot);
  const nonIniziato = startDate ? new Date(startDate + "T12:00:00") > new Date() : false;
  return {
    nome: p.nome,
    sett: sett || 1,
    tot: p.tot,
    startDate,
    nonIniziato,
    pct: nonIniziato ? 0 : Math.round(((sett - 1) / p.tot) * 100),
    altri: list.length - 1,
  };
}
