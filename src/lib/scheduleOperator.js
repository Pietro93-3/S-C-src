import {
  OPERATOR_PROG_6W, OPERATOR_PROG_3W,
  OPERATOR_SERIE_ASC, OPERATOR_SERIE_DESC,
  OPERATOR_AV1_6W, OPERATOR_AV1_3W,
  OPERATOR_AV2_6W, OPERATOR_AV2_3W,
  OPERATOR_PRO_SEC_6W, OPERATOR_PRO_SEC_3W, PRO_GIORNI,
  OPERATOR_IV_HEAVY_6W, OPERATOR_IV_HEAVY_3W,
  OPERATOR_IV_LIGHT_6W, OPERATOR_IV_LIGHT_3W,
  OPERATOR_PEAK,
  ULF_G1, ULF_G3, ULF_G5,
  ULF_MAIN_G1G3_6W, ULF_MAIN_G1G3_3W,
  ULF_MAIN_G5_6W, ULF_MAIN_G5_3W,
  ULF_SUPP_6W, ULF_SUPP_3W,
  ULF_PEAK,
} from "../data/operator.js";

const rnd = v => Math.round(v * 2) / 2;
let _uid = 0;
const uid = () => `op_${Date.now()}_${_uid++}`;

function calcLoad(tipo, tm, pct, bw) {
  if (!tm || tm <= 0) return null;
  if (tipo === "weighted_bodyweight") {
    const tot = rnd(tm * pct / 100);
    return Math.max(0, rnd(tot - bw));
  }
  if (tipo === "bodyweight") return null;
  return rnd(tm * pct / 100);
}

function pickProg(variante, durataSettimane) {
  if (variante === "av_step1") return durataSettimane === 3 ? OPERATOR_AV1_3W : OPERATOR_AV1_6W;
  if (variante === "av_step2") return durataSettimane === 3 ? OPERATOR_AV2_3W : OPERATOR_AV2_6W;
  if (variante === "vi")       return durataSettimane === 3 ? OPERATOR_IV_HEAVY_3W : OPERATOR_IV_HEAVY_6W;
  if (variante === "pro")      return durataSettimane === 3 ? OPERATOR_PRO_SEC_3W : OPERATOR_PRO_SEC_6W;
  return durataSettimane === 3 ? OPERATOR_PROG_3W : OPERATOR_PROG_6W;
}

// Restituisce gli esercizi del giorno dal cluster (supporta vecchio array piatto e nuovo {g1,g3,g5})
function getClusterForDay(cluster, giornoAllenamento) {
  if (!cluster) return [];
  if (Array.isArray(cluster)) return cluster; // backward compat
  const key = ["g1", "g3", "g5"][giornoAllenamento - 1] || "g1";
  return cluster[key] || cluster.g1 || [];
}

// ── ULF helpers ──────────────────────────────────────────────────────────────

// Cluster SIT: quello scelto nel setup (state.sitCluster = { g1, g3, g5 }) o il default del doc.
function ulfCluster(giornoAllenamento, sitCluster) {
  const key = ["g1", "g3", "g5"][giornoAllenamento - 1] || "g1";
  const custom = sitCluster && sitCluster[key];
  if (custom && custom.length) return custom;
  return [ULF_G1, ULF_G3, ULF_G5][giornoAllenamento - 1] || ULF_G1;
}

function ulfMainProg(giornoAllenamento, durataSettimane) {
  if (giornoAllenamento === 3) return durataSettimane === 3 ? ULF_MAIN_G5_3W : ULF_MAIN_G5_6W;
  return durataSettimane === 3 ? ULF_MAIN_G1G3_3W : ULF_MAIN_G1G3_6W;
}

function ulfSuppProg(durataSettimane) {
  return durataSettimane === 3 ? ULF_SUPP_3W : ULF_SUPP_6W;
}

