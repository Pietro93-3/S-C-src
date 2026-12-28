// ─── AVANZAMENTO DI UN PROTOCOLLO ─────────────────────────────────────────────
// Quanto manca alla fine. Finora la percentuale si leggeva sul calendario, e
// nella forma peggiore possibile: (settimana − 1) / totale. Nella prima settimana
// faceva 0% comunque, anche a sedute finite — chi aveva appena chiuso quattro
// allenamenti si vedeva dire che non aveva ancora cominciato.
//
// Qui la percentuale è quella delle SEDUTE: quante ne hai fatte sulle quante il
// protocollo ne ha messe in calendario. È l'unico numero che si muove quando ti
// alleni, che è esattamente quando deve muoversi. La settimana resta accanto,
// perché dice un'altra cosa — a che punto del programma sei, non quanto lavoro
// hai messo dentro.
//
// Il calendario torna utile solo come riserva: se il protocollo non ha (ancora)
// sessioni piazzate, si ripiega sui giorni trascorsi sulla durata prevista.
import { oggiChiave, giorniTra } from "./dateKeys.js";

// Quando una giornata conta come allenata.
//
// Il punto delicato: i protocolli PRECOMPILANO kg e ripetizioni. Guardare se ci
// sono dei numeri, come fa il calendario, vuol dire contare come fatta anche una
// seduta saltata — ed è il modo più rapido per costruire una barra che mente.
// Il segno affidabile è che ci abbia messo mano l'utente: `ts` viene timbrato
// dallo store a ogni valore scritto a mano, `eseguita` è la spunta delle sedute
// ibride. In assenza di entrambi valgono i segni di giornata (cardio, test,
// condizionamento) e, per le sole sessioni NON generate da un protocollo, i
// numeri stessi: lì nessuno li ha precompilati, li ha scritti chi si è allenato.
export function sedutaFatta(sess) {
  if (!sess) return false;
  if (sess.testCompletato || sess.loggato || sess.notaLibera || sess.seLogged) return true;
  if (sess.logE?.km || sess.logE?.minuti) return true;
  if (sess.condLog?.length || sess.serieLog?.length) return true;

  const generata = !!(sess.fromProtocol || sess.fromHybrid || sess.tipoHybrid);
  return (sess.sessione || []).some(ex => {
    if (ex.finisher?.fatti > 0 || ex.fatto) return true; // `fatto`: circuito con un risultato
    if (ex.runData?.sec || ex.runData?.minuti || ex.enduranceData?.minuti) return true;
    return (ex.serie || []).some(s => {
      if (s.daFare) return false;
      if (s.ts || s.eseguita) return true;
      if (s.sforzo || (s.rir !== "" && s.rir != null)) return true;
      if (generata) return false;
      return Number(s.kg) > 0 || Number(s.reps) > 0 || Number(s.sec) > 0;
    });
  });
}

// Una seduta su cui l'utente ha messo mano, anche solo preparandola per un giorno
// futuro (`daFare`, vedi updateSet): non si cancella né si riscrive da soli.
export function sedutaToccata(sess) {
  return sedutaFatta(sess) || !!sess?.sessione?.some(ex => (ex.serie || []).some(s => s.daFare));
}

// → { fatte, pianificate, pct, ultima, fonte }
// `appartiene(sess, dataChiave)` decide quali giornate sono di questo protocollo.
export function progressoProtocollo(sessions = {}, { appartiene, startDate, tot, todayKey } = {}) {
  const oggi = todayKey || oggiChiave();
  let fatte = 0, pianificate = 0, ultima = null;

  if (typeof appartiene === "function") {
    for (const [data, sess] of Object.entries(sessions || {})) {
      if (!appartiene(sess, data)) continue;
      pianificate++;
      if (data <= oggi && sedutaFatta(sess)) {
        fatte++;
        if (!ultima || data > ultima) ultima = data;
      }
    }
  }

  if (pianificate > 0) {
    return { fatte, pianificate, pct: Math.round((fatte / pianificate) * 100), ultima, fonte: "sedute" };
  }

  // Nessuna sessione in calendario: resta il tempo trascorso, che almeno non
  // resta inchiodato a zero per tutta la prima settimana.
  const giorniTot = (Number(tot) || 0) * 7;
  if (!startDate || giorniTot <= 0) return { fatte: 0, pianificate: 0, pct: 0, ultima: null, fonte: "nessuna" };
  const trascorsi = Math.max(0, giorniTra(startDate, oggi));
  return {
    fatte: 0, pianificate: 0, ultima: null, fonte: "giorni",
    pct: Math.min(100, Math.round((trascorsi / giorniTot) * 100)),
  };
}

// ── Quali giornate appartengono a quale protocollo ───────────────────────────

// "oggi", "ieri", "3 giorni fa" — l'ultima seduta detta se il protocollo è vivo.
export function quandoUltima(data, todayKey) {
  if (!data) return null;
  const g = giorniTra(data, todayKey || oggiChiave());
  if (g <= 0) return "oggi";
  if (g === 1) return "ieri";
  if (g < 7) return `${g} giorni fa`;
  const sett = Math.floor(g / 7);
  return sett === 1 ? "una settimana fa" : `${sett} settimane fa`;
}

// Un protocollo senza sedute da più di due settimane è fermo, qualunque cosa
// dica la barra: dirlo è più utile che lasciare la percentuale a spiegarlo.
export const GIORNI_ABBANDONO = 14;

export function statoProtocollo({ sospeso, ultima, pct, todayKey }) {
  if (sospeso) return { id: "sospeso", label: "In pausa", colore: "#F0883E" };
  if (pct >= 100) return { id: "completo", label: "Completato", colore: "#3FB950" };
  if (ultima && giorniTra(ultima, todayKey || oggiChiave()) > GIORNI_ABBANDONO) {
    return { id: "fermo", label: "Fermo", colore: "#8B9199" };
  }
  return { id: "attivo", label: "Attivo", colore: "#3FB950" };
}

// In che settimana si è: quella della prima seduta ancora da fare. Dal calendario
// e non dalla data di inizio, che non sa niente di pause e sedute spostate.
export function settimanaCorrente(sessions = {}, stato, todayKey) {
  if (!stato) return null;
  if (stato.sospeso) return (stato.settimanaRipresa || 0) + 1;
  const oggi = todayKey || oggiChiave();
  const sue = Object.keys(sessions).filter(k => sessions[k]?.protocolloId === stato.protocolloId && k >= (stato.inizio || stato.startDate || "")).sort();
  const k = sue.find(x => x >= oggi && !(x === oggi && sedutaFatta(sessions[x]))) || sue.at(-1);
  return k ? (Number(sessions[k].settimana) || 0) + 1 : (stato.settimanaRipresa || 0) + 1;
}
