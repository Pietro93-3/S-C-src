// ─── SCHEDULER SUPER PROGRAMMI (SP) ───────────────────────────────────────────
// Concatena in sequenza più blocchi già esistenti (Blocco Base, Ipertrofia,
// fase forza Kratos/Atlante/Ares, Zeus+WC) con date di partenza consecutive.

import { generaSessioniBloccoBase, BB_CLUSTER_PREDEFINITI } from "./scheduleKratos.js";
import { generaSessioniIpertrofia, MASS_CLUSTERS } from "./scheduleIpertrofia.js";
import { generaSessioniKratos, KRATOS_STRENGTH_EX } from "./scheduleKratos.js";
import { generaSessioniWorkCapacity } from "./scheduleWorkCapacity.js";
import { PO_EXERCISES } from "./scheduleSchema.js";
import { OPERATOR_CLUSTERS } from "../data/operator.js";
import { FIGHTER_CLUSTER_PREDEFINITI } from "../data/fighter.js";

// Fase forza per famiglia
const STRENGTH = {
  kratos:  { tipo: "kratos",  base: "t3", template: "t3_base",
             variants: [["base", "Standard"], ["av_step1", "VR-1"], ["av_step2", "VR-2"], ["vi", "IV"]] },
  atlante: { tipo: "atlante", base: "t2", template: "atl_1",
             variants: [["standard", "Standard"]] },
  ares:    { tipo: "ares",    base: "t4", template: "ares_t4",
             variants: [["standard", "Standard"], ["vr1", "VR-1"], ["vr2", "VR-2"]] },
};

// Cluster selezionabili per la fase forza, per famiglia.
// value: ciò che viene passato come strengthCluster a generaSessioniKratos.
export function spClusterOptions(sp) {
  const base = STRENGTH[sp.family].base;
  if (base === "t3") {
    return OPERATOR_CLUSTERS.filter(c => c.id !== "personalizzato")
      .map(c => ({ value: c.id, label: c.nome, ex: (c.g1 || []).map(e => e.nome) }));
  }
  if (base === "t2") {
    return FIGHTER_CLUSTER_PREDEFINITI.map(c => ({
      value: c.esercizi, label: c.esercizi.join(" / "), ex: c.esercizi,
    }));
  }
  // t4 — split A (superiore) / B (inferiore)
  return [
    { value: { A: ["Panca piana", "Squat"], B: ["Stacco da terra", "Trazioni zavorrate"] },
      label: "Standard — A: Bench press/Squat · B: Deadlift/Pull-up",
      ex: ["Panca piana", "Squat", "Stacco da terra", "Trazioni zavorrate"] },
    { value: { A: ["Panca piana", "Trazioni zavorrate", "DB/KB press"], B: ["Squat", "Rack pull", "Circuito addome"], b2Swap: { "Rack pull": "Stacco da terra" } },
      label: "Sup./Inf. — A: Bench press/Pull-up/DB press · B: Squat/Rack pull/Core",
      ex: ["Panca piana", "Trazioni zavorrate", "DB/KB press", "Squat", "Rack pull", "Stacco da terra"] },
    { value: { A: ["Military press", "Front squat"], B: ["Stacco da terra", "Rematore bilanciere"] },
      label: "Alternativo — A: Military/Front squat · B: Deadlift/Row",
      ex: ["Military press", "Front squat", "Stacco da terra", "Rematore bilanciere"] },
  ];
}

export const spBBClusters = () => BB_CLUSTER_PREDEFINITI;
export const spMassClusters = () => MASS_CLUSTERS;

// WC/CAI consigliati per la fase Zeus+WC (dagli esempi del documento), per SP
const WC_ROT = {
  kratos:  ["cai-4", "cai-22", "wc-1", "cai-26", "cai-18", "cai-5", "wc-2", "wc-3", "wc-4"],
  atlante: ["cai-4", "cai-7", "wc-1", "cai-22", "cai-5", "wc-2", "wc-3", "wc-4", "wc-5"],
  ares:    ["cai-4", "cai-26", "wc-1", "cai-7", "cai-22", "cai-12", "wc-2", "wc-3", "wc-4"],
};

