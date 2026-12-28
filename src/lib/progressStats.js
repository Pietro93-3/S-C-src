// ─── PROGRESS STATS ───────────────────────────────────────────────────────────
// Funzioni PURE che derivano tutte le statistiche della dashboard Progressi dai
// dati GIÀ presenti (pb_sessions, pb_saved_cycles, pb_profile). Nessun nuovo dato,
// nessuna modifica al database. Tutte le funzioni accettano i dati come argomenti
// e ritornano valori serializzabili — pensate per essere chiamate dentro useMemo.
import { epley, recalcSession } from "./calc.js";
import { serieSvolta } from "./carichiRiferimento.js";
import { oggiChiave, giorniPrima, giorniTra } from "./dateKeys.js";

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
      const sessione = s.sessione.map(ex => {
        if (!Array.isArray(ex.serie)) return ex;
        const serie = ex.serie.filter(sr => serieSvolta(sr, ex, s));
        if (serie.length === ex.serie.length) return ex;
        return { ...ex, serie };
      });
      // Un circuito di condizionamento non ha serie da spuntare: lo schema È il
      // lavoro. Senza questa seconda strada, una giornata di soli finisher
      // spariva dalle statistiche e l'addome risultava "mai allenato".
      const haCircuito = sessione.some(ex => ex.condData?.schema?.length);
      if (!haCircuito && !sessione.some(ex => Array.isArray(ex.serie) && ex.serie.some(serieDaContare))) continue;
      // Sempre ricontati: spuntare le serie di un protocollo non aggiorna i kg salvati
      result.push({ date, ...recalcSession({ ...s, sessione }) });
    }
  }
  return result.sort((a, b) => a.date.localeCompare(b.date));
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

