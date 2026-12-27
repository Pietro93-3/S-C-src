// ─── PROGRESS STATS ───────────────────────────────────────────────────────────
// Funzioni PURE che derivano tutte le statistiche della dashboard Progressi dai
// dati GIÀ presenti (pb_sessions, pb_saved_cycles, pb_profile). Nessun nuovo dato,
// nessuna modifica al database. Tutte le funzioni accettano i dati come argomenti
// e ritornano valori serializzabili — pensate per essere chiamate dentro useMemo.
import { epley, recalcSession } from "./calc.js";
import { serieSvolta } from "./carichiRiferimento.js";
import { oggiChiave, giorniPrima, giorniTra } from "./dateKeys.js";
import { liftOf } from "./liftOf.js";

const FUND = { squat: "squat1rm", bench: "bench1rm", dead: "dead1rm" };
const FUND_KEYS = ["squat", "bench", "dead"];

// Nome esercizio → lift fondamentale (per stimare 1RM dai log).

// Converte la mappa sessions in un array ordinato di { date:"YYYY-MM-DD", ts, sessione, kg, sets, groups }.
// Considera solo le sessioni con almeno una serie davvero allenata.
//
// "Allenata" non vuol dire "col bilanciere". La regola era il solo kg > 0, e
// buttava via ogni seduta a corpo libero: trazioni, piegamenti, dip, plank. Chi
// si allena così spariva da tutte le statistiche — comprese le serie per gruppo
// muscolare, dove braccia e addome sono proprio i gruppi che più spesso si
// allenano senza carico.
//
// Nei protocolli kg e ripetizioni sono già scritti prima di allenarsi: lì conta solo
// la serie con un segno di chi l'ha fatta (vedi serieSvolta). Prima bastavano i kg, e
// una seduta saltata alzava massimali e serie per muscolo.
const serieDaContare = sr => Number(sr.kg) > 0 || Number(sr.sec) > 0 || Number(sr.reps) > 0 || !!(sr.ts || sr.eseguita);

export function sessionsToArray(sessions = {}) {
  const result = [];
  for (const [date, s] of Object.entries(sessions)) {
    if (!Array.isArray(s?.sessione)) continue;

    if (s.fromHybrid) {
      // Sessioni ibride Fighter: includi solo se almeno una serie è spuntata (eseguita).
      // Filtra le serie: conta solo quelle con eseguita:true, così le serie
      // pre-calcolate non spuntate non inquinano mai le statistiche.
      const sesioneEseguita = s.sessione.map(ex => ({
        ...ex,
        serie: (ex.serie || []).filter(sr => !sr.daFare && (sr.eseguita || sr.ts)),
      })).filter(ex => ex.serie.length > 0 || ex.finisher?.fatti > 0);

      if (sesioneEseguita.length === 0) continue;
      if (!sesioneEseguita.some(ex => ex.finisher?.fatti > 0 || ex.serie.some(sr => Number(sr.kg) > 0))) continue;
      result.push({ date, ...s, sessione: sesioneEseguita });
    } else {
      let saltate = false;
      const sessione = s.sessione.map(ex => {
        if (!Array.isArray(ex.serie)) return ex;
        const serie = ex.serie.filter(sr => serieSvolta(sr, ex, s));
        if (serie.length === ex.serie.length) return ex;
        saltate = true;
        return { ...ex, serie };
      });
      // Un circuito di condizionamento non ha serie da spuntare: lo schema È il
      // lavoro. Senza questa seconda strada, una giornata di soli finisher
      // spariva dalle statistiche e l'addome risultava "mai allenato".
      const haCircuito = sessione.some(ex => ex.condData?.schema?.length);
      if (!haCircuito && !sessione.some(ex => Array.isArray(ex.serie) && ex.serie.some(serieDaContare))) continue;
      result.push({ date, ...(saltate ? recalcSession({ ...s, sessione }) : s) });
    }
  }
  return result.sort((a, b) => a.date.localeCompare(b.date));
}

// Miglior Epley stimato per ogni lift fondamentale, fino a una certa data (inclusa).
// Ritorna { squat, bench, dead } in kg (0 se nessun dato).
export function estimated1RMUpTo(sessionsArr, upToDate) {
  const best = { squat: 0, bench: 0, dead: 0 };
  for (const s of sessionsArr) {
    if (upToDate && s.date > upToDate) continue;
    for (const ex of s.sessione || []) {
      const lift = liftOf(ex.nome, ex.lift);
      if (!lift) continue;
      for (const set of ex.serie || []) {
        const e = epley(Number(set.kg), Number(set.reps));
        if (e && e > best[lift]) best[lift] = e;
      }
    }
  }
  return best;
}

