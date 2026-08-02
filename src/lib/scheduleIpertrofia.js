// ─── SCHEDULER BLOCCO IPERTROFIA (Mass) ───────────────────────────────────────
// 6 settimane · 3 giorni forza (G1/G3/G5) + LSS 30' (G2/G4) + accessori (G6).
// Progressione ciclica 3 sett: 4×8 @65% → 4×6 @75% → 4×3-2-1 @80%.

import { COND_WORKOUTS } from "../data/conditioning.js";

let _uid = 0;
const uid = () => `ipe_${Date.now()}_${_uid++}`;

const rnd = (v) => Math.round(v / 2.5) * 2.5;
const calcTarget = (ref, perc) => { const r = Number(ref); return r > 0 ? rnd(r * perc / 100) : null; };

// Cluster consigliati (dal documento)
export const MASS_CLUSTERS = [
  ["Squat", "Panca piana", "Stacco da terra"],
  ["Squat", "Panca piana", "Rematore con bilanciere"],
  ["Squat", "Panca piana", "Trazioni zavorrate"],
  ["Squat", "Stacco da terra", "Lento avanti (OHP)"],
  ["Squat", "Rematore con bilanciere", "Lento avanti (OHP)"],
  ["Stacco da terra", "Lento avanti (OHP)", "Trazioni zavorrate", "Pistol Squat"],
  ["Squat", "Panca piana", "Stacco da terra", "Trazioni alla sbarra"],
];

// Progressione principale — ciclo di 3 settimane
const MASS_PROG = [
  { kind: "flat", serie: 4, reps: 8, perc: 65 },
  { kind: "flat", serie: 4, reps: 6, perc: 75 },
  { kind: "ramp", perc: 80 }, // 4×3 @80% → 2×2 (+2,5-5kg) → 1×1 (+2,5-5kg), no cedimento
];
const MASS_ACC = [65, 70, 75]; // % accessori — ciclo 3 sett

export const MASS_ACCESSORI_CONSIGLIATI = [
  "Trazioni", "Dip", "Piegamenti", "Front squat", "Military press", "Affondi",
  "Squat bulgaro", "Stacco rumeno", "Alzate laterali", "Alzate frontali",
  "Alzate posteriori", "Curl manubri", "French press", "Addominali",
];

function condLSS(dur) {
  const w = COND_WORKOUTS.find(x => x.id === "cbi-1");
  return {
    nome: `${w.nome} — ${dur}`, lift: null, tipo: "ipertrofia", fromHybrid: true, rec: "", serie: [],
    condData: {
      condId: w.id, categoria: w.categoria, schema: w.schema || [],
      versione: "classica", versioneLabel: "Classica", versioneTesto: (w.corpo || []).join(" "),
    },
  };
}

function buildMainEx(nome, prog, ref) {
  const t = calcTarget(ref, prog.perc);
  if (prog.kind === "flat") {
    const kg = t != null ? String(t) : "";
    return {
      nome, lift: null, tipo: "ipertrofia", fromHybrid: true, rec: "2'-3'",
      commento: `${prog.serie}×${prog.reps} @${prog.perc}% · Recupero 2'-3'`,
      serie: Array.from({ length: prog.serie }, () => ({
        _id: uid(), kg, reps: String(prog.reps), tipo: "ipertrofia", eseguita: false,
        note: t != null ? `${t} kg · ${prog.perc}% di ${ref} kg` : `@${prog.perc}%`,
      })),
    };
  }
  // ramp 4×3-2-1: 4×3 @80% (base), 2×2 (+2,5), 1×1 (+5)
  const k0 = t, k1 = t != null ? rnd(t + 2.5) : null, k2 = t != null ? rnd(t + 5) : null;
  const mk = (n, reps, kg, extra) => Array.from({ length: n }, () => ({
    _id: uid(), kg: kg != null ? String(kg) : "", reps: String(reps), tipo: "ipertrofia", eseguita: false,
    note: kg != null ? `${kg} kg${extra}` : `@${prog.perc}%${extra}`,
  }));
  return {
    nome, lift: null, tipo: "ipertrofia", fromHybrid: true, rec: "2'-3'",
    commento: `4×3 @80%, poi +2,5-5 kg → 2×2, +2,5-5 kg → 1×1. Non arrivare a cedimento. Recupero 2'-3'.`,
    serie: [
      ...mk(4, 3, k0, ` · ${prog.perc}%`),
      ...mk(2, 2, k1, " · +2,5-5 kg"),
      ...mk(1, 1, k2, " · +2,5-5 kg"),
    ],
  };
}

