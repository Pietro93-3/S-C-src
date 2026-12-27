// ─── CALCOLI PURI ─────────────────────────────────────────────────────────────
// Nessun React. Dipendenze: data/exercises.jsx (groupOf), data/protocols.js (PROTOCOLLI).

import { groupOf } from "../data/exercises.jsx";
import { serieFinisher } from "./finisher.js";
import { serieSvolta } from "./serieSvolta.js";
import { PROTOCOLLI } from "../data/protocols.js";

// conditioningScalingAdvice: stub per scaling RX/Scaled WOD.
export function conditioningScalingAdvice() { return { suggested: "rx", note: "" }; }

// Carico da percentuale del massimale, arrotondato a 0.5 kg (unità disco).
export function calcolaCaricoKg(massimaKg, pct) {
  const raw = (massimaKg * pct) / 100;
  return Math.round(raw * 2) / 2;
}

// Epley: stima 1RM da peso × reps effettive.
export function epley(kg, reps) {
  if (!kg || !reps || reps <= 0) return null;
  if (reps === 1) return kg;
  return Math.round(kg * (1 + reps / 30) * 2) / 2;
}

// Autoregolazione P2: aggiustamento carico dai reps della 3ª serie.
export function calcolaAutoregolazione(reps3aSerie, blocco) {
  const table = PROTOCOLLI["2"].autoregolazione[blocco] || [];
  const n = Number(reps3aSerie);
  if (!n || n < 0) return null;
  for (const row of table) {
    if (n >= row.min && n <= row.max) {
      const [lo, hi] = row.adj;
      const colore = lo > 0 ? "green" : lo < 0 ? "red" : "yellow";
      const label = lo > 0
        ? `+${lo} / +${hi} kg`
        : lo < 0
        ? `${lo} / ${hi} kg`
        : "Carico invariato";
      return { adj: row.adj, colore, label };
    }
  }
  return null;
}

// Ricalcola i totali di una sessione (serie completate, kg totali, gruppi coinvolti).
export function recalcSession(sess) {
  let sets = 0, kg = 0;
  const groups = new Set();
  if (!sess?.sessione) return sess;
  sess.sessione.forEach(ex => {
    let exLogged = false;
    ex.serie.forEach(s => {
      const hasLoad = s.kg != null && s.kg !== "" && s.reps != null && s.reps !== "";
      const hasReps = s.reps != null && s.reps !== "";
      const hasTime = s.sec != null && s.sec !== "";
      if (hasLoad) kg += (Number(s.kg) || 0) * (Number(s.reps) || 0);
      if (hasLoad || hasReps || hasTime) { sets++; exLogged = true; }
    });
    const fin = serieFinisher(ex);
    if (fin) for (const m of fin) { sets += m.serie.length; if (m.gruppo) groups.add(m.gruppo); }
    // Conta il gruppo muscolare SOLO se l'esercizio ha almeno una serie loggata.
    // Evita gonfiamento da esercizi pianificati ma non eseguiti.
    if (exLogged) {
      const g = groupOf(ex.nome); if (g) groups.add(g);
    }
    // I lavori di condizionamento non hanno serie da spuntare — un finisher di
    // addominali si esegue e basta — quindi la regola "solo se loggato" li
    // escluderebbe per sempre. Chi li aggiunge porta con sé il proprio gruppo
    // prevalente, e quello conta: prima una giornata di soli finisher risultava
    // senza gruppo, come se non avesse allenato nulla.
    if (ex.gruppo) groups.add(ex.gruppo);
  });
  return { ...sess, exs: sess.sessione.length, sets, kg: Math.round(kg), groups: [...groups] };
}

// Durata reale di una sessione in minuti (da timestamp delle serie).
export function sessionDurationMin(sess) {
  if (!sess?.sessione) return null;
  const ts = [];
  for (const ex of sess.sessione) for (const s of (ex.serie || [])) if (typeof s.ts === "number") ts.push(s.ts);
  if (ts.length < 2) return null;
  const min = Math.min(...ts), max = Math.max(...ts);
  const mins = Math.round((max - min) / 60000);
  return (mins >= 5 && mins <= 180) ? mins : null;
}

// Fascia di durata tipica dell'atleta (IQR 25–75 su storico sessioni).
export function habitualDurationBand(sessionsMap) {
  const durs = Object.values(sessionsMap || {})
    .map(s => sessionDurationMin(s)).filter(v => v != null).sort((a, b) => a - b);
  if (durs.length < 3) return null;
  const q = p => {
    const i = (durs.length - 1) * p;
    const lo = Math.floor(i), hi = Math.ceil(i);
    return Math.round(durs[lo] + (durs[hi] - durs[lo]) * (i - lo));
  };
  return { low: q(0.25), high: q(0.75) };
}

// Ultima volta che un esercizio è stato eseguito prima di una certa data: solo le
// serie svolte. Una seduta programmata e saltata ha già i carichi scritti, e finiva
// per suggerire come "ultima volta" pesi mai sollevati.
export function lastTimeForExercise(sessions, exName, beforeKey) {
  const keys = Object.keys(sessions || {})
    .filter(k => (!beforeKey || k < beforeKey) && sessions[k]?.sessione)
    .sort().reverse();
  for (const k of keys) {
    for (const ex of sessions[k].sessione) {
      if (ex.nome !== exName) continue;
      const serie = (ex.serie || []).filter(s => serieSvolta(s, ex, sessions[k])
        && (Number(s.kg) > 0 || Number(s.reps) > 0 || Number(s.sec) > 0));
      if (serie.length) return { date: k, serie };
    }
  }
  return null;
}
