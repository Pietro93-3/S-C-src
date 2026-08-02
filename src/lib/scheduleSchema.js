// ─── SCHEDULER SCHEMI FORZA (Fighter / Gladiator) ─────────────────────────────
import { FIGHTER_SCHEMA, FIGHTER_FR_SCHEMA, FIGHTER_COMPL_SCHEMA, FIGHTER_PO_SESSIONI, FIGHTER_PO_SCHEMA, FIGHTER_SERIE_RIDOTTE } from "../data/fighter.js";
import { GLADIATOR_SCHEMA } from "../data/gladiator.js";
import { COND_WORKOUTS } from "../data/conditioning.js";

const calcTarget = (ref, perc) => {
  const r = Number(ref);
  if (!r || r <= 0) return null;
  return Math.round((r * perc / 100) / 2.5) * 2.5;
};

let _uid = 0;
const uid = () => `sc_${Date.now()}_${_uid++}`;

export const SCHEMI_META = {
  fighter:   { schema: FIGHTER_SCHEMA,   label: "Titano 2",  tipoHybrid: "schema_fighter" },
  gladiator: { schema: GLADIATOR_SCHEMA, label: "Gladiator", tipoHybrid: "schema_gladiator" },
  zeus:      { schema: FIGHTER_PO_SCHEMA, label: "Zeus",     tipoHybrid: "schema_zeus" },
};

// Costruisce gli esercizi di una sessione PO (usata da Titano 2/PO, Zeus e WC+PO)
export function buildSessionePO(poSess, poW, riferimenti, tipoHybrid) {
  const out = [];
  poSess.esercizi.forEach(ex => {
    if (ex.tipo === "solo") {
      const t = calcTarget(riferimenti[ex.nome], poW.solo.perc);
      out.push({
        nome: ex.nome, lift: null, tipo: tipoHybrid, fromHybrid: true, rec: "2'-3'",
        commento: `${poW.solo.serie}×${poW.solo.reps} @${poW.solo.perc}% — esplosivo · Recupero 2'-3' tra le serie`,
        serie: Array.from({ length: poW.solo.serie }, () => ({
          _id: uid(), kg: t != null ? String(t) : "", reps: String(poW.solo.reps),
          tipo: tipoHybrid, eseguita: false,
          note: t != null ? `${t} kg · ${poW.solo.perc}% 1RM` : `@${poW.solo.perc}%`,
        })),
      });
    } else {
      const mt = calcTarget(riferimenti[ex.nome], poW.mainPerc);
      // Attivazione pesante: 1 sola serie da 1-2 reps, poi 5' di pausa e subito il pliometrico.
      out.push({
        nome: ex.nome, lift: null, tipo: tipoHybrid, fromHybrid: true,
        rec: "5' dopo l'attivazione",
        superset: true,
        commento: `Attivazione: 1 serie × 1-2 reps @${poW.mainPerc}%. Pausa 5', poi subito ${ex.pair} ${poW.pair.serie}×${poW.pair.reps}.`,
        serie: [{
          _id: uid(), kg: mt != null ? String(mt) : "", reps: "1-2",
          tipo: tipoHybrid, eseguita: false,
          note: mt != null ? `${mt} kg · ${poW.mainPerc}% 1RM` : `@${poW.mainPerc}%`,
        }],
      });
      if (ex.pairBW) {
        out.push({
          nome: ex.pair, lift: null, tipo: tipoHybrid, fromHybrid: true, rec: "2'-3'",
          commento: `Subito dopo ${ex.nome}: ${poW.pair.serie}×${poW.pair.reps} esplosivi a corpo libero · Recupero 2'-3' tra le serie`,
          serie: Array.from({ length: poW.pair.serie }, () => ({
            _id: uid(), kg: "", reps: String(poW.pair.reps),
            tipo: tipoHybrid, eseguita: false,
          })),
        });
      } else {
        const pt = calcTarget(riferimenti[ex.pair], poW.solo.perc);
        out.push({
          nome: ex.pair, lift: null, tipo: tipoHybrid, fromHybrid: true, rec: "2'-3'",
          commento: `Subito dopo ${ex.nome}: ${poW.pair.serie}×${poW.pair.reps} @${poW.solo.perc}% — esplosivo · Recupero 2'-3' tra le serie`,
          serie: Array.from({ length: poW.pair.serie }, () => ({
            _id: uid(), kg: pt != null ? String(pt) : "", reps: String(poW.pair.reps),
            tipo: tipoHybrid, eseguita: false,
            note: pt != null ? `${pt} kg · ${poW.solo.perc}% 1RM` : `@${poW.solo.perc}%`,
          })),
        });
      }
    }
  });
  return out;
}