// Definizione dei 9 SP: fasi in sequenza { type, weeks }
export const SP_PROGRAMS = [
  { id: "sp1_kratos", nome: "SP1 Kratos", family: "kratos", weeks: 19,
    desc: "Blocco Base 4 sett → Kratos/Titano 3 12 sett → Zeus+WC 3 sett.",
    phases: [{ type: "base", weeks: 4 }, { type: "strength", weeks: 12 }, { type: "wc_po", weeks: 3 }] },
  { id: "sp2_kratos", nome: "SP2 Kratos", family: "kratos", weeks: 25,
    desc: "Blocco Base 4 → Ipertrofia 6 → Kratos/Titano 3 12 → Zeus+WC 3.",
    phases: [{ type: "base", weeks: 4 }, { type: "ipertrofia", weeks: 6 }, { type: "strength", weeks: 12 }, { type: "wc_po", weeks: 3 }] },
  { id: "sp3_kratos", nome: "SP3 Kratos", family: "kratos", weeks: 15,
    desc: "Kratos/Titano 3 12 sett → Zeus+WC 3 sett.",
    phases: [{ type: "strength", weeks: 12 }, { type: "wc_po", weeks: 3 }] },
  { id: "sp1_atlante", nome: "SP1 Atlante", family: "atlante", weeks: 19,
    desc: "Blocco Base 4 → Atlante/Titano 2 12 → Zeus+WC 3.",
    phases: [{ type: "base", weeks: 4 }, { type: "strength", weeks: 12 }, { type: "wc_po", weeks: 3 }] },
  { id: "sp2_atlante", nome: "SP2 Atlante", family: "atlante", weeks: 36,
    desc: "Ipertrofia 12 sett → Atlante/Titano 2 24 sett.",
    phases: [{ type: "ipertrofia", weeks: 12 }, { type: "strength", weeks: 24 }] },
  { id: "sp3_atlante", nome: "SP3 Atlante", family: "atlante", weeks: 15,
    desc: "Atlante/Titano 2 12 sett → Zeus+WC 3 sett.",
    phases: [{ type: "strength", weeks: 12 }, { type: "wc_po", weeks: 3 }] },
  { id: "sp1_ares", nome: "SP1 Ares", family: "ares", weeks: 19,
    desc: "Blocco Base 4 → Ares/Titano 4 12 → Zeus+WC 3.",
    phases: [{ type: "base", weeks: 4 }, { type: "strength", weeks: 12 }, { type: "wc_po", weeks: 3 }] },
  { id: "sp2_ares", nome: "SP2 Ares", family: "ares", weeks: 24,
    desc: "Ipertrofia 9 sett → Ares/Titano 4 12 sett → Zeus+WC 3 sett.",
    phases: [{ type: "ipertrofia", weeks: 9 }, { type: "strength", weeks: 12 }, { type: "wc_po", weeks: 3 }] },
  { id: "sp3_ares", nome: "SP3 Ares", family: "ares", weeks: 12,
    desc: "Ares/Titano 4 9 sett → Zeus+WC 3 sett.",
    phases: [{ type: "strength", weeks: 9 }, { type: "wc_po", weeks: 3 }] },
];

export const getSP = (id) => SP_PROGRAMS.find(s => s.id === id);

// Esercizi di cui chiedere il 1RM: cluster forza scelto + Ipertrofia + PO (Zeus)
export function spExercises(sp, opts = {}) {
  const base = STRENGTH[sp.family].base;
  const all = [];
  const add = (n) => { if (n && !all.includes(n)) all.push(n); };
  // Cluster forza scelto (o default della famiglia)
  const clOpt = opts.clusterEx || KRATOS_STRENGTH_EX[base] || [];
  clOpt.forEach(add);
  // Fase ipertrofia (se presente): cluster + accessori scelti
  if (sp.phases.some(p => p.type === "ipertrofia")) {
    (opts.massCluster || MASS_CLUSTERS[0]).forEach(add);
    (opts.massAccessori || []).forEach(add);
  }
  // Fase Zeus+WC (se presente)
  if (sp.phases.some(p => p.type === "wc_po")) PO_EXERCISES.forEach(add);
  return all;
}

export function spVariants(sp) {
  return STRENGTH[sp.family].variants;
}

export function generaSessioniSuperProgram(state) {
  const {
    spId, startDate, riferimenti = {}, pesoCorporeo = 0, strengthVariant,
    strengthCluster, bbCluster, bbCbiId, massCluster, massAccessori, condOverrides = {},
  } = state;
  const sp = getSP(spId);
  if (!sp) return {};
  const st = STRENGTH[sp.family];
  const g1 = new Date(startDate + "T12:00:00");
  let sessions = {};
  let weekOffset = 0;

  sp.phases.forEach(phase => {
    const d = new Date(g1);
    d.setDate(d.getDate() + weekOffset * 7);
    const phaseStart = d.toISOString().slice(0, 10);
    let s = {};

    if (phase.type === "base") {
      s = generaSessioniBloccoBase({
        startDate: phaseStart,
        cluster: bbCluster || BB_CLUSTER_PREDEFINITI[1],
        cbiId: bbCbiId || "cbi-1",
        riferimenti: {},
      });
    } else if (phase.type === "ipertrofia") {
      s = generaSessioniIpertrofia({
        startDate: phaseStart,
        cluster: massCluster || MASS_CLUSTERS[0],
        accessori: massAccessori || ["Trazioni", "Dip"],
        riferimenti, durataSettimane: phase.weeks,
      });
    } else if (phase.type === "strength") {
      s = generaSessioniKratos({
        tipo: st.tipo, templateId: st.template, startDate: phaseStart,
        durataSettimane: phase.weeks, riferimenti, pesoCorporeo, strengthVariant,
        strengthCluster, condOverrides,
      });
    } else if (phase.type === "wc_po") {
      s = generaSessioniWorkCapacity({
        mode: "wc_po", startDate: phaseStart, wcIds: WC_ROT[sp.family], riferimenti,
      });
    }

    sessions = { ...sessions, ...s };
    weekOffset += phase.weeks;
  });

  return sessions;
}

// tipoHybrid generati da un SP (per la rimozione)
export const SP_TIPI = ["blocco_base", "ipertrofia", "operator", "operator_peak", "zulu", "schema_fighter", "kratos_cond", "wc_block"];
