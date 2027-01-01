// ─── CARICHI DI RIFERIMENTO ───────────────────────────────────────────────────
// Da cosa nascono i carichi che i metodi propongono. Fino a ieri nascevano dal
// 1RM del profilo: un numero inserito una volta in fase di configurazione e poi
// quasi mai aggiornato. Dopo qualche settimana di allenamento quel numero è
// vecchio — o troppo basso, e le serie escono facili, o troppo alto, e non si
// chiudono. I protocolli ibridi lo dicono esplicitamente: il riferimento è il
// carico degli ultimi 30 giorni di allenamento.
//
// Qui il riferimento è il miglior 1RM stimato con Epley sulle serie pesanti
// (≤ 6 ripetizioni: sopra, la stima si allontana) registrate negli ultimi 30
// giorni. Il 1RM del profilo resta come riserva per chi non ha ancora loggato
// nulla su quell'alzata — non come fonte primaria.
//
// Trazioni e dip zavorrate: nel diario si segna la ZAVORRA, ma la fatica la fa
// il sistema peso corporeo + zavorra. Il riferimento è quindi il TOTALE, ed è
// con quello che vanno confrontate le percentuali dei metodi.
import { epley, calcolaCaricoKg } from "./calc.js";
import { EXERCISE_CATEGORIES, isTimedExercise, groupOf } from "../data/exercises.jsx";
import { bodyweightAt } from "./weightedLifts.js";
import { oggiChiave, giorniPrima } from "./dateKeys.js";
import { serieSvolta } from "./serieSvolta.js";

export { serieSvolta };

export const GIORNI_RIFERIMENTO = 30;
export const REPS_MAX_STIMA = 6;

// Nome dell'esercizio nel diario → chiave del lift usata dai metodi.
const LIFT_DA_NOME = {
  "squat": "squat", "back squat": "squat",
  "panca piana": "bench", "panca": "bench", "bench press": "bench",
  "stacco da terra": "dead", "stacco": "dead",
  "deadlift": "dead",          // il nome della libreria: è la stessa alzata
  "trazioni zavorrate": "pullupZav",
  "dip zavorrate": "dipZav",
  "dip zavorrati": "dipZav",
  "military press": "military",
  "rematore bilanciere": "rematore",
  "rematore con bilanciere": "rematore",
};

// Lift in cui i kg segnati sono la zavorra e non il carico totale.
const LIFT_ZAVORRATI = new Set(["pullupZav", "dipZav"]);

// Campo del profilo che tiene il massimale dichiarato, per i soli lift dove il
// valore è non ambiguo: sugli zavorrati il profilo tiene la zavorra e il
// riferimento è il totale, quindi mescolarli darebbe numeri incoerenti.
export const CAMPO_PROFILO = {
  squat: "squat1rm", bench: "bench1rm", dead: "dead1rm", military: "military1rm",
};

// Il carico davvero spostato da una serie, o null se non si può sapere.
// Trazioni e dip: corpo di quel giorno più zavorra. Senza zavorra scritta è una
// serie a corpo libero, e vale come tale — ma solo se l'utente ha lasciato un
// segno: un esercizio appena aggiunto ha già 8 ripetizioni e il campo kg vuoto.
// Per il colore del riquadro nel diario: svolta, e con qualcosa dentro. Nelle sedute
// libere di una volta, senza segni, un campo kg vuoto vuol dire non compilata.
export function serieDaMostrareFatta(s, ex, sess) {
  if (!serieSvolta(s, ex, sess)) return false;
  if (Number(s.kg) > 0 || Number(s.sec) > 0) return true;
  return !!(s.ts || s.eseguita || s.sforzo || (s.rir !== "" && s.rir != null));
}

export function caricoSpostato(s, ex, sess, pesoAlGiorno) {
  const kg = Number(s.kg) || 0;
  if (!eZavorrato(ex.nome)) return kg > 0 ? kg : null;
  if (!(pesoAlGiorno > 0)) return null;
  if (kg > 0) return kg + pesoAlGiorno;
  return s.ts || s.eseguita || s.sforzo || (s.rir !== "" && s.rir != null) ? pesoAlGiorno : null;
}

