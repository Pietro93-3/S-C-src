// ─── SCHEDULER KRATOS — Forza e condizionamento ──────────────────────────────
// Combina un blocco Titano (2/3/4) con sessioni di condizionamento sui giorni
// liberi (o come seconda sessione pomeridiana), secondo i template di esempio.

import { generaSessioniSchema } from "./scheduleSchema.js";
import { generaSessioniOperator } from "./scheduleOperator.js";
import { generaSessioniZulu } from "./scheduleZulu.js";
import { OPERATOR_CLUSTERS } from "../data/operator.js";
import { COND_WORKOUTS } from "../data/conditioning.js";
import { SE_BLOCCHI } from "../data/se.js";

let _uid = 0;
const uid = () => `kr_${Date.now()}_${_uid++}`;

const CAI_IDS = COND_WORKOUTS.filter(w => w.categoria === "cai").map(w => w.id);

// Template settimanali: offsets rispetto al Giorno 1.
// strength: giorni Titano · cond: { off, id | rotate, dur, sameDay }
export const KRATOS_TEMPLATES = [
  {
    id: "t3_base", base: "t3", nome: "Kratos / Titano 3",
    desc: "3 giorni Titano 3 · CBI 60' nei giorni intermedi · CAI il 6° giorno.",
    layout: "G1 Titano 3 · G2 CBI 60' · G3 Titano 3 · G4 CBI 60' · G5 Titano 3 · G6 CAI · G7 riposo",
    strengthOffsets: [0, 2, 4],
    cond: [
      { off: 1, id: "cbi-1", dur: "60'" },
      { off: 3, id: "cbi-1", dur: "60'" },
      { off: 5, rotate: CAI_IDS },
    ],
  },
  {
    id: "t3_dist", base: "t3", nome: "Kratos / Titano 3 — CBI distribuito",
    desc: "Pesi al mattino con brevi corse LSS 30' al pomeriggio; AFT e VIR nei giorni intermedi.",
    layout: "G1 Titano 3 + LSS 30' · G2 AFT 30-45' · G3 Titano 3 + LSS 30' · G4 VIR 30-45' · G5 Titano 3 · G6 Norwegian 4×4 o Peggy · G7 riposo",
    strengthOffsets: [0, 2, 4],
    cond: [
      { off: 0, id: "cbi-1", dur: "30'", sameDay: true },
      { off: 1, id: "cbi-4", dur: "30-45'" },
      { off: 2, id: "cbi-1", dur: "30'", sameDay: true },
      { off: 3, id: "cbi-3", dur: "30-45'" },
      { off: 5, rotate: ["cai-6", "cai-4"] },
    ],
  },
  {
    id: "t4_si", base: "t4", nome: "Kratos / Titano 4 — Sup./Inf.",
    desc: "4 giorni Titano 4 divisi superiore/inferiore, con AFT e LSS 45' al pomeriggio.",
    layout: "G1 T4 Sup. + AFT 45' · G2 T4 Inf. + LSS 45' · G3 riposo · G4 T4 Sup. + AFT 45' · G5 T4 Inf. + LSS 45' · G6 Norwegian 4×4 o Peggy · G7 riposo",
    strengthOffsets: [0, 1, 3, 4],
    cond: [
      { off: 0, id: "cbi-4", dur: "45'", sameDay: true },
      { off: 1, id: "cbi-1", dur: "45'", sameDay: true },
      { off: 3, id: "cbi-4", dur: "45'", sameDay: true },
      { off: 4, id: "cbi-1", dur: "45'", sameDay: true },
      { off: 5, rotate: ["cai-6", "cai-4"] },
    ],
  },
  {
    id: "t2_base", base: "t2", nome: "Kratos / Titano 2",
    desc: "2 giorni Titano 2 · VIR, AFT, CAI e LSS distribuiti nella settimana.",
    layout: "G1 Titano 2 · G2 VIR 60' · G3 AFT 60-90' · G4 Titano 2 · G5 CAI · G6 LSS 30' · G7 riposo",
    strengthOffsets: [0, 3],
    cond: [
      { off: 1, id: "cbi-3", dur: "60'" },
      { off: 2, id: "cbi-4", dur: "60-90'" },
      { off: 4, rotate: CAI_IDS },
      { off: 5, id: "cbi-1", dur: "30'" },
    ],
  },
];

