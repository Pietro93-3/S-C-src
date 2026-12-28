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
    (ex.serie || []).forEach(s => {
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
      const g = ex.condData?.mio ? null : groupOf(ex.nome); if (g) groups.add(g);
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

// I totali di quello che si è fatto davvero. Finché non si è segnato niente (o il giorno
// deve ancora arrivare) valgono quelli in programma. Non si leggono da sess.kg: spuntando
// le serie di un protocollo, che ha già i carichi scritti, quel numero restava a zero.
export function totaliSeduta(sess, futuro = false) {
  const fatte = recalcSession({ ...sess, sessione: (sess?.sessione || []).map(ex => ({ ...ex, serie: (ex.serie || []).filter(s => serieSvolta(s, ex, sess)) })) });
  if (futuro || !fatte.sets) return recalcSession({ ...sess, sessione: sess?.sessione || [] });
  // Un esercizio saltato non si conta; un circuito, che serie non ne ha, sì
  return { ...fatte, exs: fatte.sessione.filter((ex, i) => ex.serie.length || !sess.sessione[i].serie?.length).length };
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