// Un test dei massimali più basso del previsto, che l'utente ha scelto di usare
// (`riparti`): per quell'esercizio le serie dei giorni prima non contano più.
// → { [chiave]: "YYYY-MM-DD" }, l'ultimo fino a `oggi`
export function ripartenze(sessions = {}, oggi = oggiChiave()) {
  const out = {};
  for (const [data, sess] of Object.entries(sessions || {})) {
    if (data > oggi) continue;
    for (const ex of sess?.sessione || []) if (ex.riparti) { const k = chiaveEsercizio(ex.nome); if (!(out[k] > data)) out[k] = data; }
  }
  return out;
}

// Il massimale da un mucchio di serie { carico, reps, data }: la migliore fino a 6 ripetizioni.
// Ma 32,5 × 9 e poi 32,5 × 6 da stanco non vogliono dire che si è calati: se con almeno quel
// peso se ne sono fatte di più, vale quella. Null se di serie fino a 6 non ce n'è.
export function massimaleDaSerie(serie) {
  const piuForte = (m, s) => (!m || s.valore > m.valore ? s : m);
  const stime = serie.map(s => ({ ...s, valore: Math.round((epley(s.carico, s.reps) || 0) * 2) / 2 })).filter(s => s.valore > 0);
  const base = stime.filter(s => s.reps <= REPS_MAX_STIMA).reduce(piuForte, null);
  return base && stime.filter(s => s.reps > REPS_MAX_STIMA && s.reps <= REPS_MAX_INDICATIVA && s.carico >= base.carico).reduce(piuForte, base);
}

// Riferimenti ricavati dai log. Ritorna { [lift]: { valore, data } } con il
// migliore per ciascun lift e il giorno in cui è stato ottenuto.
export function riferimentiDaiLog(sessions = {}, { profile = {}, bwLog = null, giorni = GIORNI_RIFERIMENTO, todayKey } = {}) {
  const oggi = todayKey || oggiChiave();
  const dal = giorniPrima(oggi, giorni), daCapo = ripartenze(sessions, oggi);
  const serie = {}, out = {};
  for (const [data, sess] of Object.entries(sessions || {})) {
    if (data < dal || data > oggi) continue;
    const peso = bodyweightAt(bwLog, profile, data);
    for (const ex of sess?.sessione || []) {
      // Si va per nome esatto e non per ex.lift: le varianti del protocollo
      // ("Stacco deficit", "Panca con fermo") portano la stessa etichetta di lift
      // ma si fanno più leggere, e prenderle per riferimento abbasserebbe tutti i
      // carichi dei metodi.
      const lift = LIFT_DA_NOME[String(ex.nome || "").trim().toLowerCase()];
      if (!lift || data < daCapo[lift]) continue;
      for (const s of ex.serie || []) {
        const reps = Number(s.reps);
        if (!reps || !serieSvolta(s, ex, sess)) continue;
        (serie[lift] ||= []).push({ carico: caricoSpostato(s, ex, sess, peso), reps, data });
      }
    }
  }
  for (const [lift, lista] of Object.entries(serie)) {
    const m = massimaleDaSerie(lista);
    if (m) out[lift] = { valore: m.valore, data: m.data };
  }
  return out;
}

