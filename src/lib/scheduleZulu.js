// ─── SCHEDULER TITANO 4 (ex Zulu) ─────────────────────────────────────────────
// Genera le sessioni del protocollo Titano 4 (5 settimane + test, o 3 settimane)
// come voci del diario, sullo stesso pattern di scheduleOperator/scheduleSchema.

import {
  T4_SCHEMA_STD, T4_SCHEMA_VR1, T4_SCHEMA_VR2,
  T4_COMPL_SCHEMA, T4_SERIE_ASC, T4_SERIE_DESC,
  T4_PRO_GIORNI, T4_PRO_SEC_SCHEMA,
} from "../data/zulu.js";

// Carico target: % del riferimento, arrotondato ai 2,5 kg
const calcTarget = (ref, perc) => {
  const r = Number(ref);
  if (!r || r <= 0) return null;
  return Math.round((r * perc / 100) / 2.5) * 2.5;
};

let _uid = 0;
const uid = () => `zu_${Date.now()}_${_uid++}`;

export const ZULU_SESS_LABEL = ["A¹", "B¹", "A²", "B²"];

const pickSchema = (variante) =>
  variante === "vr1" ? T4_SCHEMA_VR1 :
  variante === "vr2" ? T4_SCHEMA_VR2 : T4_SCHEMA_STD;

const varLabelOf = (variante) =>
  variante === "vr1" ? "Titano 4/VR-1" :
  variante === "vr2" ? "Titano 4/VR-2" :
  variante === "pro" ? "Titano 4/PRO" : "Titano 4";

