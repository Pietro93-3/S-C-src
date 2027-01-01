// ─── MASSIMALI NEL TEMPO ──────────────────────────────────────────────────────
// Un numero solo per esercizio, lo stesso dei Carichi di riferimento: il meglio
// degli ultimi 30 giorni. Prima Progressi ne mostrava tre (profilo, ultimo mese,
// record di sempre) e lo stesso squat valeva 150, 160 e 174 kg.
//
// L'andamento è lo stesso numero calcolato a ritroso: "quanto valevi" a una certa
// data è il meglio dei 30 giorni prima. Può anche scendere, ed è giusto che si veda.
import { epley } from "./calc.js";
import { bodyweightAt, latestBodyweight } from "./weightedLifts.js";
import { giorniPrima, giorniTra, oggiChiave } from "./dateKeys.js";
import {
  serieSvolta, caricoSpostato, eZavorrato, chiaveEsercizio, carichiRiferimento, indiceEsercizi, massimaleDaSerie,
  GIORNI_RIFERIMENTO, REPS_MAX_INDICATIVA,
} from "./carichiRiferimento.js";

export const ALZATE = [
  ["squat", "Squat"], ["bench", "Panca Piana"], ["dead", "Stacco da terra"],
  ["pullupZav", "Trazioni Zavorrate"], ["dipZav", "Dip Zavorrati"], ["military", "Military Press"],
];
const SETTIMANE_FERMA = 4;

const segnata = s => s.ts || s.eseguita || s.sforzo || (s.rir !== "" && s.rir != null);

// { [chiave]: { nome, zavorra, giorni: [{ data, forte, medio, rip, sec, serie }] } }
export function storicoEsercizi(sessions = {}, { profile = {}, bwLog = null, todayKey } = {}) {
  const oggi = todayKey || oggiChiave();
  const out = {};
  for (const data of Object.keys(sessions || {}).sort()) {
    if (data > oggi) continue;
    const sess = sessions[data];
    const peso = bodyweightAt(bwLog, profile, data);
    for (const ex of sess?.sessione || []) {
      if (!ex?.nome || !Array.isArray(ex.serie)) continue;
      const k = chiaveEsercizio(ex.nome);
      const g = { data, forte: 0, medio: 0, rip: 0, sec: 0, serie: [], fatte: [] };
      for (const s of ex.serie) {
        if (!serieSvolta(s, ex, sess)) continue;
        const reps = Number(s.reps) || 0, sec = Number(s.sec) || 0;
        if ((reps > 0 || sec > 0) && s.sforzo !== "warmup") g.fatte.push({ kg: Number(s.kg) || 0, reps, sec });
        if (sec > 0) { g.sec = Math.max(g.sec, sec); continue; }
        if (!(reps > 0)) continue;
        const carico = caricoSpostato(s, ex, sess, peso);
        if (!carico) { if (!(Number(s.kg) > 0) && segnata(s)) g.rip = Math.max(g.rip, reps); continue; }
        g.serie.push({ reps, kg: Number(s.kg) || 0, carico });
        const stima = Math.round((epley(carico, reps) || 0) * 2) / 2;
        if (reps <= REPS_MAX_INDICATIVA) g.medio = Math.max(g.medio, stima);
      }
      g.forte = massimaleDaSerie(g.serie)?.valore || 0;
      if (ex.riparti) g.riparti = true;
      if (!g.serie.length && !g.rip && !g.sec) continue;
      const v = (out[k] ||= { nome: ex.nome, zavorra: eZavorrato(ex.nome), giorni: [] });
      const ultimo = v.giorni.at(-1);
      if (ultimo?.data === data) {                       // lo stesso esercizio due volte nel giorno
        for (const c of ["forte", "medio", "rip", "sec"]) ultimo[c] = Math.max(ultimo[c], g[c]);
        ultimo.serie.push(...g.serie);
        ultimo.fatte.push(...g.fatte);
        if (g.riparti) ultimo.riparti = true;
      } else v.giorni.push(g);
    }
  }
  return out;
}