// ── ATLANTE — Resistenza (Titano 2 Standard + CBI 180-240'+ /sett + CAI) ─────
const ATLANTE_CAI = ["cai-3", "cai-2", "cai-1", "cai-6", "cai-4", "cai-5"]; // Hill, 4×8, Repeats, Norwegian, Peggy, Sildi

export const ATLANTE_TEMPLATES = [
  {
    id: "atl_1", base: "t2", nome: "Atlante — 1 CAI/settimana",
    desc: "CBI 60-120' × 3 giorni (180-240'+ a settimana) · 1 CAI il 6° giorno (ruota tra i suggeriti).",
    layout: "G1 Titano 2 · G2 CBI 60-120' · G3 CBI 60-120' · G4 Titano 2 · G5 CBI 60-120' · G6 CAI · G7 riposo",
    strengthOffsets: [0, 3],
    cond: [
      { off: 1, id: "cbi-1", dur: "60-120'" },
      { off: 2, id: "cbi-1", dur: "60-120'" },
      { off: 4, id: "cbi-1", dur: "60-120'" },
      { off: 5, rotate: ATLANTE_CAI },
    ],
  },
  {
    id: "atl_2", base: "t2", nome: "Atlante — 2 CAI/settimana",
    desc: "LSS 90' × 2 giorni · 2 CAI a settimana (5k a tempo + Hill Sprints).",
    layout: "G1 Titano 2 · G2 LSS 90' · G3 CAI 5k Tempo · G4 Titano 2 · G5 LSS 90' · G6 CAI Hill Sprints · G7 riposo",
    strengthOffsets: [0, 3],
    cond: [
      { off: 1, id: "cbi-1", dur: "90'" },
      { off: 2, id: "cai-8" },
      { off: 4, id: "cbi-1", dur: "90'" },
      { off: 5, id: "cai-3" },
    ],
  },
];

// ── ARES — Forza (Titano 3 o 4 Standard + CBI 90-150'/sett + 1 CAI) ──────────
// CAI consigliati: Hill Sprints, 4×8, 600M Resets, 400M Repeats (100M Sprints e
// Mile Repeats verranno aggiunti alla libreria in seguito).
const ARES_CAI = ["cai-3", "cai-2", "cai-9", "cai-1"];
// CBI consigliati: LSS, Afterburner, VIR — ruotano con ordine diverso per slot
const CBI_ROT_1 = ["cbi-1", "cbi-4", "cbi-3"];
const CBI_ROT_2 = ["cbi-4", "cbi-3", "cbi-1"];
const CBI_ROT_3 = ["cbi-3", "cbi-1", "cbi-4"];