function generaSerie(ex, pct, reps, tm, bw, numSerie, rangeLabel) {
  const load = calcLoad(ex.tipo, tm, pct, bw);
  const kgStr = load !== null ? String(load) : "";
  const note = load !== null
    ? ex.tipo === "weighted_bodyweight"
      ? `+${load} kg zavorra · ${pct}% di ${tm} kg totale`
      : `${load} kg · ${pct}% di ${tm} kg`
    : "";
  return Array.from({ length: numSerie }, () => ({
    _id: uid(), kg: kgStr, reps: String(reps),
    tipo: "operator", eseguita: false, note,
    ...(rangeLabel ? { rangeLabel } : {}),
  }));
}

function generaSessioneULF(sett, giornoAllenamento, state, suppProg) {
  const { numSerie, trainingMax, pesoCorporeo, durataSettimane, sitCluster } = state;
  const bw = Number(pesoCorporeo) || 0;
  const cluster = ulfCluster(giornoAllenamento, sitCluster);
  const mainProg = ulfMainProg(giornoAllenamento, durataSettimane);
  const mp = mainProg[sett];
  const sp = suppProg[sett];

  const giorniLabel = ["Superiore", "Inferiore", "Total Body"][giornoAllenamento - 1] || "";
  const mainLabel = mp ? `3–5×${mp.rangeLabel || mp.reps} @${mp.pct}%` : "";

  const sessione = cluster.map(ex => {
    if (ex.isMain) {
      const tm = trainingMax[ex.lift] || 0;
      const rl = mp?.rangeLabel || null;
      const actualSerie = ex.serieRange ? Math.min(numSerie, 5) : numSerie;
      return {
        nome: ex.nome, lift: ex.lift, tipo: "operator",
        isMain: true, fromHybrid: true, recupero: "2'-5'",
        serieRange: ex.serieRange || "3–5",
        serie: mp ? generaSerie(ex, mp.pct, mp.reps, tm, bw, actualSerie, rl) : [],
      };
    } else if (ex.lift && sp) {
      // Supplementare con calcolo %
      const tm = trainingMax[ex.lift] || 0;
      const load = calcLoad(ex.tipo, tm, sp.pct, bw);
      const kgStr = load !== null ? String(load) : "";
      const note = tm > 0
        ? `${sp.pct}% di ${tm} kg · stime approssimative OK`
        : "Inserisci 1RM stimato nel setup";
      return {
        nome: ex.nome, lift: ex.lift, tipo: "operator_supp",
        isMain: false, fromHybrid: true, recupero: "~90\"",
        serieRange: "3–5",
        serie: Array.from({ length: numSerie }, () => ({
          _id: uid(), kg: kgStr, reps: sp.reps,
          tipo: "operator_supp", eseguita: false, note,
        })),
      };
    } else {
      // Corpo libero — a sensazione
      return {
        nome: ex.nome, lift: null, tipo: "bodyweight",
        isMain: false, fromHybrid: true, recupero: "~60\"",
        serie: Array.from({ length: numSerie }, () => ({
          _id: uid(), kg: "", reps: "a sensazione",
          tipo: "bodyweight", eseguita: false, note: "",
        })),
      };
    }
  });

  return {
    fromHybrid: true,
    tipoHybrid: "operator",
    titolo: `Titano 3/SIT — Sett. ${sett} · ${giorniLabel}${mainLabel ? ` · ${mainLabel}` : ""}`,
    settimana: sett, giornoAllenamento,
    variante: "ulf",
    prog: mp,
    numSerie,
    cluster,
    trainingMax,
    sessione,
    groups: ["Forza"],
    exs: cluster.filter(e => e.isMain).length,
    sets: 0, kg: 0,
  };
}