export function generaSessioniIpertrofia(state) {
  const { startDate, cluster = [], accessori = [], riferimenti = {}, durataSettimane = 6 } = state;
  const g1 = new Date(startDate + "T12:00:00");
  const sessions = {};

  for (let wi = 0; wi < durataSettimane; wi++) {
    const cyc = wi % 3;
    const prog = MASS_PROG[cyc];
    const accPerc = MASS_ACC[cyc];
    const settLabel = prog.kind === "ramp" ? "4×3-2-1 @80%" : `${prog.serie}×${prog.reps} @${prog.perc}%`;

    for (let off = 0; off < 6; off++) {
      const d = new Date(g1); d.setDate(d.getDate() + wi * 7 + off);
      const key = d.toISOString().slice(0, 10);

      if (off === 0 || off === 2 || off === 4) {
        // Giorni forza
        const sessione = cluster.map(nome => buildMainEx(nome, prog, riferimenti[nome]));
        sessions[key] = {
          fromHybrid: true, tipoHybrid: "ipertrofia",
          protoLabel: "Ipertrofia",
          titolo: `Ipertrofia — Sett. ${wi + 1} · ${settLabel}`,
          esecuzione: "Blocco Mass: recupero 2'-3' tra le serie. La settimana 4×3-2-1 non va a cedimento.",
          settimana: wi + 1, sessLabel: "MASS",
          riferimenti, sessione,
          groups: ["Forza"], exs: sessione.length, sets: 0, kg: 0,
        };
      } else if (off === 1 || off === 3) {
        sessions[key] = {
          fromHybrid: true, tipoHybrid: "ipertrofia",
          protoLabel: "Ipertrofia",
          titolo: `Ipertrofia — Sett. ${wi + 1} · LSS 30'`,
          esecuzione: "CBI a ritmo conversazionale.",
          settimana: wi + 1, sessLabel: "LSS",
          sessione: [condLSS("30'")],
          groups: ["Condizionamento"], exs: 1, sets: 0, kg: 0,
        };
      } else if (off === 5 && accessori.length) {
        const sessione = accessori.map(nome => {
          const t = calcTarget(riferimenti[nome], accPerc);
          return {
            nome, lift: null, tipo: "ipertrofia", fromHybrid: true, rec: "2'-3'",
            isComplementare: true,
            commento: `Accessorio · 3–5×8-10 @${accPerc}% · Recupero 2'-3'`,
            serieRange: "3–5",
            serie: Array.from({ length: 5 }, () => ({
              _id: uid(), kg: t != null ? String(t) : "", reps: "8-10", tipo: "ipertrofia", eseguita: false,
              note: t != null ? `${t} kg · ${accPerc}% di ${riferimenti[nome]} kg` : `@${accPerc}%`,
            })),
          };
        });
        sessions[key] = {
          fromHybrid: true, tipoHybrid: "ipertrofia",
          protoLabel: "Ipertrofia",
          titolo: `Ipertrofia — Sett. ${wi + 1} · Lavoro accessorio`,
          esecuzione: "Accessori sui punti carenti: 3-5×8-10, recupero 2'-3'.",
          settimana: wi + 1, sessLabel: "ACC",
          riferimenti, sessione,
          groups: ["Forza"], exs: sessione.length, sets: 0, kg: 0,
        };
      }
    }
  }
  return sessions;
}
