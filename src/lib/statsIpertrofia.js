// ─── STATISTICHE IPERTROFIA ───────────────────────────────────────────────────
// L'ipertrofia non si misura col peso sul bilanciere ma col lavoro accumulato da
// ciascun muscolo. La grandezza che conta è il numero di SERIE ALLENANTI per
// gruppo muscolare per settimana: la letteratura (Schoenfeld, Krieger e le
// meta-analisi successive) trova crescita già intorno alle 10 serie settimanali
// e benefici che continuano fino a circa 20, con rendimenti calanti oltre.
// Sotto le 6 il segnale è di mantenimento più che di crescita.
//
// Il tonnellaggio (kg × ripetizioni) resta utile come misura del carico totale,
// ma da solo confronta male gruppi diversi: le gambe muovono numeri molto più
// grandi delle braccia senza per questo essere allenate meglio.
import { groupOf } from "../data/exercises.jsx";
import { giorniPrima, oggiChiave, giorniTra } from "./dateKeys.js";
import { serieFinisher } from "./finisher.js";
import { gruppiSecondari, QUOTA_INDIRETTA } from "./gruppiSecondari.js";

export const SOGLIE_SERIE = { mantenimento: 6, minimo: 10, massimo: 20 };

export const GRUPPI_LABEL = {
  Legs: "Gambe", Chest: "Petto", Back: "Schiena",
  Shoulders: "Spalle", Arms: "Braccia", Core: "Addome",
};

// Una serie conta come "allenante" se ha ripetizioni registrate e NON è un
// riscaldamento: gli avvicinamenti al carico di lavoro non producono stimolo, e
// contarli gonfia il totale di due o tre serie per esercizio. Il carico invece
// non è obbligatorio: i piegamenti allenano il petto anche senza kg.
export function serieAllenanti(ex) {
  return (ex.serie || []).filter(s => Number(s.reps) > 0 && s.sforzo !== "warmup");
}

// Serie portate vicino al cedimento: sono quelle che guidano davvero la crescita.
// Due strade per riconoscerle, entrambe già compilabili nel diario — il RIR
// numerico (≤ 2 reps in riserva) o il pallino dello sforzo su "Difficile".
export const RIR_VICINO_CEDIMENTO = 2;

export function eDura(serie) {
  const rir = serie.rir;
  if (rir !== "" && rir != null && Number.isFinite(Number(rir))) {
    return Number(rir) <= RIR_VICINO_CEDIMENTO;
  }
  return serie.sforzo === "hard";
}