// 1RM stimato RECENTE: miglior Epley negli ultimi N giorni, solo serie con ≤ maxReps reps.
// Ritorna { squat, bench, dead } arrotondati a 0.5 kg (0 = nessun dato nel periodo).
export function recentEstimated1RM(sessionsArr, days = 30, maxReps = 6, todayKey) {
  const today = todayKey || oggiChiave();
  const cutoffKey = giorniPrima(today, days);
  const best = { squat: 0, bench: 0, dead: 0 };
  for (const s of sessionsArr) {
    if (s.date < cutoffKey || s.date > today) continue;
    for (const ex of s.sessione || []) {
      const lift = liftOf(ex.nome, ex.lift);
      if (!lift) continue;
      for (const set of ex.serie || []) {
        const reps = Number(set.reps);
        if (!reps || reps > maxReps) continue;
        const e = epley(Number(set.kg), reps);
        if (e && e > best[lift]) best[lift] = Math.round(e * 2) / 2;
      }
    }
  }
  return best;
}

// HERO: totale powerlifting attuale + delta sugli ultimi N giorni + sparkline.
// totaleOggi usa i 1RM di profile (fonte di verità corrente); il delta confronta
// la miglior stima Epley dai log fino a oggi vs fino a (oggi - giorni).
export function heroTotals(sessionsArr, profile, giorni = 30, todayKey) {
  const today = todayKey || oggiChiave();
  const profTotal = FUND_KEYS.reduce((a, k) => a + (Number(profile?.[FUND[k]]) || 0), 0);

  // Stima dai log per il confronto temporale
  const estNow = estimated1RMUpTo(sessionsArr, today);
  const cutoffKey = giorniPrima(today, giorni);
  const estPast = estimated1RMUpTo(sessionsArr, cutoffKey);

  const estNowTotal = FUND_KEYS.reduce((a, k) => a + estNow[k], 0);
  const estPastTotal = FUND_KEYS.reduce((a, k) => a + estPast[k], 0);

  // Il totale "ufficiale" è quello del profilo se presente, altrimenti la stima dai log.
  const total = profTotal > 0 ? profTotal : estNowTotal;
  // Il delta è basato sulle stime dai log (le uniche con dimensione temporale).
  const delta = estPastTotal > 0 ? Math.round(estNowTotal - estPastTotal) : (estNowTotal > 0 ? Math.round(estNowTotal) : 0);

  // Sparkline: totale Epley stimato cumulativo a ogni sessione (max progressivo).
  const spark = [];
  const running = { squat: 0, bench: 0, dead: 0 };
  for (const s of sessionsArr) {
    for (const ex of s.sessione || []) {
      const lift = liftOf(ex.nome, ex.lift);
      if (!lift) continue;
      for (const set of ex.serie || []) {
        const e = epley(Number(set.kg), Number(set.reps));
        if (e && e > running[lift]) running[lift] = e;
      }
    }
    spark.push(running.squat + running.bench + running.dead);
  }

  return { total, delta, estNowTotal: Math.round(estNowTotal), spark, hasData: profTotal > 0 || sessionsArr.length > 0 };
}

// COSTANZA: streak giorni consecutivi (fino a oggi/ieri) + media sessioni/settimana ult. 30g.
export function consistency(sessionsArr, todayKey) {
  if (!sessionsArr.length) return { streak: 0, perWeek: 0, totalSessions: 0 };
  const today = todayKey || oggiChiave();
  const dates = new Set(sessionsArr.map(s => s.date));

  // Streak: parte da oggi (o ieri se oggi non allenato) e conta a ritroso giorni con sessione.
  let streak = 0;
  let cur = today;
  // tolleranza: se oggi non allenato ma ieri sì, lo streak vale ancora (parte da ieri)
  if (!dates.has(cur)) cur = giorniPrima(cur, 1);
  while (dates.has(cur)) {
    streak++;
    cur = giorniPrima(cur, 1);
  }

  const avgForDays = (days) => {
    const ck = giorniPrima(today, days);
    const n = sessionsArr.filter(s => s.date > ck && s.date <= today).length;
    return Math.round((n / days * 7) * 10) / 10;
  };
  const perWeek30 = avgForDays(30);
  const perWeek365 = avgForDays(365);

  const first = sessionsArr[0]?.date;
  const totalDays = first ? Math.max(1, giorniTra(first, today)) : 1;
  const perWeekAll = Math.round((sessionsArr.length / totalDays * 7) * 10) / 10;

  return { streak, perWeek30, perWeek365, perWeekAll, totalSessions: sessionsArr.length };
}

