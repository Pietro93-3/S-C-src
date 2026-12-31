// ─── COSA SI SCRIVE SOTTO IL NOME DI UN ESERCIZIO ─────────────────────────────
// Un protocollo salva nel commento metodo, percentuale, massimale e recupero. A schermo
// ci sono già: nella riga sotto il nome, nel tasto "Max", nel recupero o nel riquadro del
// metodo. Qui resta una riga sola, più quello che ha scritto l'utente.
import { testoSerie } from "./metodi.js";

// Metodi con un riquadro proprio nella scheda: il commento lo ripeteva per intero
const CON_RIQUADRO = new Set(["percentuale_p3", "531", "percentuale_531", "evat", "pyr7", "wave6", "russianBear", "tsbo"]);
const SEMPRE = /^(RM:|Recupero:|Percentuale:|Serie:)/;
const DEL_METODO = /^(Metodo:|Percentuali |Allenamento \d|Settimana \d+:|Serie "\+"|Money set a RIR|Dopo il back-off|Base 70%|Recupero |Se non chiudi|1RM front squat)/;

export function testoEsercizio(ex) {
  const righe = String(ex?.commento || "").split("\n");
  if (!ex?.fromProtocol) return { riga: null, rec: ex?.rec || null, commento: ex?.commento || "" };
  const dopo = inizio => righe.find(r => r.startsWith(inizio))?.slice(inizio.length).trim() || null;
  const sd = ex.tipo === "percentuale_p3" && ex.settimaneData?.pct != null ? ex.settimaneData : null;
  return {
    riga: sd ? `${testoSerie(sd)}×${sd.reps} @ ${sd.pct}%` : dopo("Serie:")?.replace(/(\d)x(?=\d)/g, "$1×") || null,
    rec: ex.rec || sd?.rec || dopo("Recupero:"),
    commento: righe.filter(r => !SEMPRE.test(r.trim()) && !(CON_RIQUADRO.has(ex.tipo) && DEL_METODO.test(r.trim()))).join("\n").trim(),
  };
}