export const PO_ESECUZIONE = `Esercizi "solo": esplosivi, recupero 2'-3' tra le serie. Coppie: 1 serie di attivazione pesante (1-2 reps @85%) → pausa 5' → subito l'esercizio esplosivo abbinato.`;

// Esercizi che richiedono un 1RM per le sessioni PO (per il passo pesi del wizard)
export const PO_EXERCISES = (() => {
  const all = [];
  FIGHTER_PO_SESSIONI.forEach(s => s.esercizi.forEach(ex => {
    if (!all.includes(ex.nome)) all.push(ex.nome);
    if (ex.tipo === "pair" && !ex.pairBW && !all.includes(ex.pair)) all.push(ex.pair);
  }));
  return all;
})();

export function generaSessioniSchema(state) {
  const { tipo, startDate, cluster, riferimenti = {}, giorni, schemaOverride, variante } = state;

  // ── ZEUS: blocco potenza autonomo — 3 settimane × 2 sessioni fisse ──
  if (tipo === "zeus") {
    const sorted = [...giorni].sort((a, b) => a - b);
    const offsets = sorted.map(g => { let d = g - sorted[0]; if (d < 0) d += 7; return d; });
    const start = new Date(startDate + "T12:00:00");
    const sessions = {};
    const durata = state.durataSettimane || 3;
    for (let wi = 0; wi < durata; wi++) {
      const poW = FIGHTER_PO_SCHEMA[wi % FIGHTER_PO_SCHEMA.length];
      offsets.forEach((offset, si) => {
        const poSess = FIGHTER_PO_SESSIONI[si % FIGHTER_PO_SESSIONI.length];
        const d = new Date(start);
        d.setDate(d.getDate() + wi * 7 + offset);
        const dateStr = d.toISOString().slice(0, 10);
        const sessione = buildSessionePO(poSess, poW, riferimenti, "schema_zeus");
        sessions[dateStr] = {
          fromHybrid: true, tipoHybrid: "schema_zeus",
          protoLabel: "Zeus",
          titolo: `Zeus — Sett. ${wi + 1} · ${poSess.label} · solo ${poW.solo.serie}×${poW.solo.reps} @${poW.solo.perc}%`,
          esecuzione: PO_ESECUZIONE,
          settimana: wi + 1, sessioneIdx: si, sessLabel: poSess.label,
          riferimenti, sessione,
          groups: ["Potenza"], exs: sessione.length, sets: 0, kg: 0,
        };
      });
    }
    return sessions;
  }

  const meta = SCHEMI_META[tipo];
  const schema = schemaOverride || meta.schema;
  const { label, tipoHybrid } = meta;

  const sorted = [...giorni].sort((a, b) => a - b);
  const isVariant = variante && variante !== "standard";
  const t2Sorted = isVariant ? sorted.slice(0, 2) : sorted;
  const variantDow = isVariant ? sorted[2] : null;

  const calcOffset = (g) => { let d = g - sorted[0]; if (d < 0) d += 7; return d; };
  const t2Offsets = t2Sorted.map(calcOffset);
  const variantOffset = variantDow != null ? calcOffset(variantDow) : null;

  const start = new Date(startDate + "T12:00:00");
  const sessions = {};
  const durataEff = state.durataSettimane || schema.length;
  const varLabel = isVariant ? `${label}/${variante.toUpperCase()}` : label;

  for (let wi = 0; wi < durataEff; wi++) {
    const sett = wi + 1;
    // Le settimane oltre lo schema (es. la 6ª su schema da 5) sono di test massimali.
    const isTestWeek = wi >= schema.length;
    const settSess = schema[wi % schema.length];

    // ── T2 sessions ──
    t2Offsets.forEach((offset, si) => {
      const d = new Date(start);
      d.setDate(d.getDate() + wi * 7 + offset);
      const dateStr = d.toISOString().slice(0, 10);

      if (isTestWeek) {
        // Doc: G1 = Test/squat · G4 = Test/panca piana e stacco da terra.
        // Quindi il 1° giorno testa il 2° sollevamento del cluster, il 2° giorno gli altri.
        const dayEx = si === 0
          ? cluster.slice(1, 2)
          : cluster.filter((_, i) => i !== 1);
        const sessione = dayEx.map(nome => {
          const kg85 = calcTarget(riferimenti[nome], 85);
          const kgStr = kg85 != null ? String(kg85) : "";
          const noteBase = kg85 != null ? `${kg85} kg · 85% di ${riferimenti[nome]} kg` : "@85%";
          return {
            nome, lift: null, tipo: tipoHybrid, fromHybrid: true, rec: "5'",
            testAmrap: { ref: riferimenti[nome] || null },
            commento: `Riscaldamento: aumenta il carico a ogni serie senza affaticarti. Poi 2-3 serie @85%${kg85 != null ? ` (${kg85} kg)` : ""} da 2-3 reps, pausa 5'. Nell'ultima serie non fermarti a 3: AMRAP, più reps possibili.`,
            serie: [
              { _id: uid(), kg: kgStr, reps: "2-3", tipo: tipoHybrid, eseguita: false, note: noteBase },
              { _id: uid(), kg: kgStr, reps: "2-3", tipo: tipoHybrid, eseguita: false, note: noteBase },
              { _id: uid(), kg: kgStr, reps: "", tipo: tipoHybrid, eseguita: false, note: `${noteBase} · AMRAP` },
            ],
          };
        });
        if (!sessione.length) return;
        sessions[dateStr] = {
          fromHybrid: true, tipoHybrid,
          protoLabel: varLabel,
          titolo: `${varLabel} — Sett. ${sett} · TEST AMRAP @85%`,
          esecuzione: "Test: riscaldamento progressivo, poi 2-3 serie @85% da 2-3 reps (pausa 5'); l'ultima serie è AMRAP. L'app stima il nuovo 1RM dal risultato. Progressione forzata: a fine blocco aggiungi 2,5-5 kg ai massimali; se non completi tutte le reps entro fine blocco, non forzare — mantieni lo stesso 1RM.",
          settimana: sett, sessioneIdx: si, sessLabel: "TEST",
          riferimenti, sessione,
          groups: ["Forza"], exs: sessione.length, sets: 0, kg: 0,
        };
        return;
      }

      const pres = settSess[si];
      const isFlex = pres.serie_min != null;
      const numSerie = isFlex ? pres.serie_max : pres.serie;
      const serieLabel = isFlex ? `${pres.serie_min}–${pres.serie_max}` : String(pres.serie);
      const sessLabel = `G${si + 1}`;

      const sessione = cluster.map(nome => {
        const target = calcTarget(riferimenti[nome], pres.perc);
        const kgStr = target != null ? String(target) : "";
        const note = target != null ? `${target} kg · ${pres.perc}% di ${riferimenti[nome]} kg` : `@${pres.perc}%`;
        // Volume ridotto per alcuni sollevamenti (doc: "Stacco da terra (1-3 serie)")
        const rid = tipo === "fighter" && isFlex ? FIGHTER_SERIE_RIDOTTE[nome] : null;
        const exSerie = rid ? rid.serie_max : numSerie;
        const exLabel = rid ? `${rid.serie_min}–${rid.serie_max}` : serieLabel;
        return {
          nome, lift: null, tipo: tipoHybrid, fromHybrid: true, rec: "2'-5'",
          commento: `${exLabel}×${pres.reps} @${pres.perc}% · Recupero 2'-5' tra le serie`,
          ...(isFlex ? { serieRange: exLabel } : {}),
          serie: Array.from({ length: exSerie }, () => ({
            _id: uid(), kg: kgStr, reps: String(pres.reps),
            tipo: tipoHybrid, eseguita: false, note,
          })),
        };
      });

      // FR: complementari A nel 1° giorno T2, complementari B nel 2°
      if (variante === "fr" && (state.complA?.length || state.complB?.length)) {
        const complW = FIGHTER_COMPL_SCHEMA[wi % FIGHTER_COMPL_SCHEMA.length];
        const dayCompl = si === 0 ? (state.complA || []) : (state.complB || []);
        dayCompl.forEach(nome => {
          const target = calcTarget(riferimenti[nome], complW.perc);
          sessione.push({
            nome, lift: null, tipo: tipoHybrid, fromHybrid: true, rec: "60-90s",
            isComplementare: true,
            commento: `Complementare ${si === 0 ? "A" : "B"} · ${complW.serie_min}–${complW.serie_max}×${complW.reps} @${complW.perc}% · Recupero 60-90 sec`,
            serieRange: `${complW.serie_min}–${complW.serie_max}`,
            serie: Array.from({ length: complW.serie_max }, () => ({
              _id: uid(), kg: target != null ? String(target) : "",
              reps: String(complW.reps),
              tipo: tipoHybrid, eseguita: false,
              note: target != null ? `${target} kg · ${complW.perc}% di ${riferimenti[nome]} kg` : `@${complW.perc}%`,
            })),
          });
        });
      }

      sessions[dateStr] = {
        fromHybrid: true, tipoHybrid,
        protoLabel: varLabel,
        titolo: `${varLabel} — Sett. ${sett} · ${sessLabel} · ${serieLabel}×${pres.reps} @${pres.perc}%`,
        esecuzione: "Recupero 2'-5' (o più) tra le serie. Gli esercizi possono essere eseguiti uno alla volta, in circuito o a coppie.",
        settimana: sett, sessioneIdx: si, sessLabel,
        prescrizione: pres, numSerie, serieLabel, riferimenti, sessione,
        groups: ["Forza"], exs: sessione.length, sets: 0, kg: 0,
      };
    });

    // ── Variant day (3° giorno) ──
    if (isVariant && variantOffset != null) {
      const vd = new Date(start);
      vd.setDate(vd.getDate() + wi * 7 + variantOffset);
      const vDate = vd.toISOString().slice(0, 10);

      let varSessione, varTitolo, varEsecuzione, varCircuito = false;

      if (variante === "fr") {
        const frW = FIGHTER_FR_SCHEMA[wi % FIGHTER_FR_SCHEMA.length];
        const frSL = `${frW.serie_min}–${frW.serie_max}`;
        varTitolo = `${varLabel} — Sett. ${sett} · Circuito FR ${frSL} round × ${frW.reps} reps`;
        varCircuito = true;
        varEsecuzione = `Circuito: esegui ${frW.reps} reps di ogni esercizio in sequenza, senza pausa tra gli esercizi = 1 round. Completa ${frSL} round. Recupero 2'-3' tra i round. Esercizi a corpo libero (o zavorra leggera).`;
        varSessione = (state.frCluster || []).map(nome => ({
          nome, lift: null, tipo: tipoHybrid, fromHybrid: true,
          rec: "2'-3' tra i round",
          commento: `${frW.reps} reps per round, a corpo libero · ${frSL} round totali`,
          serieRange: frSL,
          serie: Array.from({ length: frW.serie_max }, () => ({
            _id: uid(), kg: "", reps: String(frW.reps),
            tipo: tipoHybrid, eseguita: false,
          })),
        }));
      } else if (variante === "po") {
        const poW = FIGHTER_PO_SCHEMA[wi % FIGHTER_PO_SCHEMA.length];

        // Modo "libreria": il giorno PO è un workout Power scelto dal condizionamento
        // (i workout selezionati ruotano settimana dopo settimana).
        if (state.poMode === "library") {
          const ids = state.poWorkoutIds || [];
          const w = ids.length ? COND_WORKOUTS.find(x => x.id === ids[wi % ids.length]) : null;
          if (w) {
            varTitolo = `${varLabel} — Sett. ${sett} · ${w.nome}`;
            varEsecuzione = "Sessione di potenza: completa il workout come indicato, curando la massima velocità di esecuzione.";
            varSessione = [{
              nome: w.nome, lift: null, tipo: tipoHybrid, fromHybrid: true, rec: "", serie: [],
              condData: {
                condId: w.id, categoria: w.categoria, schema: w.schema || [],
                versione: "classica", versioneLabel: "Classica",
                versioneTesto: (w.corpo || []).join(" "),
              },
            }];
          }
        } else {

        // La sessione scelta nel setup resta la stessa per tutto il blocco.
        const poSess = state.poMode === "preset" ? FIGHTER_PO_SESSIONI[state.poPresetIdx ?? 0] : null;
        varEsecuzione = PO_ESECUZIONE;

        if (poSess) {
          varTitolo = `${varLabel} — Sett. ${sett} · ${poSess.label}`;
          varSessione = buildSessionePO(poSess, poW, riferimenti, tipoHybrid);
        } else {
          varTitolo = `${varLabel} — Sett. ${sett} · Potenza`;
          varSessione = (state.poCustom || []).map(nome => {
            const t = calcTarget(riferimenti[nome], poW.solo.perc);
            return {
              nome, lift: null, tipo: tipoHybrid, fromHybrid: true, rec: "2'-3'",
              commento: `${poW.solo.serie}×${poW.solo.reps} @${poW.solo.perc}% — esplosivo · Recupero 2'-3' tra le serie`,
              serie: Array.from({ length: poW.solo.serie }, () => ({
                _id: uid(), kg: t != null ? String(t) : "", reps: String(poW.solo.reps),
                tipo: tipoHybrid, eseguita: false,
                note: t != null ? `${t} kg · ${poW.solo.perc}% 1RM` : `@${poW.solo.perc}%`,
              })),
            };
          });
        }
        } // fine modo preset/custom
      } else if (variante === "wc") {
        const gcIds = state.wcGcIds || [];
        if (gcIds.length) {
          // Ruota i GC scelti settimana dopo settimana
          const w = COND_WORKOUTS.find(x => x.id === gcIds[wi % gcIds.length]);
          if (w) {
            varTitolo = `${varLabel} — Sett. ${sett} · ${w.nome}`;
            varEsecuzione = "Work Capacity: completa il workout come indicato. Segna il risultato (tempo, round o reps totali) nel commento.";
            varSessione = [{
              nome: w.nome, lift: null, tipo: tipoHybrid, fromHybrid: true, rec: "", serie: [],
              condData: {
                condId: w.id, categoria: w.categoria, schema: w.schema || [],
                versione: "classica", versioneLabel: "Classica",
                versioneTesto: (w.corpo || []).join(" "),
              },
            }];
          }
        } else {
          varTitolo = `${varLabel} — Sett. ${sett} · Work Capacity`;
          varEsecuzione = "Work Capacity: sessione di condizionamento ad alta densità. Registra carico e ripetizioni.";
          varSessione = (state.wcCluster || []).map(nome => ({
            nome, lift: null, tipo: tipoHybrid, fromHybrid: true, rec: "60-90s",
            commento: "Recupero 60-90 sec",
            serie: [{ _id: uid(), kg: "", reps: "", tipo: tipoHybrid, eseguita: false }],
          }));
        }
      }

      if (varSessione?.length) {
        sessions[vDate] = {
          fromHybrid: true, tipoHybrid,
          protoLabel: varLabel,
          titolo: varTitolo,
          esecuzione: varEsecuzione,
          ...(varCircuito ? { isCircuito: true } : {}),
          settimana: sett, sessioneIdx: 2,
          sessLabel: variante.toUpperCase(),
          sessione: varSessione,
          groups: [variante === "fr" ? "Forza Resistente" : variante === "po" ? "Potenza" : "Work Capacity"],
          exs: varSessione.length, sets: 0, kg: 0,
        };
      }
    }
  }

  return sessions;
}
