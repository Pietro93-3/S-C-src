// ─── DIAGNOSI DELLA FASE ──────────────────────────────────────────────────────
// "Il peso è fermo": la domanda vera non è se correggere, ma COSA correggere.
// Tre cause producono lo stesso peso fermo e vogliono risposte opposte:
//
//   1. Non stai mangiando quello che il piano dice. La correzione non è togliere
//      calorie a un piano che non stai seguendo — è seguirlo. Questo controllo
//      viene per primo apposta: senza, il consiglio successivo è costruito su un
//      numero che non descrive quello che hai fatto.
//   2. Sei in deficit da tanto. Dopo mesi il metabolismo si adatta e la fame e
//      la fatica salgono: tagliare ancora peggiora tutto. La risposta è una
//      pausa a mantenimento (diet break), non meno cibo.
//   3. Aderenza buona, poco tempo in deficit, peso comunque fermo: qui sì, il
//      bilancio è sbagliato e le calorie vanno riviste.
//
// Riferimenti: la letteratura sulle diete intermittenti (studio MATADOR, e le
// rassegne sull'adattamento metabolico) mostra che pause a mantenimento di 1-2
// settimane ogni 6-12 di deficit preservano meglio metabolismo e massa magra.
// Le soglie qui sotto stanno in quella fascia, non sono numeri esatti di natura.
import { giorniPrima } from "./dateKeys.js";
import { totaliVoci } from "./nutrizione.js";

export const SETT_STALLO = 3;            // settimane di peso fermo perché sia uno stallo
export const SETT_DEFICIT_LUNGO = 8;     // oltre, la pausa va considerata
export const SETT_DEFICIT_MOLTO_LUNGO = 12;
export const SCARTO_ADERENZA = 0.08;     // 8% di scostamento medio dal bersaglio
export const MIN_GIORNI_REGISTRATI = 8;  // sotto, non si giudica l'aderenza

// Media delle calorie registrate negli ultimi N giorni, con quanti giorni
// risultano davvero compilati: senza quel secondo numero una media su tre giorni
// sembrerebbe autorevole quanto una su trenta.
export function aderenzaKcal({ foodLog = {}, obiettivo, oggiKey, giorni = 28 }) {
  const da = giorniPrima(oggiKey, giorni - 1);
  let somma = 0, registrati = 0;
  for (const [data, voci] of Object.entries(foodLog)) {
    if (data < da || data > oggiKey) continue;
    const tot = totaliVoci(voci || []);
    if (tot.kcal > 0) { somma += tot.kcal; registrati++; }
  }
  if (!registrati) return { registrati: 0, media: null, scarto: null, giorni };
  const media = Math.round(somma / registrati);
  const scarto = obiettivo > 0 ? (media - obiettivo) / obiettivo : null;
  return { registrati, media, scarto, giorni };
}

