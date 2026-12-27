// ─── STATISTICHE CARDIOVASCOLARI ──────────────────────────────────────────────
// Riferimento: le linee guida OMS 2020 chiedono 150–300 minuti a settimana di
// attività aerobica moderata, oppure 75–150 di attività intensa, o una
// combinazione equivalente — dove un minuto intenso vale due minuti moderati.
// Quello che nell'app è registrato come "facile" è lavoro di base (conversazione
// possibile): conta per il volume ma non per la soglia, così il conteggio non si
// gonfia da solo con le camminate.
//
// La seconda lettura è la distribuzione: nei praticanti di endurance il modello
// che regge nel tempo è polarizzato — la gran parte del tempo a bassa intensità
// e una quota minore ad alta, non un blocco unico a intensità media.
import { CARDIO_TYPES } from "../data/cardio.js";
import { minutiCardioPerGiorno } from "./caricoAcutoCronico.js";
import { giorniPrima, oggiChiave, giorniTra } from "./dateKeys.js";

export const LINEE_GUIDA = { moderatiMin: 150, moderatiMax: 300 };
export const QUOTA_FACILE_IDEALE = 0.8; // ~80% del tempo a bassa intensità

const LABEL_TIPO = Object.fromEntries(CARDIO_TYPES.map(t => [t.id, t.label]));

const minutiDi = (e) => (Number(e.durataMin) || 0) + (Number(e.durataSec) || 0) / 60;

// RIEPILOGO su una finestra di giorni: minuti per intensità, sessioni, km per tipo.
//
// Il lavoro aerobico nell'app arriva da tre strade, e vanno lette tutte e tre o
// il riepilogo dice "niente" a chi si è appena allenato:
//   1. il modulo Aerobica del diario            → cardioLog
//   2. il cardio registrato dentro un circuito   → sessione.runData
//   3. una seduta di endurance dei protocolli   → sessione.logE
// Dove manca l'intensità (sedute dei protocolli, corse delle versioni vecchie) contano nel volume totale e, non
// potendo sapere quanto fossero dure, restano fuori dal conteggio della soglia
// esattamente come il lavoro facile.
export function riepilogoCardio(cardioLog = {}, { giorni = 28, todayKey, sessions = {} } = {}) {
  const da = giorniPrima(todayKey, giorni - 1);
  const perIntensita = { facile: 0, moderata: 0, intensa: 0 };
  const perTipo = {};
  let sessioni = 0, minuti = 0, km = 0, minutiSenzaIntensita = 0;

  const nelPeriodo = (data) => data >= da && (!todayKey || data <= todayKey);
  const aggiungi = (tipo, m, d) => {
    perTipo[tipo] = perTipo[tipo] || { label: LABEL_TIPO[tipo] || tipo, minuti: 0, km: 0, sessioni: 0 };
    perTipo[tipo].minuti += m;
    perTipo[tipo].km += d;
    perTipo[tipo].sessioni++;
  };

  for (const [data, lista] of Object.entries(cardioLog)) {
    if (!nelPeriodo(data)) continue;
    for (const e of lista || []) {
      const m = minutiDi(e);
      if (m <= 0) continue;
      sessioni++;
      minuti += m;
      const inten = perIntensita[e.intensita] != null ? e.intensita : "moderata";
      perIntensita[inten] += m;
      const d = Number(e.distanzaKm) || 0;
      km += d;
      aggiungi(e.tipo || "altro", m, d);
    }
  }

  for (const [data, s] of Object.entries(sessions)) {
    if (!nelPeriodo(data)) continue;
    // Cardio registrato dentro un circuito del diario (CBI, CAI, endurance)
    for (const ex of s?.sessione || []) {
      const rd = ex.runData;
      const m = rd ? (Number(rd.sec) || 0) / 60 : 0;
      if (m <= 0) continue;
      sessioni++; minuti += m;
      if (perIntensita[rd.intensita] != null) perIntensita[rd.intensita] += m;
      else minutiSenzaIntensita += m;
      const d = Number(rd.km) || 0;
      km += d;
      aggiungi(rd.tipo || "corsa", m, d);
    }
    // Sedute di endurance dei protocolli ibridi
    if (s?.fromHybrid && s.tipoHybrid === "e" && s.logE) {
      const m = Number(s.logE.minuti) || 0;
      if (m > 0) {
        sessioni++; minuti += m; minutiSenzaIntensita += m;
        const d = Number(s.logE.km) || 0;
        km += d;
        aggiungi(s.logE.tipo || "altro", m, d);
      }
    }
  }

  const settimane = giorni / 7;
  const arrotonda = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v)]));
  for (const t of Object.values(perTipo)) {
    t.minuti = Math.round(t.minuti);
    t.km = Math.round(t.km * 10) / 10;
  }

  // Minuti "equivalenti moderati": un minuto intenso conta doppio, come nelle
  // linee guida. Il facile resta fuori dal conteggio della soglia.
  const equivalentiSettimana = Math.round((perIntensita.moderata + perIntensita.intensa * 2) / settimane);

  return {
    giorni,
    sessioni,
    minuti: Math.round(minuti),
    minutiSettimana: Math.round(minuti / settimane),
    minutiSenzaIntensita: Math.round(minutiSenzaIntensita),
    km: Math.round(km * 10) / 10,
    perIntensita: arrotonda(perIntensita),
    perTipo,
    equivalentiSettimana,
  };
}