// EVOLUZIONE 1RM: serie temporale dei massimali stimati (running max) per il grafico.
// Ritorna [{ date, squat, bench, dead }] filtrabile per periodo a valle.
export function rmTimeline(sessionsArr) {
  const points = [];
  const running = { squat: 0, bench: 0, dead: 0 };
  for (const s of sessionsArr) {
    let changed = false;
    for (const ex of s.sessione || []) {
      const lift = liftOf(ex.nome, ex.lift);
      if (!lift) continue;
      for (const set of ex.serie || []) {
        const e = epley(Number(set.kg), Number(set.reps));
        if (e && e > running[lift]) { running[lift] = e; changed = true; }
      }
    }
    // Un punto per giorno-sessione (anche se non cambia, per continuità del grafico)
    points.push({ date: s.date, squat: running.squat, bench: running.bench, dead: running.dead, changed });
  }
  return points;
}

// Filtra la timeline per finestra temporale (giorni; null = tutto).
export function filterTimeline(timeline, giorni, todayKey) {
  if (!giorni) return timeline;
  const today = todayKey || oggiChiave();
  const cutoffKey = giorniPrima(today, giorni);
  return timeline.filter(p => p.date >= cutoffKey);
}

// CRESCITA / STALLO: per ogni esercizio calcola il trend dell'Epley nel tempo.
// "in crescita" = miglioramento % positivo recente; "stallo" = nessun nuovo PR da N settimane.
export function trendByExercise(sessionsArr, todayKey, stallWeeks = 3) {
  const today = todayKey || oggiChiave();
  const perEx = {}; // nome → [{date, best}]
  for (const s of sessionsArr) {
    for (const ex of s.sessione || []) {
      if (!ex.nome) continue;
      let best = 0;
      for (const set of ex.serie || []) {
        const e = epley(Number(set.kg), Number(set.reps));
        if (e && e > best) best = e;
      }
      if (best > 0) (perEx[ex.nome] ||= []).push({ date: s.date, best });
    }
  }

  const growing = [], stalling = [];
  for (const [nome, hist] of Object.entries(perEx)) {
    if (hist.length < 2) continue; // serve almeno 2 punti per un trend
    const first = hist[0].best;
    const peak = Math.max(...hist.map(h => h.best));
    const peakEntry = hist.find(h => h.best === peak);
    const growthPct = first > 0 ? Math.round(((peak - first) / first) * 100) : 0;

    // Settimane dall'ultimo PR
    const weeksSincePeak = Math.floor(giorniTra(peakEntry.date, today) / 7);

    if (growthPct >= 1 && weeksSincePeak < stallWeeks) {
      growing.push({ nome, growthPct, current: Math.round(peak) });
    } else if (weeksSincePeak >= stallWeeks) {
      stalling.push({ nome, weeks: weeksSincePeak, current: Math.round(peak) });
    }
  }

  growing.sort((a, b) => b.growthPct - a.growthPct);
  stalling.sort((a, b) => b.weeks - a.weeks);
  return { growing: growing.slice(0, 5), stalling: stalling.slice(0, 5) };
}

// HEATMAP: mappa data → numero allenamenti (per intensità colore). Stile GitHub.
export function heatmapData(sessionsArr) {
  const map = {};
  for (const d of sessionsArr) {
    const setCount = (d.sessione || []).reduce(
      (acc, ex) => acc + (ex.serie || []).filter(s => Number(s.kg) > 0).length, 0
    );
    if (setCount > 0) map[d.date] = setCount;
  }
  return map;
}