// SERIE E VOLUME PER GRUPPO in una finestra di N settimane, riportati a settimana.
//
// La FREQUENZA è riportata accanto alle serie perché le due cose insieme dicono
// quello che nessuna delle due dice da sola: la sintesi proteica torna al livello
// di partenza dopo 48-72 ore, quindi 12 serie in una seduta sola stimolano meno
// di 12 serie divise in due. A parità di volume, distribuire conviene.
// Il conteggio è FRAZIONARIO: una serie vale 1 per il gruppo bersaglio e 0,5 per
// quelli che lavorano indirettamente (vedi gruppiSecondari). Contare tutto su un
// gruppo solo faceva risultare braccia e spalle sotto la soglia anche a chi
// spinge e tira tre volte a settimana, perché panca e trazioni finivano
// interamente su petto e schiena.
export function serieSettimanaliPerGruppo(sessionsArr = [], { settimane = 4, todayKey } = {}) {
  const da = giorniPrima(todayKey, settimane * 7 - 1);
  const out = {};
  for (const g of Object.keys(GRUPPI_LABEL)) {
    out[g] = { serie: 0, serieSettimana: 0, serieDure: 0, serieDureSettimana: 0,
               dirette: 0, indirette: 0, diretteSettimana: 0, indiretteSettimana: 0,
               finisher: 0, finisherSettimana: 0,
               volume: 0, esercizi: [], giorni: [], frequenza: 0, caricoMedio: 0,
               sommaCarichi: 0, serieConCarico: 0 };
  }
  for (const s of sessionsArr) {
    if (s.date < da) continue;
    if (todayKey && s.date > todayKey) continue;
    for (const ex of s.sessione || []) {
      // Finisher con i giri segnati: ogni movimento porta le sue serie al suo
      // gruppo. Restano contate anche a parte: sono serie leggere, e mescolarle
      // senza dirlo farebbe sembrare l'addome allenato come con i carichi.
      const fin = serieFinisher(ex);
      if (fin) {
        for (const m of fin) {
          const o = out[m.gruppo];
          if (!o || !m.serie.length) continue;
          o.serie += m.serie.length;
          o.dirette += m.serie.length;
          o.finisher += m.serie.length;
          if (!o.esercizi.includes(m.nome)) o.esercizi.push(m.nome);
          if (!o.giorni.includes(s.date)) o.giorni.push(s.date);
        }
        continue;
      }

      // groupOf e non la mappa secca: riconosce anche i nomi liberi (quelli scritti
      // a mano e quelli dei WOD) e toglie i suffissi di tecnica — "Panca (Rest pause)"
      // con la mappa secca non trovava nessun gruppo e spariva dal conteggio.
      // Il nome prima, il gruppo salvato sulla voce come riserva: i circuiti di
      // condizionamento hanno nomi propri ("AB TRIAD") che nessuna mappa
      // riconosce, ma portano già scritto il gruppo che allenano.
      const g = groupOf(ex.nome) || ex.gruppo || null;
      let serie = serieAllenanti(ex);
      let dure = serie.filter(eDura).length;

      // Circuito senza serie registrate: si conta un giro dello schema, una
      // riga per movimento. È una stima per difetto — i giri veri sono 3-5 e
      // non sono scritti da nessuna parte — ma zero era la risposta sbagliata.
      if (!serie.length && ex.condData?.schema?.length) {
        const movimenti = ex.condData.schema.filter(r => !/ripeter|round|giri/i.test(r));
        if (movimenti.length) serie = movimenti.map(() => ({ reps: 1 }));
        dure = 0; // nessun modo di sapere quanto vicino al cedimento: non si inventa
      }
      if (!serie.length) continue;

      // Bersaglio: serie piene, volume e carichi.
      if (g && out[g]) {
        out[g].serie += serie.length;
        out[g].dirette += serie.length;
        out[g].serieDure += dure;
        for (const sr of serie) {
          const kg = Number(sr.kg) || 0, reps = Number(sr.reps) || 0;
          if (kg > 0 && reps > 0) out[g].volume += kg * reps;
          // Il carico medio è la media dei kg sul bilanciere, non il volume diviso
          // le serie: serve a rispondere a "sto alzando più pesante?", che è una
          // domanda diversa da "sto lavorando di più".
          if (kg > 0) { out[g].sommaCarichi += kg; out[g].serieConCarico++; }
        }
        if (!out[g].esercizi.includes(ex.nome)) out[g].esercizi.push(ex.nome);
        if (!out[g].giorni.includes(s.date)) out[g].giorni.push(s.date);
      }

      // Gruppi coinvolti indirettamente: mezza serie ciascuno. Non entrano nel
      // volume né nel carico medio, che restano misure del lavoro diretto.
      for (const sec of gruppiSecondari(ex.nome, g)) {
        if (!out[sec]) continue;
        out[sec].serie += serie.length * QUOTA_INDIRETTA;
        out[sec].indirette += serie.length * QUOTA_INDIRETTA;
        out[sec].serieDure += dure * QUOTA_INDIRETTA;
        if (!out[sec].giorni.includes(s.date)) out[sec].giorni.push(s.date);
      }
    }
  }
  for (const g of Object.keys(out)) {
    const o = out[g];
    o.diretteSettimana = Math.round((o.dirette / settimane) * 10) / 10;
    o.indiretteSettimana = Math.round((o.indirette / settimane) * 10) / 10;
    o.finisherSettimana = Math.round((o.finisher / settimane) * 10) / 10;
    o.serie = Math.round(o.serie * 10) / 10;
    o.indirette = Math.round(o.indirette * 10) / 10;
    o.serieDure = Math.round(o.serieDure * 10) / 10;
    o.serieSettimana = Math.round((o.serie / settimane) * 10) / 10;
    o.serieDureSettimana = Math.round((o.serieDure / settimane) * 10) / 10;
    o.frequenza = Math.round((o.giorni.length / settimane) * 10) / 10;
    o.caricoMedio = o.serieConCarico > 0 ? Math.round(o.sommaCarichi / o.serieConCarico) : 0;
    o.volume = Math.round(o.volume);
  }
  return out;
}

// Come leggere la frequenza settimanale di un gruppo.
export function statoFrequenza(frequenza) {
  const f = Number(frequenza) || 0;
  if (f <= 0) return { id: "assente", label: "mai" };
  if (f < 1.5) return { id: "singola", label: "1 volta a settimana" };
  if (f < 2.5) return { id: "doppia", label: "2 volte a settimana" };
  return { id: "alta", label: `${Math.round(f)} volte a settimana` };
}