export const ARES_TEMPLATES = [
  {
    id: "ares_t4", base: "t4", nome: "Ares / Titano 4",
    desc: "4 giorni Titano 4 Standard con CBI 30-60' come seconda sessione (90-150' a settimana) · 1 CAI il 6° giorno.",
    layout: "G1 T4 + CBI 30-60' · G2 T4 + CBI 30-60' · G3 CBI 30-60' · G4 T4 + CBI 30-60' · G5 T4 + CBI 30-60' · G6 CAI · G7 riposo",
    strengthOffsets: [0, 1, 3, 4],
    t4Split: { A: ["Panca piana", "Squat"], B: ["Stacco da terra", "Trazioni zavorrate"] },
    strengthEx: ["Panca piana", "Squat", "Stacco da terra", "Trazioni zavorrate"],
    cond: [
      { off: 0, rotate: CBI_ROT_1, dur: "30-60'", sameDay: true },
      { off: 1, rotate: CBI_ROT_2, dur: "30-60'", sameDay: true },
      { off: 2, rotate: CBI_ROT_3, dur: "30-60'" },
      { off: 3, rotate: CBI_ROT_1, dur: "30-60'", sameDay: true },
      { off: 4, rotate: CBI_ROT_2, dur: "30-60'", sameDay: true },
      { off: 5, rotate: ARES_CAI },
    ],
  },
  {
    id: "ares_t3", base: "t3", nome: "Ares / Titano 3",
    desc: "3 giorni Titano 3 · AFT e VIR 60-90' nei giorni intermedi · 1 CAI il 6° giorno.",
    layout: "G1 Titano 3 · G2 AFT 60-90' · G3 Titano 3 · G4 VIR 60-90' · G5 Titano 3 · G6 CAI · G7 riposo",
    strengthOffsets: [0, 2, 4],
    cond: [
      { off: 1, id: "cbi-4", dur: "60-90'" },
      { off: 3, id: "cbi-3", dur: "60-90'" },
      { off: 5, rotate: ARES_CAI },
    ],
  },
];

const ALL_TEMPLATES = [...KRATOS_TEMPLATES, ...ATLANTE_TEMPLATES, ...ARES_TEMPLATES];

// Esercizi del blocco forza per template (per il passo pesi del wizard)
export const KRATOS_STRENGTH_EX = {
  t2: ["Panca piana", "Squat", "Stacco da terra"],
  t3: ["Panca piana", "Squat", "Trazioni zavorrate", "Stacco da terra"],
  t4: ["Panca piana", "Trazioni zavorrate", "DB/KB press", "Squat", "Rack pull", "Stacco da terra"],
};

const T3_LIFT_MAP = { "Panca piana": "bench", "Squat": "squat", "Trazioni zavorrate": "pullupZav", "Stacco da terra": "dead" };

function buildCondEx(w, dur, sameDay) {
  return {
    nome: w.nome + (dur ? ` — ${dur}` : ""), lift: null, tipo: "kratos_cond", fromHybrid: true, rec: "", serie: [],
    ...(sameDay ? { commento: "Seconda sessione (pomeriggio)" } : {}),
    condData: {
      condId: w.id, categoria: w.categoria, schema: w.schema || [],
      versione: "classica", versioneLabel: "Classica",
      versioneTesto: (w.corpo || []).join(" "),
    },
  };
}

// ── BLOCCO BASE — 4 settimane FR + LSS ───────────────────────────────────────
// Circuito FR (3-5 esercizi total body, pesi leggeri, molte reps) G1/G3/G5,
// LSS 30-120' G2/G4/G6, riposo G7. Stesso cluster per tutto il blocco.

export const BB_CLUSTER_PREDEFINITI = [
  ["Double KB Jerk", "Double KB Squat", "Double KB Press"],
  ["Dips", "Squat", "Body row"],
  ["Spinte sopra la testa manubri", "Affondi", "Rematore manubri"],
  ["Piegamenti", "Squat", "Body row"],
  ["Dips", "Trazioni supine", "Air squat"],
  ["Push press con manubri", "Rematore bilanciere", "Affondi"],
];

const BB_REPS = [15, 20, 25, 30]; // settimane 1-4

const BB_ESECUZIONE = "Circuito: esegui le reps di ogni esercizio in sequenza = 1 round, 3-5 round totali. Pausa 0-90'' tra serie ed esercizi, 2'-5' tra i circuiti. Se fallisci a metà serie, riposa qualche istante e chiudi con 2-3 reps. Finisher a fine sessione. Se esegui più blocchi FR, lavora per ridurre i riposi a zero, poi aumenta leggermente il peso o usa varianti più impegnative.";