// Come sta il volume settimanale rispetto alle linee guida.
//
// Il conteggio della soglia esclude il lavoro facile e quello senza intensità
// segnata, quindi può restare a zero anche con parecchia attività alle spalle:
// in quel caso dire "nessuna attività registrata" sarebbe falso. `riepilogo`
// serve a distinguere il non aver fatto niente dall'aver fatto solo lavoro che
// per le linee guida non conta.
export function statoLineeGuida(equivalentiSettimana, riepilogo = null) {
  const v = Number(equivalentiSettimana) || 0;
  if (v <= 0) {
    const minuti = Number(riepilogo?.minuti) || 0;
    if (minuti > 0) {
      return {
        id: "solo_leggero",
        label: riepilogo?.minutiSenzaIntensita >= minuti
          ? "attività senza intensità segnata: fuori dal conteggio"
          : "solo lavoro facile: sotto la soglia",
        colore: "#F0883E",
        pct: 0,
      };
    }
    return { id: "assente", label: "nessuna attività registrata", colore: "#5f5e5a", pct: 0 };
  }
  const pct = Math.min(100, Math.round((v / LINEE_GUIDA.moderatiMin) * 100));
  if (v < LINEE_GUIDA.moderatiMin) return { id: "sotto", label: "sotto il minimo consigliato", colore: "#F0883E", pct };
  if (v <= LINEE_GUIDA.moderatiMax) return { id: "in_linea", label: "in linea con le raccomandazioni", colore: "#3FB950", pct: 100 };
  return { id: "oltre", label: "oltre la fascia raccomandata", colore: "#58A6FF", pct: 100 };
}

// DISTRIBUZIONE DELLE INTENSITÀ: quota di tempo a bassa intensità sul totale.
export function distribuzioneIntensita(perIntensita = {}) {
  const facile = perIntensita.facile || 0;
  const moderata = perIntensita.moderata || 0;
  const intensa = perIntensita.intensa || 0;
  const totale = facile + moderata + intensa;
  if (totale <= 0) return { totale: 0, quotaFacile: 0, quotaAlta: 0, commento: null };
  const quotaFacile = Math.round((facile / totale) * 100);
  const quotaAlta = 100 - quotaFacile;
  let commento;
  if (quotaFacile >= 75) commento = "distribuzione polarizzata: la base è ampia";
  else if (quotaFacile >= 50) commento = "poco lavoro facile: la base aerobica cresce piano";
  else commento = "quasi tutto ad alta intensità: recupero a rischio";
  return { totale: Math.round(totale), quotaFacile, quotaAlta, commento };
}

// SERIE STORICA per settimana, dalla più vecchia alla più recente.
export function minutiPerSettimana(cardioLog = {}, { settimane = 8, todayKey, sessions = {} } = {}) {
  const out = [];
  const perGiorno = Object.entries(minutiCardioPerGiorno(cardioLog, sessions));
  for (let i = settimane - 1; i >= 0; i--) {
    const fine = giorniPrima(todayKey, i * 7);
    const inizio = giorniPrima(fine, 6);
    let minuti = 0;
    for (const [data, m] of perGiorno) if (data >= inizio && data <= fine) minuti += m;
    out.push({ fine, minuti: Math.round(minuti) });
  }
  return out;
}
