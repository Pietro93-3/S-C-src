// ─── SCHEDULER BLOCCO WORK CAPACITY ───────────────────────────────────────────
// Blocco da 3 settimane in 3 modi:
//  · wc     — 3 sessioni WC/settimana (G1/G3/G5)
//  · wc_po  — 2 giorni PO (schema Zeus, G1/G4) + 3 WC (G2/G5/G6)
//  · wc_fr  — 2 giorni FR (circuito corpo libero, G1/G4) + 3 WC (G2/G5/G6)

import { FIGHTER_FR_SCHEMA, FIGHTER_PO_SESSIONI, FIGHTER_PO_SCHEMA } from "../data/fighter.js";
import { buildSessionePO, PO_ESECUZIONE } from "./scheduleSchema.js";
import { COND_WORKOUTS } from "../data/conditioning.js";

let _uid = 0;
const uid = () => `wcb_${Date.now()}_${_uid++}`;

// Offset dei giorni (dal G1) per tipo di sessione, per ciascun modo
const DAY_LAYOUT = {
  wc:    { wc: [0, 2, 4] },
  wc_po: { main: [0, 3], wc: [1, 4, 5] },
  wc_fr: { main: [0, 3], wc: [1, 4, 5] },
};

function condEx(w) {
  return {
    nome: w.nome, lift: null, tipo: "wc_block", fromHybrid: true, rec: "", serie: [],
    condData: {
      condId: w.id, categoria: w.categoria, schema: w.schema || [],
      versione: "classica", versioneLabel: "Classica",
      versioneTesto: (w.corpo || []).join(" "),
    },
  };
}

export function generaSessioniWorkCapacity(state) {
  const { mode = "wc", startDate, wcIds = [], frCluster = [], riferimenti = {} } = state;
  const layout = DAY_LAYOUT[mode] || DAY_LAYOUT.wc;
  const g1 = new Date(startDate + "T12:00:00");
  const sessions = {};
  const durata = 3;

  let wcSlot = 0; // indice globale per ruotare i workout WC scelti

  for (let wi = 0; wi < durata; wi++) {
    // ── Giorni WC ──
    (layout.wc || []).forEach(off => {
      const wid = wcIds.length ? wcIds[wcSlot % wcIds.length] : null;
      wcSlot++;
      const w = wid ? COND_WORKOUTS.find(x => x.id === wid) : null;
      const d = new Date(g1); d.setDate(d.getDate() + wi * 7 + off);
      const key = d.toISOString().slice(0, 10);
      sessions[key] = {
        fromHybrid: true, tipoHybrid: "wc_block",
        protoLabel: "Work Capacity",
        titolo: `Work Capacity — Sett. ${wi + 1} · ${w ? w.nome : "Sessione WC"}`,
        esecuzione: "Sessione di work capacity: completa il workout come indicato e segna il risultato. Puoi sostituirlo con un altro dalla libreria Conditioning.",
        settimana: wi + 1, sessLabel: "WC",
        sessione: w ? [condEx(w)] : [],
        groups: ["Work Capacity"], exs: w ? 1 : 0, sets: 0, kg: 0,
      };
    });

    // ── Giorni principali (PO o FR) ──
    if (mode === "wc_po") {
      const poW = FIGHTER_PO_SCHEMA[wi % FIGHTER_PO_SCHEMA.length];
      layout.main.forEach((off, i) => {
        const poSess = FIGHTER_PO_SESSIONI[i % FIGHTER_PO_SESSIONI.length];
        const d = new Date(g1); d.setDate(d.getDate() + wi * 7 + off);
        const key = d.toISOString().slice(0, 10);
        const sessione = buildSessionePO(poSess, poW, riferimenti, "wc_block");
        sessions[key] = {
          fromHybrid: true, tipoHybrid: "wc_block",
          protoLabel: "Work Capacity",
          titolo: `Work Capacity/PO — Sett. ${wi + 1} · ${poSess.label} · solo ${poW.solo.serie}×${poW.solo.reps} @${poW.solo.perc}%`,
          esecuzione: PO_ESECUZIONE,
          settimana: wi + 1, sessLabel: "PO",
          riferimenti, sessione,
          groups: ["Potenza"], exs: sessione.length, sets: 0, kg: 0,
        };
      });
    } else if (mode === "wc_fr") {
      const frW = FIGHTER_FR_SCHEMA[wi % FIGHTER_FR_SCHEMA.length];
      const frSL = `${frW.serie_min}–${frW.serie_max}`;
      layout.main.forEach(off => {
        const d = new Date(g1); d.setDate(d.getDate() + wi * 7 + off);
        const key = d.toISOString().slice(0, 10);
        const sessione = frCluster.map(nome => ({
          nome, lift: null, tipo: "wc_block", fromHybrid: true,
          rec: "2'-3' tra i round",
          commento: `${frW.reps} reps per round, a corpo libero · ${frSL} round totali`,
          serieRange: frSL,
          serie: Array.from({ length: frW.serie_max }, () => ({
            _id: uid(), kg: "", reps: String(frW.reps), tipo: "wc_block", eseguita: false,
          })),
        }));
        sessions[key] = {
          fromHybrid: true, tipoHybrid: "wc_block",
          protoLabel: "Work Capacity",
          titolo: `Work Capacity/FR — Sett. ${wi + 1} · Circuito FR ${frSL}×${frW.reps}`,
          esecuzione: `Circuito: esegui ${frW.reps} reps di ogni esercizio in sequenza = 1 round. Completa ${frSL} round, recupero 2'-3' tra i round. Esercizi a corpo libero.`,
          isCircuito: true,
          settimana: wi + 1, sessLabel: "FR",
          sessione,
          groups: ["Forza Resistente"], exs: sessione.length, sets: 0, kg: 0,
        };
      });
    }
  }

  return sessions;
}
