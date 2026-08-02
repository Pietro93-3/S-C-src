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
import { epley } from "./calc.js";
import { oggiChiave, giorniPrima } from "./dateKeys.js";

export const GIORNI_RIFERIMENTO = 30;
export const REPS_MAX_STIMA = 6;

// Nome dell'esercizio nel diario → chiave del lift usata dai metodi.
export const LIFT_DA_NOME = {
  "squat": "squat",
  "panca piana": "bench",
  "stacco da terra": "dead",
  "trazioni zavorrate": "pullupZav",
  "dip zavorrate": "dipZav",
  "dip zavorrati": "dipZav",
  "military press": "military",
  "rematore bilanciere": "rematore",
  "rematore con bilanciere": "rematore",
};

// Lift in cui i kg segnati sono la zavorra e non il carico totale.
export const LIFT_ZAVORRATI = new Set(["pullupZav", "dipZav"]);

// Campo del profilo che tiene il massimale dichiarato, per i soli lift dove il
// valore è non ambiguo: sugli zavorrati il profilo tiene la zavorra e il
// riferimento è il totale, quindi mescolarli darebbe numeri incoerenti.
export const CAMPO_PROFILO = {
  squat: "squat1rm", bench: "bench1rm", dead: "dead1rm", military: "military1rm",
};

// Riferimenti ricavati dai log. Ritorna { [lift]: { valore, data } } con il
// migliore per ciascun lift e il giorno in cui è stato ottenuto.
export function riferimentiDaiLog(sessions = {}, { pesoCorporeo = 0, giorni = GIORNI_RIFERIMENTO, todayKey } = {}) {
  const oggi = todayKey || oggiChiave();
  const dal = giorniPrima(oggi, giorni);
  const out = {};
  for (const [data, sess] of Object.entries(sessions || {})) {
    if (data < dal || data > oggi) continue;
    for (const ex of sess?.sessione || []) {
      // Si va per nome esatto e non per ex.lift: le varianti del protocollo
      // ("Stacco deficit", "Panca con fermo") portano la stessa etichetta di lift
      // ma si fanno più leggere, e prenderle per riferimento abbasserebbe tutti i
      // carichi dei metodi.
      const lift = LIFT_DA_NOME[String(ex.nome || "").trim().toLowerCase()];
      if (!lift) continue;
      for (const s of ex.serie || []) {
        const reps = Number(s.reps);
        let kg = Number(s.kg);
        if (!reps || reps > REPS_MAX_STIMA || !kg) continue;
        if (LIFT_ZAVORRATI.has(lift) && pesoCorporeo > 0) kg += pesoCorporeo;
        const stima = epley(kg, reps);
        if (!stima) continue;
        const val = Math.round(stima * 2) / 2;
        if (!out[lift] || val > out[lift].valore) out[lift] = { valore: val, data };
      }
    }
  }
  return out;
}

// La mappa completa che i metodi si aspettano: { squat: 140, bench: 100, ... }.
// Prima il riferimento recente, poi il massimale del profilo come riserva.
// Con `dettaglio: true` ogni voce diventa { valore, fonte, data } — serve alla
// UI per dire da dove arriva il numero invece di mostrarlo e basta.
export function carichiRiferimento(sessions = {}, profile = {}, { giorni = GIORNI_RIFERIMENTO, todayKey, dettaglio = false } = {}) {
  const bw = Number(profile?.weight) || 0;
  const recenti = riferimentiDaiLog(sessions, { pesoCorporeo: bw, giorni, todayKey });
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
  return fonte === "recente" ? "forma attuale" : "1RM profilo";
}