export function generaSessioniOperator(state) {
  const { startDate, durataSettimane, numSerie, variante = "base", cluster, trainingMax, pesoCorporeo, giorni } = state;
  const bw = Number(pesoCorporeo) || 0;
  const prog = pickProg(variante, durataSettimane);

  const sorted = [...giorni].sort((a, b) => a - b);
  const offsets = sorted.map(g => {
    let d = g - sorted[0];
    if (d < 0) d += 7;
    return d;
  });

  const start = new Date(startDate + "T12:00:00");
  const sessions = {};

  const cicloLen = prog.length - 1;
  for (let sett = 1; sett <= durataSettimane; sett++) {
    const settCiclo = ((sett - 1) % cicloLen) + 1;
    const settProg = prog[settCiclo];
    const isPeak = !settProg;

    offsets.forEach((offset, idx) => {
      const giornoAllenamento = idx + 1;

      const d = new Date(start);
      d.setDate(d.getDate() + (sett - 1) * 7 + offset);
      const dateStr = d.toISOString().slice(0, 10);

      if (isPeak) {
        const peakTable = variante === "ulf" ? ULF_PEAK : OPERATOR_PEAK;
        const peakEx = peakTable[giornoAllenamento];
        const tm = peakEx ? (trainingMax[peakEx.lift] || 0) : 0;
        const kg85 = tm ? rnd(tm * 0.85) : null;

        sessions[dateStr] = {
          fromHybrid: true,
          tipoHybrid: "operator_peak",
          titolo: `Titano 3 — Sett. ${sett} · Test/${peakEx?.nome || ""}`,
          settimana: sett,
          giornoAllenamento,
          variante,
          esercizioFocus: peakEx,
          trainingMax,
          kg85,
          sessione: [],
          groups: ["Peak"],
          exs: 0, sets: 0, kg: 0,
        };
      } else if (variante === "ulf") {
        sessions[dateStr] = generaSessioneULF(sett, giornoAllenamento, state, ulfSuppProg(durataSettimane));
        sessions[dateStr].date = dateStr;
      } else if (variante === "pro") {
        // PRO: primario con ramping fino a 2-3RM + 2 secondari dinamici a % + accessori.
        // Il cluster (primario/secondari/accessori) è scegliibile nel setup.
        const proDay = (state.proGiorni && state.proGiorni[giornoAllenamento])
          || PRO_GIORNI[giornoAllenamento];
        const ipertrofia = !!state.proIpertrofia;
        const secReps = ipertrofia ? "8-10" : String(settProg.reps);
        const sessione = [];

        // Primario: ramping libero, l'atleta logga le serie che fa
        sessione.push({
          nome: proDay.primario.nome, lift: proDay.primario.lift,
          tipo: "operator", fromHybrid: true, recupero: "2'-5'", isMain: true,
          commento: "Ramping: parti leggero e sali di peso riducendo le reps (es. 8-5-4-3) fino a un 2-3RM confortevole. Fermati lì oppure fai altre 2-3 serie con quel peso.",
          serie: ["8", "5", "4", "2-3"].map(r => ({
            _id: uid(), kg: "", reps: r,
            tipo: "operator", eseguita: false, note: "",
          })),
        });

        // Secondari: % del 1RM, esplosivi (o 8-10 reps per ipertrofia)
        proDay.secondari.forEach(ex => {
          const tm = trainingMax[ex.lift] || 0;
          const load = calcLoad(ex.tipo, tm, settProg.pct, bw);
          const kgStr = load !== null ? String(load) : "";
          sessione.push({
            nome: ex.nome, lift: ex.lift,
            tipo: "operator", fromHybrid: true, recupero: "2'-5'", isMain: false,
            serieRange: "3–5",
            commento: ipertrofia
              ? `3–5×8-10 @${settProg.pct}% — ritmo normale, senza velocità eccessiva`
              : `3–5×${settProg.reps} @${settProg.pct}% — leggero ed esplosivo`,
            serie: Array.from({ length: numSerie }, () => ({
              _id: uid(), kg: kgStr, reps: secReps,
              tipo: "operator", eseguita: false,
              note: load !== null ? `${load} kg · ${settProg.pct}% di ${tm} kg` : "",
            })),
          });
        });

        // Accessori a sensazione
        sessione.push({
          nome: proDay.accessori, lift: null,
          tipo: "bodyweight", fromHybrid: true, recupero: "~60\"", isMain: false,
          serie: Array.from({ length: 3 }, () => ({
            _id: uid(), kg: "", reps: "a sensazione",
            tipo: "bodyweight", eseguita: false, note: "",
          })),
        });

        sessions[dateStr] = {
          fromHybrid: true,
          tipoHybrid: "operator",
          titolo: `Titano 3/PRO — Sett. ${sett} · ${proDay.primario.nome} 2-3RM + secondari @${settProg.pct}%`,
          settimana: sett,
          giornoAllenamento,
          variante,
          prog: settProg,
          numSerie,
          proIpertrofia: ipertrofia,
          cluster,
          trainingMax,
          sessione,
          groups: ["Forza"],
          exs: sessione.length,
          sets: 0, kg: 0,
        };
      } else {
        // Base / VR Step 2 / IV: il numero di serie può ridursi nelle settimane ad alta %.
        // IV: il giorno di metà settimana (G3) è leggero — 1-3 serie a intensità ridotta.
        const isIVLight = variante === "vi" && giornoAllenamento === 2;
        const ivLight = durataSettimane === 3 ? OPERATOR_IV_LIGHT_3W : OPERATOR_IV_LIGHT_6W;
        const dayProg = isIVLight ? ivLight[settCiclo] : settProg;
        // Manipolazione facoltativa (solo Standard): serie ascendenti/discendenti per settimana.
        const manipPattern = state.manipSerie === "asc" ? OPERATOR_SERIE_ASC
          : state.manipSerie === "desc" ? OPERATOR_SERIE_DESC : null;
        const baseSerie = manipPattern ? manipPattern[(settCiclo - 1) % manipPattern.length] : numSerie;
        const actualSerie = dayProg.serieMax != null
          ? Math.min(baseSerie, dayProg.serieMax)
          : baseSerie;
        // Serie flessibili 3–5 di default (come Titano 2); con manipolazione il numero è fisso
        const rangeLabel = dayProg.rangeLabel || (manipPattern ? null : "3–5");
        const dayCluster = getClusterForDay(cluster, giornoAllenamento);

        const sessione = dayCluster.map(ex => {
          const tm = trainingMax[ex.lift] || 0;
          const load = calcLoad(ex.tipo, tm, dayProg.pct, bw);
          const kgStr = load !== null ? String(load) : "";
          const note = load !== null
            ? ex.tipo === "weighted_bodyweight"
              ? `+${load} kg zavorra · ${dayProg.pct}% di ${tm} kg totale`
              : `${load} kg · ${dayProg.pct}% di ${tm} kg`
            : "";

          return {
            nome: ex.nome,
            lift: ex.lift,
            tipo: "operator",
            recupero: "2'-5'",
            fromHybrid: true,
            serie: Array.from({ length: actualSerie }, () => ({
              _id: uid(),
              kg: kgStr,
              reps: String(dayProg.reps),
              tipo: "operator",
              eseguita: false,
              note,
            })),
          };
        });

        const varTag = variante === "av_step1" ? "/VR-1" : variante === "av_step2" ? "/VR-2" : variante === "vi" ? "/IV" : "";
        const dayTag = variante === "vi" ? (isIVLight ? " · Leggero" : " · Pesante") : "";
        const serieLabel = rangeLabel ? `${rangeLabel}×${dayProg.reps}` : `${actualSerie}×${dayProg.reps}`;
        sessions[dateStr] = {
          fromHybrid: true,
          tipoHybrid: "operator",
          titolo: `Titano 3${varTag} — Sett. ${sett} · ${serieLabel} @${dayProg.pct}%${dayTag}`,
          settimana: sett,
          giornoAllenamento,
          variante,
          prog: dayProg,
          numSerie: actualSerie,
          rangeLabel,
          cluster,
          trainingMax,
          sessione,
          groups: ["Forza"],
          exs: dayCluster.length,
          sets: 0,
          kg: 0,
        };
      }
    });
  }

  return sessions;
}
