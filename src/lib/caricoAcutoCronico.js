// ─── CARICO ACUTO SU CRONICO ──────────────────────────────────────────────────
// Confronta quanto hai fatto negli ultimi 7 giorni con la tua media settimanale
// delle ultime 4. Un rapporto vicino a 1 significa che stai facendo quanto il
// corpo è abituato a reggere; molto sopra significa che il carico è salito in
// fretta, ed è la situazione in cui gli infortuni da sovraccarico diventano più
// probabili.
//
// Onestà sul riferimento: le fasce qui sotto vengono dal lavoro di Gabbett sul
// rapporto acuto/cronico, che è stato criticato sul piano statistico e non va
// preso come una soglia clinica. Vale come guardrail — "questa settimana è molto
// più pesante del solito" — non come diagnosi.
import { giorniPrima } from "./dateKeys.js";

export const FASCE_CARICO = {
  scarico: 0.8,
  ottimale: 1.3,
  attenzione: 1.5,
};

// `valorePerGiorno` è una mappa { "YYYY-MM-DD": numero } — minuti, tonnellaggio,
// serie: qualunque grandezza che misuri il lavoro svolto.
export function caricoAcutoCronico(valorePerGiorno = {}, { todayKey, settimaneCroniche = 4 } = {}) {
  const inizioAcuto = giorniPrima(todayKey, 6);
  const inizioCronico = giorniPrima(todayKey, settimaneCroniche * 7 - 1);

  let acuto = 0, cronicoTotale = 0;
  for (const [data, valore] of Object.entries(valorePerGiorno)) {
    const v = Number(valore) || 0;
    if (v <= 0) continue;
    if (todayKey && data > todayKey) continue;
    if (data >= inizioCronico) cronicoTotale += v;
    if (data >= inizioAcuto) acuto += v;
  }

  const cronico = cronicoTotale / settimaneCroniche;   // media settimanale
  const rapporto = cronico > 0 ? Math.round((acuto / cronico) * 100) / 100 : null;

  return { acuto: Math.round(acuto), cronico: Math.round(cronico), rapporto, stato: statoCarico(rapporto) };
}

export function statoCarico(rapporto) {
  if (rapporto == null) return { id: "insufficiente", label: "servono 4 settimane di storico", colore: "#8B9199" };
  if (rapporto < FASCE_CARICO.scarico) return { id: "scarico", label: "settimana più leggera del solito", colore: "#58A6FF" };
  if (rapporto <= FASCE_CARICO.ottimale) return { id: "ottimale", label: "progressione sostenibile", colore: "#3FB950" };
  if (rapporto <= FASCE_CARICO.attenzione) return { id: "attenzione", label: "salita rapida: tieni d'occhio il recupero", colore: "#F0883E" };
  return { id: "rischio", label: "molto sopra la tua media: rischio di sovraccarico", colore: "#F85149" };
}

// Minuti di attività aerobica per giorno, pronti per la funzione qui sopra.
// Come nel riepilogo, le fonti sono tre: modulo Aerobica, corse registrate dentro
// un esercizio e sedute di endurance dei protocolli.
export function minutiCardioPerGiorno(cardioLog = {}, sessions = {}) {
  const out = {};
  const somma = (data, m) => { if (m > 0) out[data] = (out[data] || 0) + m; };

  for (const [data, lista] of Object.entries(cardioLog)) {
    let m = 0;
    for (const e of lista || []) m += (Number(e.durataMin) || 0) + (Number(e.durataSec) || 0) / 60;
    somma(data, m);
  }
  for (const [data, s] of Object.entries(sessions)) {
    let m = 0;
    for (const ex of s?.sessione || []) {
      if (ex.runData?.sec > 0) m += Number(ex.runData.sec) / 60;
    }
    if (s?.fromHybrid && s.tipoHybrid === "e" && s.logE?.minuti) m += Number(s.logE.minuti) || 0;
    somma(data, m);
  }
  return out;
}

// Tonnellaggio per giorno dalle sessioni di pesi (riscaldamenti esclusi: vedi
// serieAllenanti in statsIpertrofia).
export function volumePerGiorno(sessionsArr = []) {
  const out = {};
  for (const s of sessionsArr) {
    let v = 0;
    for (const ex of s.sessione || []) {
      for (const sr of ex.serie || []) {
        if (sr.sforzo === "warmup") continue;
        const kg = Number(sr.kg) || 0, reps = Number(sr.reps) || 0;
        if (kg > 0 && reps > 0) v += kg * reps;
      }
    }
    if (v > 0) out[s.date] = (out[s.date] || 0) + v;
  }
  return out;
}