export function generaSessioniZulu(state) {
  const {
    startDate, sessioneA = [], sessioneB = [],
    complA = [], complB = [], riferimenti = {}, giorni,
    manipSerie, pullEx = "Trazioni zavorrate",
  } = state;
  // Retrocompatibilità: i vecchi stati usavano "versione" (standard/ia) → standard
  const variante = state.variante || "standard";
  const schema = pickSchema(variante);
  const varLabel = varLabelOf(variante);

  const sorted = [...giorni].sort((a, b) => a - b);
  const offsets = sorted.map(g => { let d = g - sorted[0]; if (d < 0) d += 7; return d; });

  const start = new Date(startDate + "T12:00:00");
  const sessions = {};
  const durataEff = state.durataSettimane || 6;
  const proGiorni = variante === "pro" ? T4_PRO_GIORNI(pullEx) : null;

  // Aggiunge i complementari del giorno (Compl A nei giorni A, Compl B nei giorni B)
  const pushCompl = (sessione, isA, wi) => {
    const lista = isA ? complA : complB;
    if (!lista.length) return;
    const cw = T4_COMPL_SCHEMA[wi % T4_COMPL_SCHEMA.length];
    lista.forEach(nome => {
      const target = calcTarget(riferimenti[nome], cw.perc);
      sessione.push({
        nome, lift: null, tipo: "zulu", fromHybrid: true, rec: "2'-3'",
        isComplementare: true,
        commento: `Complementare ${isA ? "A" : "B"} · ${cw.serie_min}–${cw.serie_max}×${cw.reps} @${cw.perc}% · Recupero 2'-3'`,
        serieRange: `${cw.serie_min}–${cw.serie_max}`,
        serie: Array.from({ length: cw.serie_max }, () => ({
          _id: uid(), kg: target != null ? String(target) : "",
          reps: String(cw.reps),
          tipo: "zulu", eseguita: false,
          note: target != null ? `${target} kg · ${cw.perc}% di ${riferimenti[nome]} kg` : `@${cw.perc}%`,
        })),
      });
    });
  };

  for (let wi = 0; wi < durataEff; wi++) {
    const sett = wi + 1;
    // Le settimane oltre lo schema (la 6ª su schema da 5) sono di test massimali.
    const isTestWeek = wi >= schema.length;
    const sett4 = schema[wi % schema.length];

    for (let si = 0; si < 4; si++) {
      const d = new Date(start);
      d.setDate(d.getDate() + wi * 7 + offsets[si]);
      const dateStr = d.toISOString().slice(0, 10);
      const isA = si % 2 === 0; // A¹, B¹, A², B²

      // ── Settimana di test: un esercizio per giorno ──
      if (isTestWeek) {
        let testNome;
        if (variante === "pro") {
          testNome = ["Panca piana", "Squat", pullEx, "Stacco da terra"][si];
        } else {
          // Doc: G1 Test/Squat · G2 Test/Trazioni · G4 Test/Panca · G5 Test/Stacco.
          // Quindi A¹/B¹ testano il 2° sollevamento della lista, A²/B² il 1°.
          const lista = isA ? sessioneA : sessioneB;
          const idx = si < 2 ? Math.min(1, lista.length - 1) : 0;
          testNome = lista[idx] || lista[0];
        }
        if (!testNome) continue;
        const kg85 = calcTarget(riferimenti[testNome], 85);
        const kgStr = kg85 != null ? String(kg85) : "";
        const noteBase = kg85 != null ? `${kg85} kg · 85% di ${riferimenti[testNome]} kg` : "@85%";
        sessions[dateStr] = {
          fromHybrid: true, tipoHybrid: "zulu",
          protoLabel: varLabel,
          titolo: `${varLabel} — Sett. ${sett} · Test AMRAP/${testNome}`,
          esecuzione: "Test: riscaldamento progressivo, poi 2-3 serie @85% da 2-3 reps (pausa 5'); l'ultima serie è AMRAP. L'app stima il nuovo 1RM dal risultato. Progressione forzata: a fine blocco aggiungi 2,5-5 kg ai massimali; se non completi tutte le reps entro fine blocco, non forzare — mantieni lo stesso 1RM.",
          settimana: sett, sessioneIdx: si, sessLabel: "TEST",
          riferimenti,
          sessione: [{
            nome: testNome, lift: null, tipo: "zulu", fromHybrid: true, rec: "5'",
            testAmrap: { ref: riferimenti[testNome] || null },
            commento: `Riscaldamento: aumenta il carico a ogni serie senza affaticarti. Poi 2-3 serie @85%${kg85 != null ? ` (${kg85} kg)` : ""} da 2-3 reps, pausa 5'. Nell'ultima serie non fermarti a 3: AMRAP, più reps possibili.`,
            serie: [
              { _id: uid(), kg: kgStr, reps: "2-3", tipo: "zulu", eseguita: false, note: noteBase },
              { _id: uid(), kg: kgStr, reps: "2-3", tipo: "zulu", eseguita: false, note: noteBase },
              { _id: uid(), kg: kgStr, reps: "", tipo: "zulu", eseguita: false, note: `${noteBase} · AMRAP` },
            ],
          }],
          groups: ["Forza"], exs: 1, sets: 0, kg: 0,
        };
        continue;
      }

      // ── PRO: primario 2-3RM + secondario 3-5×8-10 + complementari ──
      if (variante === "pro") {
        const pd = proGiorni[si];
        const sw = T4_PRO_SEC_SCHEMA[wi % T4_PRO_SEC_SCHEMA.length];
        const sessione = [];

        sessione.push({
          nome: pd.primario, lift: null, tipo: "zulu", fromHybrid: true,
          rec: "2'-5'", isMain: true,
          commento: "Ramping: parti leggero e sali di peso riducendo le reps (es. 8-5-4-3) fino a un 2-3RM confortevole. Fermati lì oppure fai altre 2-3 serie con quel peso.",
          serie: ["8", "5", "4", "2-3"].map(r => ({
            _id: uid(), kg: "", reps: r,
            tipo: "zulu", eseguita: false, note: "",
          })),
        });

        const st = calcTarget(riferimenti[pd.secondario], sw.perc);
        sessione.push({
          nome: pd.secondario, lift: null, tipo: "zulu", fromHybrid: true, rec: "2'-5'",
          commento: `Secondario · ${sw.serie_min}–${sw.serie_max}×${sw.reps} @${sw.perc}% · Recupero 2'-5'`,
          serieRange: `${sw.serie_min}–${sw.serie_max}`,
          serie: Array.from({ length: sw.serie_max }, () => ({
            _id: uid(), kg: st != null ? String(st) : "",
            reps: String(sw.reps),
            tipo: "zulu", eseguita: false,
            note: st != null ? `${st} kg · ${sw.perc}% di ${riferimenti[pd.secondario]} kg` : `@${sw.perc}%`,
          })),
        });

        pushCompl(sessione, pd.compl === "A", wi);

        sessions[dateStr] = {
          fromHybrid: true, tipoHybrid: "zulu",
          protoLabel: varLabel,
          titolo: `${varLabel} — Sett. ${sett} · ${ZULU_SESS_LABEL[si]} · ${pd.primario} 2-3RM + sec. @${sw.perc}%`,
          esecuzione: "Primario a ramping fino a 2-3RM, poi il secondario come indicato. Recupero 2'-5' tra le serie, 2'-3' per i complementari.",
          settimana: sett, sessioneIdx: si, sessLabel: ZULU_SESS_LABEL[si],
          riferimenti, sessione,
          groups: ["Forza"], exs: sessione.length, sets: 0, kg: 0,
        };
        continue;
      }

      // ── Standard / VR ──
      const pres = sett4[si];
      const lista = isA ? sessioneA : sessioneB;

      // Opzione 8/5/3: nelle settimane a range 5-8 (1 e 4) si usano serie fisse da 8
      // per massimizzare ipertrofia e base di forza.
      const presReps = state.reps853 && pres.reps === "5-8" ? 8 : pres.reps;

      // Manipolazione serie (solo Standard): numero fisso per settimana; altrimenti range flessibile
      const manipPattern = variante === "standard" && manipSerie === "asc" ? T4_SERIE_ASC
        : variante === "standard" && manipSerie === "desc" ? T4_SERIE_DESC : null;
      const numSerie = manipPattern
        ? Math.min(manipPattern[wi % manipPattern.length], pres.serie_max)
        : pres.serie_max;
      const serieLabel = manipPattern ? String(numSerie) : `${pres.serie_min}–${pres.serie_max}`;

      const sessione = lista.map(nome => {
        const target = calcTarget(riferimenti[nome], pres.perc);
        const kgStr = target != null ? String(target) : "";
        const note = target != null
          ? `${target} kg · ${pres.perc}% di ${riferimenti[nome]} kg`
          : `@${pres.perc}%`;
        return {
          nome, lift: null, tipo: "zulu", fromHybrid: true, rec: "2'-5'",
          commento: `${serieLabel}×${presReps} @${pres.perc}% · Recupero 2'-5' tra le serie`,
          ...(manipPattern ? {} : { serieRange: serieLabel }),
          serie: Array.from({ length: numSerie }, () => ({
            _id: uid(), kg: kgStr, reps: String(presReps),
            tipo: "zulu", eseguita: false, note,
          })),
        };
      });

      pushCompl(sessione, isA, wi);

      sessions[dateStr] = {
        fromHybrid: true, tipoHybrid: "zulu",
        protoLabel: varLabel,
        titolo: `${varLabel} — Sett. ${sett} · ${ZULU_SESS_LABEL[si]} · ${serieLabel}×${presReps} @${pres.perc}%`,
        esecuzione: "Recupero 2'-5' tra le serie, 2'-3' per il lavoro complementare. Progressione forzata ogni 3-6 settimane (+2,5-5 kg sul 1RM).",
        settimana: sett, sessioneIdx: si, sessLabel: ZULU_SESS_LABEL[si],
        versione: variante,
        prescrizione: pres, numSerie, serieLabel, riferimenti, sessione,
        groups: ["Forza"], exs: sessione.length, sets: 0, kg: 0,
      };
    }
  }

  return sessions;
}
