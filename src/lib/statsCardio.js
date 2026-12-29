// ─── STATISTICHE CARDIOVASCOLARI ──────────────────────────────────────────────
// Riferimento: le linee guida OMS 2020 chiedono 150–300 minuti a settimana di
// attività aerobica moderata, oppure 75–150 di attività intensa, o una
// combinazione equivalente — dove un minuto intenso vale due minuti moderati.
// "Facile" qui è il ritmo facile di chi si allena (Zona 2, si parla ma non si canta):
// per l'OMS è già attività moderata, quindi vale un minuto per un minuto. Resta fuori
// solo la camminata facile, che per l'OMS è attività leggera.
//
// La seconda lettura è la distribuzione: nei praticanti di endurance il modello
// che regge nel tempo è polarizzato — la gran parte del tempo a bassa intensità
// e una quota minore ad alta, non un blocco unico a intensità media.
import { CARDIO_TYPES } from "../data/cardio.js";
import { minutiCardioPerGiorno } from "./caricoAcutoCronico.js";
import { giorniPrima, lunediDi } from "./dateKeys.js";

export const LINEE_GUIDA = { moderatiMin: 150, moderatiMax: 300 };

const LABEL_TIPO = Object.fromEntries(CARDIO_TYPES.map(t => [t.id, t.label]));

const leggera = (tipo, intensita) => tipo === "camminata" && intensita === "facile";

const minutiDi = (e) => (Number(e.durataMin) || 0) + (Number(e.durataSec) || 0) / 60;

// RIEPILOGO su una finestra di giorni (o da `dal` a todayKey): minuti per intensità, sessioni, km per tipo.
//
// Il lavoro aerobico nell'app arriva da tre strade, e vanno lette tutte e tre o
// il riepilogo dice "niente" a chi si è appena allenato:
//   1. il modulo Aerobica del diario            → cardioLog
//   2. il cardio registrato dentro un circuito   → sessione.runData
//   3. una seduta di endurance dei protocolli   → sessione.logE
// Dove manca l'intensità (sedute dei protocolli, corse delle versioni vecchie) contano nel volume totale e, non
// potendo sapere quanto fossero dure, restano fuori dal conteggio della soglia.
export function riepilogoCardio(cardioLog = {}, { giorni = 28, dal, todayKey, sessions = {} } = {}) {
  const da = dal || giorniPrima(todayKey, giorni - 1);
  const perIntensita = { facile: 0, moderata: 0, intensa: 0 };
  const perTipo = {};
  let sessioni = 0, minuti = 0, km = 0, minutiSenzaIntensita = 0, leggeri = 0;

  const nelPeriodo = (data) => data >= da && (!todayKey || data <= todayKey);
  const aggiungi = (tipo, m, d, salita = 0) => {
    perTipo[tipo] = perTipo[tipo] || { label: LABEL_TIPO[tipo] || tipo, minuti: 0, km: 0, sessioni: 0 };
    perTipo[tipo].minuti += m;
    perTipo[tipo].km += d;
    if (salita > 0) perTipo[tipo].dislivello = (perTipo[tipo].dislivello || 0) + salita;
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
      if (leggera(e.tipo, inten)) leggeri += m;
      const d = Number(e.distanzaKm) || 0;
      km += d;
      aggiungi(e.tipo || "altro", m, d, Number(e.dislivello) || 0);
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
      if (leggera(rd.tipo, rd.intensita)) leggeri += m;
      const d = Number(rd.km) || 0;
      km += d;
      aggiungi(rd.tipo || "corsa", m, d, Number(rd.dislivello) || 0);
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
  // linee guida. Le camminate facili restano fuori.
  const equivalentiSettimana = Math.round((perIntensita.facile - leggeri + perIntensita.moderata + perIntensita.intensa * 2) / settimane);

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
  else if (intensa <= moderata) commento = "quasi tutto a intensità media: aggiungi lavoro facile per la base";
  else commento = "quasi tutto ad alta intensità: recupero a rischio";
  return { totale: Math.round(totale), quotaFacile, quotaAlta, commento };
}

// LA SETTIMANA DI ADESSO e il tuo solito. "Questa settimana" parte da lunedì: con
// gli ultimi sette giorni, di lunedì mostrava il cardio di quella prima. La media
// è sulle quattro settimane intere già chiuse, o i primi giorni la abbasserebbero.
export function settimanaCardio(cardioLog = {}, { todayKey, sessions = {} } = {}) {
  const lunedi = lunediDi(todayKey);
  const questa = riepilogoCardio(cardioLog, { giorni: 7, dal: lunedi, todayKey, sessions });
  const prima = riepilogoCardio(cardioLog, { giorni: 28, todayKey: giorniPrima(lunedi, 1), sessions });
  return { fatti: questa.equivalentiSettimana, minuti: questa.minuti, media: prima.equivalentiSettimana };
}

// SERIE STORICA per settimana (lunedì–domenica), dalla più vecchia a quella in corso.
export function minutiPerSettimana(cardioLog = {}, { settimane = 8, todayKey, sessions = {} } = {}) {
  const out = [];
  const perGiorno = Object.entries(minutiCardioPerGiorno(cardioLog, sessions));
  for (let i = settimane - 1; i >= 0; i--) {
    const inizio = giorniPrima(lunediDi(todayKey), i * 7);
    const domenica = giorniPrima(inizio, -6);
    const fine = todayKey && domenica > todayKey ? todayKey : domenica;
    let minuti = 0;
    for (const [data, m] of perGiorno) if (data >= inizio && data <= fine) minuti += m;
    out.push({ inizio, fine, minuti: Math.round(minuti) });
  }
  return out;
}

// I chilometri settimana per settimana, un tipo di cardio alla volta: sommare corsa e bici
// non direbbe niente. → [{ tipo, label, totale, sett: [{ inizio, v }] }], prima il più fatto
export function kmPerSettimana(cardioLog = {}, { settimane = 8, todayKey, sessions = {} } = {}) {
  const inizi = Array.from({ length: settimane }, (_, i) => giorniPrima(lunediDi(todayKey), (settimane - 1 - i) * 7));
  const pezzi = inizi.map(dal => { const dom = giorniPrima(dal, -6); return riepilogoCardio(cardioLog, { dal, todayKey: dom > todayKey ? todayKey : dom, sessions }).perTipo; });
  const tipi = {};
  for (const p of pezzi) for (const [k, t] of Object.entries(p)) if (t.km > 0) { tipi[k] ||= { tipo: k, label: t.label, volte: 0 }; tipi[k].volte += t.sessioni; }
  return Object.values(tipi).map(({ volte, ...t }) => {
    const sett = pezzi.map((p, i) => ({ inizio: inizi[i], v: Math.round((p[t.tipo]?.km || 0) * 10) / 10 }));
    return { ...t, volte, sett, totale: Math.round(sett.reduce((a, w) => a + w.v, 0) * 10) / 10 };
  }).sort((a, b) => (b.tipo === "corsa") - (a.tipo === "corsa") || b.volte - a.volte);
}