// Come leggere il numero di serie settimanali di un gruppo.
export function statoGruppo(serieSettimana) {
  const v = Number(serieSettimana) || 0;
  if (v <= 0) return { id: "assente", label: "non allenato", colore: "#5f5e5a" };
  if (v < SOGLIE_SERIE.mantenimento) return { id: "scarso", label: "sotto il mantenimento", colore: "#F85149" };
  if (v < SOGLIE_SERIE.minimo) return { id: "mantenimento", label: "mantieni, non cresci", colore: "#F0883E" };
  if (v <= SOGLIE_SERIE.massimo) return { id: "ottimale", label: "zona di crescita", colore: "#3FB950" };
  return { id: "eccesso", label: "oltre la zona utile", colore: "#F0883E" };
}

// VERDETTO della scheda: la frase che riassume cosa dicono le barre, così il
// lavoro di sintesi non ricade ogni volta su chi guarda.
export function verdettoIpertrofia(gruppi = {}) {
  const voci = Object.entries(gruppi).map(([id, g]) => ({ id, ...g }));
  const allenati = voci.filter(g => g.serie > 0);
  if (!allenati.length) return null;

  const sotto = allenati.filter(g => g.serieSettimana < SOGLIE_SERIE.minimo).map(g => GRUPPI_LABEL[g.id]);
  const mai = voci.filter(g => g.serie === 0).map(g => GRUPPI_LABEL[g.id]);
  const unaVolta = allenati.filter(g => g.frequenza > 0 && g.frequenza < 1.5).map(g => GRUPPI_LABEL[g.id]);

  const elenco = (arr) => arr.length === 1 ? arr[0]
    : `${arr.slice(0, -1).join(", ")} e ${arr[arr.length - 1]}`;

  let principale;
  if (sotto.length === 0) principale = "Tutti i gruppi allenati sono nella zona di crescita.";
  else if (sotto.length === allenati.length) principale = "Nessun gruppo raggiunge la soglia di crescita.";
  else principale = `${elenco(sotto)} ${sotto.length === 1 ? "è" : "sono"} sotto la soglia di crescita.`;

  const note = [];
  if (unaVolta.length) note.push(`${elenco(unaVolta)} solo una volta a settimana.`);
  if (mai.length) note.push(`${elenco(mai)} mai ${mai.length === 1 ? "allenato" : "allenati"}.`);

  return { principale, secondaria: note.join(" ") || null };
}

// DISTRIBUZIONE PER FASCIA DI RIPETIZIONI.
// 1-5 costruisce forza, 6-12 è la fascia più studiata per l'ipertrofia, 13+ lavora
// sulla resistenza. Tutte e tre fanno crescere se portate vicino al cedimento: la
// distribuzione serve a vedere su cosa stai spendendo davvero le serie.
export function distribuzioneRipetizioni(sessionsArr = [], { giorni = 28, todayKey } = {}) {
  const da = giorniPrima(todayKey, giorni - 1);
  const out = { forza: 0, ipertrofia: 0, resistenza: 0, totale: 0 };
  for (const s of sessionsArr) {
    if (s.date < da) continue;
    if (todayKey && s.date > todayKey) continue;
    for (const ex of s.sessione || []) {
      for (const sr of ex.serie || []) {
        const reps = Number(sr.reps) || 0;
        if (reps <= 0) continue;
        out.totale++;
        if (reps <= 5) out.forza++;
        else if (reps <= 12) out.ipertrofia++;
        else out.resistenza++;
      }
    }
  }
  return out;
}

// CONFRONTO FRA DUE BLOCCHI DI 4 SETTIMANE: sto aumentando il lavoro o calando?
// Il sovraccarico progressivo è la condizione della crescita, e su un mese si
// legge meglio che su una singola seduta.
export function confrontoBlocchi(sessionsArr = [], { settimane = 4, todayKey } = {}) {
  const recente = serieSettimanaliPerGruppo(sessionsArr, { settimane, todayKey });
  const finePrec = giorniPrima(todayKey, settimane * 7);
  const precedente = serieSettimanaliPerGruppo(sessionsArr, { settimane, todayKey: finePrec });

  const somma = (o, campo) => Object.values(o).reduce((t, g) => t + g[campo], 0);
  const volOra = somma(recente, "volume"), volPrima = somma(precedente, "volume");
  const serieOra = somma(recente, "serie"), seriePrima = somma(precedente, "serie");

  const variazione = (ora, prima) => prima > 0 ? Math.round(((ora - prima) / prima) * 100) : (ora > 0 ? 100 : 0);

  return {
    recente, precedente,
    volume: { ora: volOra, prima: volPrima, variazione: variazione(volOra, volPrima) },
    serie: { ora: serieOra, prima: seriePrima, variazione: variazione(serieOra, seriePrima) },
  };
}