// RECORD PERSONALI: timeline dei PR (quando un esercizio supera il suo massimo storico).
export function personalRecords(sessionsArr, limit = 8) {
  const best = {}; // nome → miglior epley finora
  const prs = [];
  for (const s of sessionsArr) {
    for (const ex of s.sessione || []) {
      if (!ex.nome) continue;
      for (const set of ex.serie || []) {
        const e = epley(Number(set.kg), Number(set.reps));
        if (e && e > (best[ex.nome] || 0)) {
          const prev = best[ex.nome] || 0;
          best[ex.nome] = e;
          // Registra come PR solo se migliora un valore precedente (non il primissimo log)
          if (prev > 0) prs.push({ nome: ex.nome, value: Math.round(e), date: s.date, gain: Math.round(e - prev) });
        }
      }
    }
  }
  return prs.sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit);
}

// STATISTICHE AGGREGATE: volume totale, volume mese, carico medio, n. allenamenti, n. serie, frequenza gruppi.
export function aggregateStats(sessionsArr, todayKey) {
  const today = todayKey || oggiChiave();
  const monthPrefix = today.slice(0, 7); // "YYYY-MM"

  let volTotal = 0, volMonth = 0, setsTotal = 0, setsWithLoad = 0;
  const groupFreq = {};

  for (const s of sessionsArr) {
    for (const g of s.groups || []) groupFreq[g] = (groupFreq[g] || 0) + 1;
    for (const ex of s.sessione || []) {
      for (const set of ex.serie || []) {
        const kg = Number(set.kg), reps = Number(set.reps);
        if (kg > 0 && reps > 0) {
          const v = kg * reps;
          volTotal += v;
          setsWithLoad++;
          if (s.date.startsWith(monthPrefix)) volMonth += v;
        }
        setsTotal++;
      }
    }
  }

  const avgLoad = setsWithLoad > 0 ? Math.round(volTotal / setsWithLoad) : 0;
  const monthSessions = sessionsArr.filter(s => s.date.startsWith(monthPrefix)).length;

  return {
    volTotal: Math.round(volTotal),
    volMonth: Math.round(volMonth),
    avgLoad,
    sessions: sessionsArr.length,
    monthSessions,
    sets: setsTotal,
    groupFreq,
  };
}

// STATISTICHE HIC / SE: conta sessioni, durata, tipo per condizionamento e circuiti.
export function conditioningStats(sessions, todayKey) {
  const today = todayKey || oggiChiave();
  const hic = { sessioni: 0, perCategoria: {} };
  const se = { sessioni: 0, circuiti: 0 };
  for (const [date, s] of Object.entries(sessions || {})) {
    if (date > today) continue;
    if (s?.fromHybrid && s.tipoHybrid === "hic") {
      hic.sessioni++;
      const cat = s.hicCategoria || s.prog?.categoria || "Altro";
      hic.perCategoria[cat] = (hic.perCategoria[cat] || 0) + 1;
    }
    if (s?.fromHybrid && s.tipoHybrid === "se") {
      se.sessioni++;
      const nCirc = (s.sessione || []).length;
      se.circuiti += nCirc;
    }
    if (s?.hicLogged) {
      hic.sessioni++;
      const cat = s.hicCategoria || "Libero";
      hic.perCategoria[cat] = (hic.perCategoria[cat] || 0) + 1;
    }
    if (s?.seLogged) {
      se.sessioni++;
    }
  }
  return { hic, se };
}

// STORICO PER ESERCIZIO: per ogni esercizio, timeline di best Epley + miglior serie grezza.
export function exerciseHistory(sessionsArr) {
  const perEx = {};
  for (const s of sessionsArr) {
    for (const ex of s.sessione || []) {
      if (!ex.nome) continue;
      let bestE = 0, bestKg = 0, bestReps = 0;
      for (const set of ex.serie || []) {
        const kg = Number(set.kg), reps = Number(set.reps);
        if (!kg || !reps) continue;
        const e = epley(kg, reps);
        if (e > bestE) { bestE = e; bestKg = kg; bestReps = reps; }
      }
      if (bestE > 0) {
        if (!perEx[ex.nome]) perEx[ex.nome] = { points: [], peak: { est: 0, kg: 0, reps: 0 }, count: 0 };
        perEx[ex.nome].points.push({ date: s.date, est: Math.round(bestE), kg: bestKg, reps: bestReps });
        perEx[ex.nome].count++;
        if (bestE > perEx[ex.nome].peak.est) perEx[ex.nome].peak = { est: Math.round(bestE), kg: bestKg, reps: bestReps };
      }
    }
  }
  return Object.entries(perEx)
    .filter(([, v]) => v.count >= 2)
    .sort((a, b) => b[1].count - a[1].count)
    .map(([nome, v]) => ({ nome, ...v }));
}

