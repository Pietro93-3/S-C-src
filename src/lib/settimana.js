// ─── LA SETTIMANA ─────────────────────────────────────────────────────────────
// Tutte le altre statistiche guardano 4 settimane o 90 giorni, che è giusto per
// capire una tendenza ma inutile per decidere cosa fare domani. La settimana è
// l'unità in cui si programma: quante sedute, quanto lavoro davvero allenante,
// quanto aerobico, e quanti giorni il corpo ha avuto per recuperare.
//
// I giorni di riposo sono contati come giorni SENZA alcuna attività registrata:
// né pesi né aerobica. Servono a leggere il carico acuto/cronico con la lente
// giusta — un rapporto alto con due giorni pieni di stacco è un'altra cosa
// rispetto allo stesso rapporto con sette giorni consecutivi di lavoro.
import { giorniPrima, oggiChiave } from "./dateKeys.js";
import { serieAllenanti, eDura } from "./statsIpertrofia.js";
import { minutiCardioPerGiorno } from "./caricoAcutoCronico.js";

function conta(sessArr, minutiGiorno, da, a) {
  let sedutePesi = 0, seduteCardio = 0, serie = 0, serieDure = 0, minutiCardio = 0;
  const attivi = new Set();

  for (const s of sessArr) {
    if (s.date < da || s.date > a) continue;
    let serieGiorno = 0;
    for (const ex of s.sessione || []) {
      const set = serieAllenanti(ex);
      serieGiorno += set.length;
      serieDure += set.filter(eDura).length;
    }
    if (serieGiorno > 0) { sedutePesi++; serie += serieGiorno; attivi.add(s.date); }
  }
  for (const [data, minuti] of Object.entries(minutiGiorno)) {
    if (data < da || data > a) continue;
    if (minuti > 0) { seduteCardio++; minutiCardio += minuti; attivi.add(data); }
  }

  return {
    // Anche l'aerobica è una seduta: chi fa scheda al mattino e 30' di corsa alla
    // sera si è allenato due volte, e un conteggio che ne mostra una sola è
    // semplicemente sbagliato. I giorni attivi restano una cosa diversa — quel
    // giorno è uno solo, ed è quello che conta per il recupero.
    sedute: sedutePesi + seduteCardio,
    sedutePesi,
    seduteCardio,
    serie,
    serieDure,
    minutiCardio: Math.round(minutiCardio),
    giorniAttivi: attivi.size,
    giorniRiposo: 7 - attivi.size,
  };
}

export function riepilogoSettimana({ sessArr = [], cardioLog = {}, sessions = {}, todayKey } = {}) {
  const oggi = todayKey || oggiChiave();
  const minutiGiorno = minutiCardioPerGiorno(cardioLog, sessions);

  const questa = conta(sessArr, minutiGiorno, giorniPrima(oggi, 6), oggi);
  const scorsa = conta(sessArr, minutiGiorno, giorniPrima(oggi, 13), giorniPrima(oggi, 7));

  return { questa, scorsa, delta: {
    sedute: questa.sedute - scorsa.sedute,
    serieDure: questa.serieDure - scorsa.serieDure,
    minutiCardio: questa.minutiCardio - scorsa.minutiCardio,
  } };
}

// Come leggere i giorni senza allenamento della settimana.
export function statoRiposo(giorniRiposo, sedute) {
  if (sedute === 0) return { id: "fermo", label: "settimana ferma", colore: "#5f5e5a" };
  if (giorniRiposo === 0) return { id: "nessuno", label: "nessun giorno di stacco", colore: "#F0883E" };
  if (giorniRiposo <= 3) return { id: "buono", label: `${giorniRiposo} ${giorniRiposo === 1 ? "giorno" : "giorni"} di stacco`, colore: "#3FB950" };
  return { id: "molti", label: `${giorniRiposo} giorni di stacco`, colore: "#58A6FF" };
}