// Il numero che si vedeva a una certa data
function valoreAl(giorni, data, metrica) {
  // Come nei carichi: un test scelto come nuovo punto di partenza cancella i giorni prima
  const test = giorni.filter(g => g.riparti && g.data <= data).at(-1)?.data || "";
  const mese = giorniPrima(data, GIORNI_RIFERIMENTO), dal = test > mese ? test : mese;
  const w = giorni.filter(g => g.data >= dal && g.data <= data);
  const max = c => w.reduce((m, g) => Math.max(m, g[c]), 0);
  return metrica === "kg" ? massimaleDaSerie(w.flatMap(g => g.serie))?.valore || max("medio") : max(metrica);
}

// Tutto quello che serve a una riga e alla sua pagina di dettaglio.
// `metrica`: "kg" (massimale stimato), "rip" (corpo libero), "sec" (a tempo).
export function schedaAlzata(voce, { riferimento = null, peso = 0, todayKey, giorni = 90 } = {}) {
  const oggi = todayKey || oggiChiave();
  const g = voce?.giorni || [];
  const metrica = g.some(x => x.medio > 0 || x.serie.length) || !g.length ? "kg" : g.some(x => x.sec > 0) ? "sec" : "rip";
  const utili = g.filter(x => (metrica === "kg" ? x.medio > 0 : x[metrica] > 0));
  const punti = [];
  for (const x of utili) punti.push({ data: x.data, v: valoreAl(utili, x.data, metrica) });
  const daProfilo = riferimento?.fonte === "profilo";
  const adesso = valoreAl(utili, oggi, metrica);
  const valore = metrica === "kg" && riferimento?.valore > 0 ? riferimento.valore : adesso || punti.at(-1)?.v || 0;
  if (adesso > 0 && punti.length && punti.at(-1).data !== oggi) punti.push({ data: oggi, v: adesso });

  const ultima = utili.at(-1)?.data || null;
  const giorniDaUltima = ultima ? giorniTra(ultima, oggi) : null;
  const campo = x => (metrica === "kg" ? x.forte || x.medio : x[metrica]);
  let record = null;
  for (const x of utili) if (!record || campo(x) > record.valore) record = { valore: campo(x), data: x.data };

  // Confronto: quanto valeva all'inizio del periodo, o alla prima seduta se dopo
  let delta = null;
  if (utili.length > 1 && !daProfilo) {
    const inizio = giorniPrima(oggi, giorni);
    const base = valoreAl(utili, inizio, metrica) || punti.find(p => p.data > inizio)?.v || 0;
    if (base > 0 && utili[0].data < oggi) delta = Math.round((valore - base) * 2) / 2;
  }
  // Ferma da quando? Dal record di sempre, ma non se nel periodo si sta risalendo dopo un calo:
  // allora dal meglio di questo periodo, o "ferma da 26 settimane" stava accanto a "+12 kg".
  let daAllora = record;
  if (delta != null && delta >= valore * 0.02) {
    daAllora = null;
    const inizio = giorniPrima(oggi, giorni);
    for (const x of utili) if (x.data >= inizio && (!daAllora || campo(x) > daAllora.valore)) daAllora = { valore: campo(x), data: x.data };
  }
  const settimaneFerma = daAllora ? Math.floor(giorniTra(daAllora.data, oggi) / 7) : 0;
  const stato = !utili.length || daProfilo ? "senza"
    : giorniDaUltima > GIORNI_RIFERIMENTO ? "assente"
    : utili.length < 2 ? "senza"
    : delta != null && delta < 0 && delta <= -valore * 0.02 ? "calo"
    : settimaneFerma >= SETTIMANE_FERMA ? "ferma"
    : delta > 0 ? "cresce" : "stabile";

  return { nome: voce?.nome, zavorra: !!voce?.zavorra, metrica, valore, daProfilo, delta, stato, settimaneFerma, punti, record, ultima, giorniDaUltima, peso, serie: serieMigliori(utili), carichi: carichiSedute(g, !!voce?.zavorra),
    ultime: g.filter(x => x.fatte.length).slice(-5).reverse().map(x => ({ data: x.data, serie: x.fatte })), lavoro: lavoroRecente(g, oggi) };
}