// BEST SET PER RANGE DI RIPETIZIONI: per i Big 3, miglior peso a 1, 3, 5, 10 reps.
export function bestByRepRange(sessionsArr) {
  const ranges = [1, 3, 5, 10];
  const lifts = {};
  for (const s of sessionsArr) {
    for (const ex of s.sessione || []) {
      if (!ex.nome) continue;
      const lift = liftOf(ex.nome, ex.lift);
      if (!lift) continue;
      if (!lifts[lift]) lifts[lift] = {};
      for (const set of ex.serie || []) {
        const kg = Number(set.kg), reps = Number(set.reps);
        if (!kg || !reps) continue;
        for (const r of ranges) {
          if (reps >= r && kg > (lifts[lift][r] || 0)) lifts[lift][r] = kg;
        }
      }
    }
  }
  return lifts;
}

// TIMELINE CONDIZIONAMENTO: conteggio mensile HIC / SE / E + km e minuti corsa per mese.
export function conditioningTimeline(sessions, todayKey) {
  const today = todayKey || oggiChiave();
  const byMonth = {};
  for (const [date, s] of Object.entries(sessions || {})) {
    if (date > today || !s) continue;
    const month = date.slice(0, 7);
    if (!byMonth[month]) byMonth[month] = { hic: 0, se: 0, e: 0, km: 0, minuti: 0 };
    const m = byMonth[month];
    if (s.fromHybrid && s.tipoHybrid === "hic") m.hic++;
    if (s.hicLogged) m.hic++;
    if (s.fromHybrid && s.tipoHybrid === "se") m.se++;
    if (s.seLogged) m.se++;
    if (s.fromHybrid && s.tipoHybrid === "e") {
      m.e++;
      const log = s.logE;
      if (log?.km) m.km += Number(log.km);
      if (log?.minuti) m.minuti += Number(log.minuti);
    }
  }
  return Object.entries(byMonth)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([month, v]) => ({ month, ...v }));
}

// TIMELINE BW vs FORZA RELATIVA: punti allineati per grafico dual-axis.
export function bwVsStrengthTimeline(bwLog, sessionsArr, todayKey) {
  const today = todayKey || oggiChiave();
  const cutoffKey = giorniPrima(today, 180);

  const bwPoints = Object.entries(bwLog || {})
    .filter(([d, v]) => d >= cutoffKey && d <= today && Number(v?.kg) > 0)
    .map(([d, v]) => ({ date: d, kg: Number(v.kg) }))
    .sort((a, b) => a.date.localeCompare(b.date));
  if (bwPoints.length < 2) return null;

  const bwAt = (date) => {
    let last = null;
    for (const p of bwPoints) { if (p.date <= date) last = p.kg; else break; }
    return last || bwPoints[0]?.kg;
  };

  const runMax = { squat: 0, bench: 0, dead: 0 };
  const strengthPoints = [];
  for (const s of sessionsArr) {
    if (s.date < cutoffKey || s.date > today) continue;
    let changed = false;
    for (const ex of s.sessione || []) {
      const lift = liftOf(ex.nome, ex.lift);
      if (!lift) continue;
      for (const set of ex.serie || []) {
        const kg = Number(set.kg), reps = Number(set.reps);
        if (!kg || !reps) continue;
        const e = epley(kg, reps);
        if (e > runMax[lift]) { runMax[lift] = e; changed = true; }
      }
    }
    if (changed) {
      const bw = bwAt(s.date);
      const total = (runMax.squat + runMax.bench + runMax.dead) / bw;
      strengthPoints.push({ date: s.date, total: Math.round(total * 100) / 100, bw });
    }
  }

  return { bwPoints, strengthPoints };
}

// % COMPLETAMENTO: sessioni loggate / sessioni protocollo pianificate fino a oggi.
export function completionRate(sessions, todayKey) {
  const today = todayKey || oggiChiave();
  let planned = 0, done = 0;
  for (const [date, s] of Object.entries(sessions || {})) {
    if (date > today) continue;
    if (s?.fromProtocol) {
      planned++;
      if (Array.isArray(s.sessione) && s.sessione.some(ex => ex.serie?.some(set => Number(set.kg) > 0))) done++;
    }
  }
  return { planned, done, pct: planned > 0 ? Math.round((done / planned) * 100) : 0 };
}
