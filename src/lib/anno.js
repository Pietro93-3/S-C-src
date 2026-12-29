// ─── IL TUO ANNO ──────────────────────────────────────────────────────────────
// I numeri di un anno intero, dalle stesse fonti di Progressi. Solo quello che è
// stato svolto; una voce senza dati resta null e la sua pagina non compare.
import { riepilogoCardio } from "./statsCardio.js";
import { minutiCardioPerGiorno } from "./caricoAcutoCronico.js";
import { storicoEsercizi, schedaAlzata, ALZATE } from "./statsAlzate.js";
import { serieAllenanti } from "./statsIpertrofia.js";
import { giorniPrima, giorniTra, lunediDi } from "./dateKeys.js";

export const MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
const GIORNI = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];

// Dicembre e gennaio: quando ha senso guardarsi indietro
export function annoDaRaccontare(oggi) {
  const [a, m] = oggi.split("-").map(Number);
  return m === 12 ? a : m === 1 ? a - 1 : null;
}

const PARAGONI = [[180000, "balenottere azzurre"], [6000, "elefanti"], [1300, "automobili"], [80, "persone"]];
export function paragone(kg) {
  for (const [peso, nome] of PARAGONI) if (kg / peso >= 2) return `circa ${Math.round(kg / peso)} ${nome}`;
  return null;
}

export function paragoneSalita(m) {
  const n = m / 8849;
  if (n >= 1.1) return `${String(Math.round(n * 10) / 10).replace(".", ",")} volte l'altezza dell'Everest`;
  return n >= 1 ? "l'altezza dell'Everest" : m >= 4806 ? "più dell'altezza del Monte Bianco" : null;
}

// Le settimane di fila con almeno un allenamento
function settimaneDiFila(giorni) {
  const lun = [...new Set(giorni.map(lunediDi))].sort();
  let meglio = 0, ora = 0;
  lun.forEach((l, i) => { ora = i && giorniTra(lun[i - 1], l) === 7 ? ora + 1 : 1; meglio = Math.max(meglio, ora); });
  return meglio;
}
const piuAlto = v => Object.entries(v).sort((a, b) => b[1] - a[1])[0] || null;

// Le attività scritte a mano e quelle programmate e poi fatte
const insieme = (cardioLog, sessions) => {
  const out = Object.fromEntries(Object.entries(cardioLog).map(([k, l]) => [k, l || []]));
  for (const [k, s] of Object.entries(sessions)) for (const ex of s?.sessione || []) if (ex.runData?.dislivello > 0) out[k] = [...(out[k] || []), ex.runData];
  return out;
};

export function raccontaAnno({ anno, sessArr = [], sessions = {}, cardioLog = {}, bwLog = null, profile = {}, oggi }) {
  const da = `${anno}-01-01`, fine = `${anno}-12-31`, a = oggi && oggi < fine ? oggi : fine;
  const dentro = k => k >= da && k <= a;
  const pesi = sessArr.filter(s => dentro(s.date));
  const minuti = Object.fromEntries(Object.entries(minutiCardioPerGiorno(cardioLog, sessions)).filter(([k, m]) => dentro(k) && m > 0));
  const giorni = [...new Set([...pesi.map(s => s.date), ...Object.keys(minuti)])].sort();
  if (!giorni.length) return null;

  const perMese = Array(12).fill(0), perGiorno = {};
  for (const k of giorni) { perMese[Number(k.slice(5, 7)) - 1]++; const g = new Date(k + "T12:00:00").getDay(); perGiorno[g] = (perGiorno[g] || 0) + 1; }
  let kg = 0, serie = 0;
  const volte = {};
  for (const s of pesi) {
    kg += Number(s.kg) || 0;
    const visti = new Set();
    for (const ex of s.sessione || []) {
      const n = serieAllenanti(ex).length;
      serie += n;
      if (n && ex.nome && !visti.has(ex.nome)) { visti.add(ex.nome); volte[ex.nome] = (volte[ex.nome] || 0) + 1; }
    }
  }

  const c = riepilogoCardio(cardioLog, { dal: da, todayKey: a, sessions });
  const cardio = c.sessioni ? {
    sessioni: c.sessioni, ore: Math.round(Object.values(minuti).reduce((x, m) => x + m, 0) / 60), km: Math.round(c.km),
    tipi: Object.values(c.perTipo).sort((x, y) => y.minuti - x.minuti).slice(0, 3),
  } : null;

  // Salita: metri di dislivello, attività per attività, e l'uscita con più metri
  const salite = Object.values(c.perTipo).filter(t => t.dislivello > 0).sort((x, y) => y.dislivello - x.dislivello);
  const metri = salite.reduce((x, t) => x + t.dislivello, 0);
  const uscite = Object.entries(insieme(cardioLog, sessions)).filter(([k]) => dentro(k)).flatMap(([data, l]) => l.filter(e => e.dislivello > 0).map(e => ({ data, luogo: e.luogo || null, metri: e.dislivello })));
  const salita = metri ? { metri, tipi: salite, paragone: paragoneSalita(metri), top: uscite.reduce((m, u) => (u.metri > m.metri ? u : m)) } : null;

  // Forza: il meglio dell'anno, e quanto più della prima volta nell'anno. E quante
  // volte un esercizio ha superato tutto quello che c'era prima.
  const storico = storicoEsercizi(sessions, { profile, bwLog, todayKey: a });
  const campo = g => g.forte || g.medio || g.rip || g.sec;
  let record = 0;
  for (const v of Object.values(storico)) {
    let max = 0;
    for (const g of v.giorni) { const x = campo(g); if (max && x > max && g.data >= da) record++; max = Math.max(max, x); }
  }
  const nomi = Object.fromEntries(ALZATE);
  const forza = Object.entries(storico).map(([k, v]) => {
    const g = v.giorni.filter(x => x.data >= da);
    if (g.length < 2) return null;
    const { metrica } = schedaAlzata({ ...v, giorni: g }, { todayKey: a });
    const utili = g.filter(x => campo(x) > 0);
    if (metrica !== "kg" || v.zavorra || utili.length < 2) return null;
    const meglio = Math.max(...utili.map(campo));
    return { nome: nomi[k] || v.nome, principale: !!nomi[k], meglio, piu: Math.round((meglio - campo(utili[0])) * 2) / 2 };
  }).filter(x => x && x.piu > 0).sort((x, y) => y.principale - x.principale || y.piu / y.meglio - x.piu / x.meglio).slice(0, 3);

  const preferito = piuAlto(volte), mese = perMese.indexOf(Math.max(...perMese)), g = piuAlto(perGiorno);
  return {
    anno, giorni: giorni.length, primo: giorni[0], pesi: pesi.length, kg: Math.round(kg), serie, paragone: paragone(kg),
    cardio, salita, forza, record, perMese, mese: { nome: MESI[mese], n: perMese[mese] },
    giorno: { nome: GIORNI[g[0]], n: g[1] }, fila: settimaneDiFila(giorni),
    preferito: preferito ? { nome: preferito[0], n: preferito[1] } : null,
    inCorso: a < fine, prossimo: giorniPrima(a, -1),
  };
}