// Ritorna al massimo una diagnosi: quella che conta adesso. Mostrarne tre
// insieme significherebbe lasciare a chi legge il lavoro di capire quale
// seguire — che è esattamente il lavoro che dovrebbe fare l'app.
export function diagnosiFase({ calcolo, prog, foodLog = {}, obiettivoKcal, oggiKey }) {
  if (!calcolo?.fase || !prog?.pronto || prog.trendKgSett == null) return null;

  const tipo = calcolo.fase.tipo;                       // "deficit" | "surplus" | "mantenimento"
  const settimane = prog.settimane;
  const trend = prog.trendKgSett;
  const [min, max] = calcolo.trendKgSett || [null, null];
  const ader = aderenzaKcal({ foodLog, obiettivo: obiettivoKcal, oggiKey });

  // Il peso è fermo se l'andamento è vicino a zero rispetto a quanto la fase
  // chiede: in massa 0,05 kg/sett è fermo, in definizione anche -0,05 lo è.
  const fermoDaDavvero = Math.abs(trend) < 0.1;
  const sottoAtteso = min != null && (tipo === "deficit" ? trend > max : trend < min);

  // ── 1. Aderenza: si guarda prima di toccare i numeri ──
  if (ader.registrati >= MIN_GIORNI_REGISTRATI && ader.scarto != null && Math.abs(ader.scarto) > SCARTO_ADERENZA
      && (fermoDaDavvero || sottoAtteso)) {
    const inEccesso = ader.scarto > 0;
    return {
      id: "aderenza",
      gravita: "attenzione",
      titolo: inEccesso ? "Stai mangiando più del bersaglio" : "Stai mangiando meno del bersaglio",
      testo: `Negli ultimi ${ader.giorni} giorni la media registrata è ${ader.media} kcal contro un obiettivo di ${obiettivoKcal}: `
        + `${inEccesso ? "+" : ""}${Math.round(ader.scarto * 100)}%. `
        + (inEccesso
          ? "Prima di cambiare il piano conviene seguirlo: il bersaglio potrebbe essere già quello giusto."
          : "Mangiare meno del previsto non accelera i risultati e rende la fase più difficile da sostenere."),
      azione: null,
      dati: { media: ader.media, registrati: ader.registrati },
    };
  }

  // ── 2. Deficit lungo: la pausa prima del taglio ──
  if (tipo === "deficit" && settimane >= SETT_DEFICIT_LUNGO) {
    const moltoLungo = settimane >= SETT_DEFICIT_MOLTO_LUNGO;
    const conStallo = fermoDaDavvero && settimane >= SETT_STALLO;
    return {
      id: "diet_break",
      gravita: moltoLungo || conStallo ? "consigliata" : "possibile",
      titolo: conStallo
        ? `Peso fermo dopo ${settimane} settimane di deficit`
        : `Sei in definizione da ${settimane} settimane`,
      testo: (conStallo
        ? "Un peso che non scende dopo mesi di deficit raramente si sblocca togliendo altre calorie: il corpo si è adattato, e la fame e la fatica sono già alte. "
        : "Oltre le 8-12 settimane di deficit continuo l'adattamento metabolico e la stanchezza pesano più del taglio calorico. ")
        + "Una o due settimane a mantenimento (diet break) restituiscono margine, e la definizione riparte meglio dopo.",
      azione: { fase: "dietbreak", etichetta: "Passa a diet break" },
      dati: { settimane },
    };
  }

  // ── 3. Stallo vero: aderenza in ordine, poco tempo in deficit ──
  if (fermoDaDavvero && settimane >= SETT_STALLO) {
    const inDeficit = tipo === "deficit";
    return {
      id: "stallo",
      gravita: "attenzione",
      titolo: `Peso fermo da ${settimane} settimane`,
      testo: inDeficit
        ? "L'aderenza regge e il deficit è ancora giovane: il bilancio è semplicemente troppo vicino al mantenimento. "
          + "Si corregge con un taglio contenuto o con più attività quotidiana, non con tagli drastici."
        : tipo === "surplus"
          ? "In massa un peso fermo significa che il surplus non c'è: quello che mangi copre quello che spendi."
          : "A mantenimento un peso fermo è il risultato atteso: nessuna correzione serve.",
      azione: tipo === "mantenimento" ? null : { aggiusta: true, etichetta: "Vedi la correzione consigliata" },
      dati: { settimane, trend },
    };
  }

  // ── 4. Fase più lunga del consigliato, senza stallo ──
  const maxSett = calcolo.durataSett?.[1];
  if (maxSett && settimane > maxSett && tipo !== "mantenimento") {
    return {
      id: "durata",
      gravita: "possibile",
      titolo: `${settimane} settimane: oltre la durata consigliata`,
      testo: `Questa fase è pensata per ${calcolo.durataSett[0]}-${maxSett} settimane. `
        + (tipo === "deficit"
          ? "Continuare oltre conviene solo se aderenza, allenamenti e recupero reggono ancora."
          : "Un surplus troppo lungo accumula grasso che poi va tolto: valuta una fase di mantenimento."),
      azione: null,
      dati: { settimane, maxSett },
    };
  }

  return null;
}