// La mappa completa che i metodi si aspettano: { squat: 140, bench: 100, ... }.
// Prima il riferimento recente, poi il massimale del profilo come riserva.
// Con `dettaglio: true` ogni voce diventa { valore, fonte, data } — serve alla
// UI per dire da dove arriva il numero invece di mostrarlo e basta.
export function carichiRiferimento(sessions = {}, profile = {}, { giorni = GIORNI_RIFERIMENTO, todayKey, dettaglio = false, bwLog = null } = {}) {
  const recenti = riferimentiDaiLog(sessions, { profile, bwLog, giorni, todayKey });
  const out = {};
  const lifts = new Set([...Object.keys(recenti), ...Object.keys(CAMPO_PROFILO)]);
  for (const lift of lifts) {
    const rec = recenti[lift];
    const daProfilo = Number(profile?.[CAMPO_PROFILO[lift]]) || 0;
    let voce = null;
    if (rec?.valore > 0) voce = { valore: rec.valore, fonte: "recente", data: rec.data };
    else if (daProfilo > 0) voce = { valore: daProfilo, fonte: "profilo", data: null };
    if (!voce) continue;
    out[lift] = dettaglio ? voce : voce.valore;
  }
  return out;
}

// Etichetta breve per la UI: "forma attuale" o "1RM profilo".
export function etichettaFonte(fonte) {
  if (fonte === "recente") return "forma attuale";
  if (fonte === "indicativo") return "stima indicativa";
  if (fonte === "storico") return "ultimo dato";
  return "1RM profilo";
}

// ─── TUTTI GLI ESERCIZI ───────────────────────────────────────────────────────
// Sopra ci sono i soli lift da cui nascono i carichi dei metodi. Qui la stessa
// domanda — "quanto valgo oggi su questo esercizio?" — per qualsiasi nome del
// diario, a uso del solo pannello informativo: i metodi non leggono da qui.
const PERCENTUALI = [100, 95, 90, 85, 80, 75, 70, 65];

// Su curl, alzate e macchine le serie da 6 non si fanno quasi mai. Fino a 12
// ripetizioni la stima si accetta, ma va dichiarata come indicativa.
export const REPS_MAX_INDICATIVA = 12;

const normNome = nome => String(nome || "").trim().toLowerCase();
export const chiaveEsercizio = nome => LIFT_DA_NOME[normNome(nome)] || normNome(nome);

// Trazioni e dip: i kg segnati sono zavorra anche quando il nome non lo dice.
// Fuori quelle con l'elastico (i kg sarebbero un aiuto) e i dip su panca, dove
// il peso corporeo sollevato è solo una parte.
export const eZavorrato = nome => {
  const n = normNome(nome);
  return LIFT_ZAVORRATI.has(LIFT_DA_NOME[n]) || (/^(trazioni|dip)\b/.test(n) && !/elastico|assistit|su panca/.test(n));
};

const CORPO_LIBERO = new Set(
  [...EXERCISE_CATEGORIES["Corpo libero"], ...EXERCISE_CATEGORIES["Calisthenics"]].map(normNome)
);

// L'alzata a cui si applicano i metodi tabellati. Il front squat ha un nome suo:
// Pyr7 e Wave6 ne derivano il massimale dallo squat.
export function liftDaNome(nome) {
  const n = normNome(nome);
  return n === "front squat" || n === "squat frontale" ? "frontSquat" : LIFT_DA_NOME[n] || null;
}

// La chiave con cui cercare il carico di un esercizio qualsiasi. Null per
// trazioni e dip che non siano le zavorrate: lì il riferimento è il totale e una
// percentuale scritta come kg da caricare sarebbe sbagliata.
export const chiaveCarico = nome => (liftDaNome(nome) || (eZavorrato(nome) ? null : chiaveEsercizio(nome)));

// Tutti i riferimenti in una mappa sola: gli esercizi qualsiasi dal diario, e
// sopra i fondamentali con la loro regola (30 giorni, poi profilo).
export function riferimentiTutti(sessions = {}, profile = {}, { todayKey, bwLog = null } = {}) {
  const out = {};
  for (const [k, v] of Object.entries(indiceEsercizi(sessions, { profile, bwLog, todayKey }))) {
    if (eZavorrato(k) && !LIFT_ZAVORRATI.has(k)) continue;
    out[k] = (v.recente || v.indicativo || v.storico).valore;
  }
  Object.assign(out, carichiRiferimento(sessions, profile, { todayKey, bwLog }));
  out.frontSquat = out["front squat"] || (out.squat ? Math.round(out.squat * 0.75 * 2) / 2 : 0);
  return out;
}