export function generaSessioniBloccoBase(state) {
  // cbiIds: scelta per giorno { 1: idG2, 3: idG4, 5: idG6 }; cbiId resta il fallback unico
  const { startDate, cluster = [], riferimenti = {}, cbiId = "cbi-1", cbiIds = {} } = state;
  const g1 = new Date(startDate + "T12:00:00");
  const sessions = {};
  const abTriad = COND_WORKOUTS.find(w => w.id === "pwr-5");

  for (let wi = 0; wi < 4; wi++) {
    const reps = BB_REPS[wi];
    for (let off = 0; off < 6; off++) {
      const d = new Date(g1);
      d.setDate(d.getDate() + wi * 7 + off);
      const key = d.toISOString().slice(0, 10);
      const isFR = off % 2 === 0; // G1/G3/G5

      if (isFR) {
        const sessione = cluster.map(nome => ({
          nome, lift: null, tipo: "blocco_base", fromHybrid: true,
          rec: "0-90'' · 2'-5' tra i circuiti",
          commento: `${reps} reps per round · 3–5 round · pesi leggeri`,
          serieRange: "3–5",
          serie: Array.from({ length: 5 }, () => ({
            _id: uid(), kg: riferimenti[nome] != null ? String(riferimenti[nome]) : "", reps: String(reps),
            tipo: "blocco_base", eseguita: false,
          })),
        }));
        if (abTriad) {
          sessione.push({
            nome: "Finisher — AB TRIAD", lift: null, tipo: "blocco_base", fromHybrid: true, rec: "", serie: [],
            condData: {
              condId: abTriad.id, categoria: abTriad.categoria, schema: abTriad.schema || [],
              versione: "classica", versioneLabel: "Classica",
              versioneTesto: (abTriad.corpo || []).join(" "),
            },
          });
        }
        sessions[key] = {
          fromHybrid: true, tipoHybrid: "blocco_base",
          protoLabel: "Blocco Base",
          titolo: `Blocco Base — Sett. ${wi + 1} · Circuito FR 3–5×${reps}`,
          esecuzione: BB_ESECUZIONE,
          isCircuito: true,
          settimana: wi + 1, sessLabel: "FR",
          sessione, groups: ["Forza Resistente"], exs: sessione.length, sets: 0, kg: 0,
        };
      } else {
        const lss = COND_WORKOUTS.find(w => w.id === (cbiIds[off] || cbiId)) || COND_WORKOUTS.find(w => w.id === "cbi-1");
        sessions[key] = {
          fromHybrid: true, tipoHybrid: "blocco_base",
          protoLabel: "Blocco Base",
          titolo: `Blocco Base — Sett. ${wi + 1} · ${lss.nome} 30-120'`,
          esecuzione: "CBI a ritmo conversazionale. Regola i minuti sul blocco che seguirà: Kratos 180-240'/sett · Atlante 240-360'/sett · Ares 90-180'/sett.",
          settimana: wi + 1, sessLabel: "LSS",
          sessione: [buildCondEx(lss, "30-120'", false)],
          groups: ["Condizionamento"], exs: 1, sets: 0, kg: 0,
        };
      }
    }
  }
  return sessions;
}

// ── CIRCUITI FR — blocco 4 settimane (protocollo a 7 blocchi) ────────────────
// 3 sessioni/sett (G1/G3/G5): circuito col cluster scelto + finisher Ab Triad.
// Il blocco (1-7) decide round e progressione reps; stesso cluster tutto il blocco.
const FR_ESECUZIONE = "Circuito: esegui le reps di ogni esercizio in sequenza = 1 round. Pausa 0-90'' tra gli esercizi, 2'-5' tra i circuiti — l'obiettivo nel tempo è ridurre i riposi a zero. 15-30% del 1RM per gli esercizi con sovraccarico. Se fallisci a metà serie, rest-pause da 2-3 reps fino a completare. Finisher Ab Triad a fine sessione.";