// La serie più pesante di ogni seduta: quello che c'era davvero sul bilanciere, non una stima
function carichiSedute(giorni, zavorra) {
  const out = [];
  for (const x of giorni) {
    const top = x.fatte.filter(s => s.reps > 0 && (s.kg > 0 || zavorra)).reduce((m, s) => (!m || s.kg > m.kg || (s.kg === m.kg && s.reps > m.reps) ? s : m), null);
    if (top) out.push({ data: x.data, kg: top.kg, reps: top.reps });
  }
  return out;
}

// Le serie fatte nelle ultime 4 settimane e nelle 4 prima, senza i riscaldamenti.
// `prima` è null se allora non la si faceva ancora: non è un aumento, è l'inizio.
function lavoroRecente(giorni, oggi) {
  const conta = (da, a) => giorni.reduce((t, x) => (x.data >= da && x.data <= a ? t + x.fatte.length : t), 0);
  const inizio = giorniPrima(oggi, 27);
  const nuova = !giorni.length || giorni[0].data >= inizio;
  return { ora: conta(inizio, oggi), prima: nuova ? null : conta(giorniPrima(oggi, 55), giorniPrima(oggi, 28)) };
}

// Le serie migliori per numero di ripetizioni, senza quelle battute da un'altra
// con più ripetizioni e almeno lo stesso carico.
function serieMigliori(giorni) {
  const per = {};
  for (const g of giorni) for (const s of g.serie) {
    if (s.reps > 20) continue;
    if (!per[s.reps] || s.kg > per[s.reps].kg) per[s.reps] = { ...s, data: g.data };
  }
  const v = Object.values(per).sort((a, b) => a.reps - b.reps);
  return v.filter((s, i) => !v.slice(i + 1).some(t => t.kg >= s.kg)).slice(0, 8);
}

// { principali: [{ chiave, ...scheda }], altri: [...] }
export function tutteLeAlzate(sessions, profile, { bwLog = null, todayKey, giorni = 90 } = {}) {
  const storico = storicoEsercizi(sessions, { profile, bwLog, todayKey });
  const rif = carichiRiferimento(sessions, profile, { bwLog, todayKey, dettaglio: true });
  const indice = indiceEsercizi(sessions, { profile, bwLog, todayKey });
  const peso = latestBodyweight(bwLog, profile) || 0;
  const scheda = (chiave, voce) => {
    const i = indice[chiave] || {};
    return { chiave, ...schedaAlzata(voce, { riferimento: rif[chiave] || i.recente || i.indicativo || i.storico, peso, todayKey, giorni }) };
  };
  const chiavi = new Set(ALZATE.map(([k]) => k));
  return {
    peso,
    principali: ALZATE.map(([k, nome]) => ({ ...scheda(k, storico[k]), nome, zavorra: k === "pullupZav" || k === "dipZav" })),
    altri: Object.entries(storico).filter(([k]) => !chiavi.has(k)).map(([k, v]) => scheda(k, v))
      .filter(a => a.valore > 0).sort((a, b) => b.ultima.localeCompare(a.ultima) || a.nome.localeCompare(b.nome)),
  };
}

// La frase in cima: quante salgono, e quali sono da smuovere.
export function verdettoForza(principali, nome = n => n) {
  const attive = principali.filter(a => ["cresce", "ferma", "calo", "stabile"].includes(a.stato));
  if (!attive.length) return null;
  const su = attive.filter(a => a.stato === "cresce").length;
  const giu = attive.filter(a => a.stato === "ferma" || a.stato === "calo").map(a => nome(a.nome));
  const testo = attive.length === 1
    ? `${nome(attive[0].nome)}: ${su ? "stai salendo" : attive[0].stato === "calo" ? "stai calando" : attive[0].stato === "ferma" ? "sei fermo" : "sei stabile"}`
    : su === attive.length ? "Cresci in tutte le alzate"
    : su > 0 ? `Cresci in ${su} ${su === 1 ? "alzata" : "alzate"} su ${attive.length}`
    : "In questo momento nessuna alzata sale";
  return { testo, daSmuovere: giu };
}