// Una passata sola sul diario: { [chiave]: { recente, indicativo, storico } }.
// `storico` è la migliore serie dell'ultima seduta utile fuori finestra.
export function indiceEsercizi(sessions = {}, { profile = {}, bwLog = null, giorni = GIORNI_RIFERIMENTO, todayKey } = {}) {
  const oggi = todayKey || oggiChiave();
  const dal = giorniPrima(oggi, giorni), daCapo = ripartenze(sessions, oggi);
  const out = {}, nelMese = {};
  for (const data of Object.keys(sessions || {}).sort()) {
    if (data > oggi) continue;
    const sess = sessions[data];
    const peso = bodyweightAt(bwLog, profile, data);
    for (const ex of sess?.sessione || []) {
      const k = chiaveEsercizio(ex.nome);
      if (data < daCapo[k]) continue;
      for (const s of ex.serie || []) {
        const reps = Number(s.reps);
        if (!(reps > 0) || reps > REPS_MAX_INDICATIVA || !serieSvolta(s, ex, sess)) continue;
        const valore = epley(caricoSpostato(s, ex, sess, peso), reps);
        if (!valore) continue;
        const voce = (out[k] ||= {});
        if (data >= dal) (nelMese[k] ||= []).push({ carico: caricoSpostato(s, ex, sess, peso), reps, data });
        const tipo = data < dal ? "storico" : reps <= REPS_MAX_STIMA ? "recente" : "indicativo";
        const prima = voce[tipo];
        // Fuori finestra vince la seduta più vicina a oggi, non il vecchio record.
        if (!prima || valore > prima.valore || (tipo === "storico" && data > prima.data)) {
          voce[tipo] = { valore, data };
        }
      }
    }
  }
  for (const [k, lista] of Object.entries(nelMese)) {
    const m = massimaleDaSerie(lista);
    if (m && m.valore > out[k].recente.valore) out[k].recente = { valore: m.valore, data: m.data };
  }
  return out;
}

// Cosa mostra il pannello per un esercizio:
//   null                 → niente pannello (a tempo, circuiti, corpo libero)
//   { manca: "peso" }    → zavorrato, ma senza peso corporeo non c'è un totale
//   { manca: "serie" }   → nessuna serie utile
//   { valore, fonte, data, zavorra, righe: [{ pct, rm, kg }] }
// `riferimenti` è la mappa con dettaglio dei metodi: sui fondamentali comanda
// lei, così il pannello e le tabelle dei metodi dicono lo stesso numero.
export function pannelloCarichi(ex, { riferimenti = {}, indice = {}, pesoCorporeo = 0 } = {}) {
  const nome = ex?.nome;
  if (!nome || isTimedExercise(nome)) return null;
  if (ex.hicData || ex.condData || ex.enduranceData || ex.seData || ex.wodData || ex.previsto) return null;
  if (groupOf(nome) === "Conditioning") return null;

  const zavorra = eZavorrato(nome);
  const libero = CORPO_LIBERO.has(normNome(nome));
  if (libero && !zavorra) return null;
  if (zavorra && !(pesoCorporeo > 0)) return libero ? null : { manca: "peso" };

  const k = chiaveEsercizio(nome);
  const v = indice[k] || {};
  let voce = riferimenti[k] || null;
  for (const fonte of ["recente", "indicativo", "storico"]) {
    if (!voce && v[fonte]) voce = { ...v[fonte], fonte };
  }
  if (!voce) return libero ? null : { manca: "serie" };

  const righe = PERCENTUALI.map(pct => {
    const tot = calcolaCaricoKg(voce.valore, pct);
    return {
      pct,
      // Epley al contrario: quante ripetizioni regge quella percentuale.
      rm: pct === 100 ? 1 : Math.round(30 * (100 / pct - 1)),
      kg: zavorra ? Math.max(0, Math.round((tot - pesoCorporeo) * 2) / 2) : tot,
    };
  });
  return { ...voce, zavorra, righe };
}