export function generaSessioniFr(state) {
  const { startDate, cluster = [], blocco = 1 } = state;
  const blk = SE_BLOCCHI.find(b => b.num === blocco) || SE_BLOCCHI[0];
  const g1 = new Date(startDate + "T12:00:00");
  const sessions = {};
  const abTriad = COND_WORKOUTS.find(w => w.id === "pwr-5");

  for (let wi = 0; wi < 4; wi++) {
    const reps = blk.reps[wi];
    for (const off of [0, 2, 4]) {
      const d = new Date(g1);
      d.setDate(d.getDate() + wi * 7 + off);
      const key = d.toISOString().slice(0, 10);
      const sessione = cluster.map(nome => ({
        nome, lift: null, tipo: "fr", fromHybrid: true,
        rec: "0-90'' · 2'-5' tra i circuiti",
        commento: `${reps} reps per round · ${blk.circuiti} round · 15-30% 1RM`,
        serieRange: String(blk.circuiti),
        serie: Array.from({ length: blk.circuiti }, () => ({
          _id: uid(), kg: "", reps: String(reps), tipo: "fr", eseguita: false,
        })),
      }));
      if (abTriad) {
        sessione.push({
          nome: "Finisher — AB TRIAD", lift: null, tipo: "fr", fromHybrid: true, rec: "", serie: [],
          condData: {
            condId: abTriad.id, categoria: abTriad.categoria, schema: abTriad.schema || [],
            versione: "classica", versioneLabel: "Classica",
            versioneTesto: (abTriad.corpo || []).join(" "),
          },
        });
      }
      sessions[key] = {
        fromHybrid: true, tipoHybrid: "fr",
        protoLabel: "Circuiti FR",
        titolo: `FR — Blocco ${blk.num} · Sett. ${wi + 1} · ${blk.circuiti}×${reps}`,
        esecuzione: FR_ESECUZIONE,
        isCircuito: true,
        settimana: wi + 1, sessLabel: "FR",
        sessione, groups: ["Forza Resistente"], exs: sessione.length, sets: 0, kg: 0,
      };
    }
  }
  return sessions;
}

