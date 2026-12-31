// ─── COSA SI SCRIVE SOTTO IL NOME DI UN ESERCIZIO ─────────────────────────────
// Un protocollo salva nel commento metodo, percentuale, massimale e recupero. A schermo
// ci sono già: nella riga sotto il nome, nel tasto "Max", nel recupero o nel riquadro del
// metodo. Qui resta una riga sola, più quello che ha scritto l'utente.
import { testoSerie } from "./metodi.js";

// Metodi con un riquadro proprio nella scheda: il commento lo ripeteva per intero
const CON_RIQUADRO = new Set(["percentuale_p3", "531", "percentuale_531", "evat", "pyr7", "wave6", "russianBear", "tsbo", "605"]);
const SEMPRE = /^(RM:|Recupero:|Percentuale:|Serie:)/;
const DEL_METODO = /^(Metodo:|Percentuali |Allenamento \d|Settimana \d+:|Serie "\+"|Money set a RIR|Dopo il back-off|Base 70%|Recupero |Se non chiudi|1RM front squat|Tutte le serie a cedimento)/;
// I carichi del 605 si ricalcolano dal 6RM di adesso: quelli scritti alla nascita possono essere vecchi
const DEL_605 = /^(6RM (di partenza|stimato):|−?\d)/;
// A.P.R.E.E. si porta dietro le istruzioni di ogni serie: stanno in "Come si fa", non in vista
const ISTRUZIONE = /^([_─]{3,}|\d+ª |• )/;

export function testoEsercizio(ex) {
  const righe = String(ex?.commento || "").split("\n");
  if (!ex?.fromProtocol) return { riga: null, rec: ex?.rec || null, commento: ex?.commento || "", istruzioni: [] };
  const dopo = inizio => righe.find(r => r.startsWith(inizio))?.slice(inizio.length).trim() || null;
  const sd = ex.tipo === "percentuale_p3" && ex.settimaneData?.pct != null ? ex.settimaneData : null;
  const apree = ex.tipo === "percentuale";
  return {
    istruzioni: apree ? righe.filter(r => ISTRUZIONE.test(r.trim()) && !/^[_─]{3,}/.test(r.trim())) : [],
    riga: sd ? `${testoSerie(sd)}×${sd.reps} @ ${sd.pct}%` : dopo("Serie:")?.replace(/(\d)x(?=\d)/g, "$1×") || null,
    rec: ex.rec || sd?.rec || dopo("Recupero:"),
    commento: righe.filter(r => !(apree && ISTRUZIONE.test(r.trim())) && !(ex.tipo === "605" && DEL_605.test(r.trim())) && !SEMPRE.test(r.trim()) && !(CON_RIQUADRO.has(ex.tipo) && DEL_METODO.test(r.trim()))).join("\n").trim(),
  };
}