export function generaSessioniKratos(state) {
  const { templateId, startDate, durataSettimane = 6, riferimenti = {}, pesoCorporeo = 0,
          strengthVariant, strengthCluster, condOverrides = {} } = state;
  const tpl = ALL_TEMPLATES.find(t => t.id === templateId) || KRATOS_TEMPLATES[0];
  const protoLabel = state.tipo === "atlante" ? "Atlante" : state.tipo === "ares" ? "Ares" : "Kratos";
  const g1 = new Date(startDate + "T12:00:00");
  const startDow = (g1.getDay() + 6) % 7;
  const strengthDows = tpl.strengthOffsets.map(o => (startDow + o) % 7);
  const cluster = tpl.strengthEx || KRATOS_STRENGTH_EX[tpl.base];

  // ── Blocco forza: N blocchi da 6 settimane (l'ultimo può essere più corto) ──
  const settPerBlocco = 6;
  const blocchi = Math.ceil(durataSettimane / settPerBlocco);
  let sessions = {};

  for (let b = 0; b < blocchi; b++) {
    const wStart = b * settPerBlocco;
    const wCount = Math.min(settPerBlocco, durataSettimane - wStart);
    if (wCount <= 0) break;
    const bStart = new Date(g1);
    bStart.setDate(bStart.getDate() + wStart * 7);
    const bStartStr = bStart.toISOString().slice(0, 10);

    let blockSessions = {};
    if (tpl.base === "t2") {
      blockSessions = generaSessioniSchema({
        tipo: "fighter", variante: "standard",
        cluster: Array.isArray(strengthCluster) && strengthCluster.length
          ? strengthCluster : ["Panca piana", "Squat", "Stacco da terra"],
        riferimenti, giorni: strengthDows, startDate: bStartStr, durataSettimane: wCount,
      });
    } else if (tpl.base === "t3") {
      const trainingMax = {};
      Object.entries(T3_LIFT_MAP).forEach(([nome, lift]) => {
        const v = Number(riferimenti[nome]);
        if (v > 0) trainingMax[lift] = v;
      });
      // strengthCluster per t3 = id di OPERATOR_CLUSTERS
      const t3Cluster = (typeof strengthCluster === "string"
        && OPERATOR_CLUSTERS.find(c => c.id === strengthCluster)) || OPERATOR_CLUSTERS[0];
      blockSessions = generaSessioniOperator({
        variante: ["base", "av_step1", "av_step2", "vi"].includes(strengthVariant) ? strengthVariant : "base",
        numSerie: 5,
        cluster: t3Cluster,
        trainingMax, pesoCorporeo, giorni: strengthDows,
        startDate: bStartStr, durataSettimane: wCount,
      });
    } else {
      // t4: split A/B del template (default: sup/inf di Kratos), sovrascrivibile
      const split = (strengthCluster && strengthCluster.A && strengthCluster.B ? strengthCluster : null)
        || tpl.t4Split || {
        A: ["Panca piana", "Trazioni zavorrate", "DB/KB press"],
        B: ["Squat", "Rack pull", "Circuito addome"],
        b2Swap: { "Rack pull": "Stacco da terra" },
      };
      blockSessions = generaSessioniZulu({
        variante: ["standard", "vr1", "vr2"].includes(strengthVariant) ? strengthVariant : "standard",
        sessioneA: split.A, sessioneB: split.B,
        complA: [], complB: [],
        riferimenti, giorni: strengthDows,
        startDate: bStartStr, durataSettimane: wCount,
      });
      // Eventuale sostituzione nel 2° giorno B (es. Stacco al posto del Rack pull)
      if (split.b2Swap) {
        Object.values(blockSessions).forEach(s => {
          if (s.sessLabel === "B²") {
            (s.sessione || []).forEach(ex => {
              if (split.b2Swap[ex.nome]) ex.nome = split.b2Swap[ex.nome];
            });
          }
        });
      }
    }
    sessions = { ...sessions, ...blockSessions };
  }

  // ── Condizionamento ──
  for (let wi = 0; wi < durataSettimane; wi++) {
    tpl.cond.forEach(c => {
      // L'utente può sostituire il workout consigliato di uno slot: l'override
      // (se presente) vince sia sull'id fisso sia sulla rotazione settimanale.
      const ov = condOverrides[String(c.off)];
      const wid = ov || (c.rotate ? c.rotate[wi % c.rotate.length] : c.id);
      const w = COND_WORKOUTS.find(x => x.id === wid);
      if (!w) return;
      const d = new Date(g1);
      d.setDate(d.getDate() + wi * 7 + c.off);
      const key = d.toISOString().slice(0, 10);
      const ex = buildCondEx(w, c.dur, c.sameDay);

      if (sessions[key]) {
        // Seconda sessione nello stesso giorno del Titano
        sessions[key].sessione.push(ex);
        sessions[key].exs = (sessions[key].exs || 0) + 1;
      } else {
        sessions[key] = {
          fromHybrid: true, tipoHybrid: "kratos_cond",
          protoLabel,
          titolo: `${protoLabel} — Sett. ${wi + 1} · ${w.nome}${c.dur ? ` ${c.dur}` : ""}`,
          esecuzione: w.categoria === "cai"
            ? "Condizionamento ad alta intensità. Puoi sostituirlo con un altro CAI dalla libreria Conditioning."
            : "Condizionamento a bassa intensità: ritmo conversazionale.",
          settimana: wi + 1, sessLabel: "COND",
          sessione: [ex],
          groups: ["Condizionamento"], exs: 1, sets: 0, kg: 0,
        };
      }
    });
  }

  return sessions;
}
