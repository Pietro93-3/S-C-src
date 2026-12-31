// ─── METODI DI ALLENAMENTO ────────────────────────────────────────────────────
// La memoria delle metodologie: serie, ripetizioni e percentuali, settimana per
// settimana. I protocolli pronti non ci sono più; restano i metodi con cui erano
// costruiti, e con questi si compongono i propri.
//
// Le regole di ogni metodo vivono nei file metodo*.js e qui non si riscrivono: si
// leggono. Un protocollo personale viene tradotto (compilaProtocollo) nel formato
// che legge lib/schedule.js, così calendario, carichi e tabelle del diario lavorano con lo
// stesso motore di prima.
import { eVoce } from "./voceInDiario.js";
import { APREE, RIRR } from "./metodiRipetizioni.js";
import { SCHEMA_531 } from "./metodo531.js";
import { PYR7_TABLE, WAVE6_TABLE, PYR7_RECUPERO, WAVE6_RECUPERO } from "./metodoPyrWave.js";
import { RUSSIAN_BEAR_TABLE, RB_REPS } from "./metodoRussianBear.js";
import { TSBO_TABLE, TSBO_TOP_REPS, TSBO_BACKOFF_SETS, TSBO_BACKOFF_REPS } from "./metodoTSBO.js";
import { VARIANTI_605, RECUPERO_605 } from "./metodo605.js";
import { EVAT_NUM_SERIE, EVAT_REPS } from "./metodoEvat.js";
import { isTimedExercise } from "../data/exercises.jsx";
import { liftDaNome, chiaveCarico } from "./carichiRiferimento.js";

const FONDAMENTALI = ["squat", "bench", "dead", "military", "pullupZav", "dipZav"];
const FASCE_605 = VARIANTI_605.map((v, i) => (v.maxRM === Infinity ? `da ${VARIANTI_605[i - 1].maxRM} kg` : `sotto ${v.maxRM} kg`));
const righeDa = (tab, pre, cella) => tab.map((r, i) => ({ etichetta: `${pre} ${i + 1}`, celle: cella(r, i) }));

export const METODI = [
  {
    id: "libero", nome: "Serie × ripetizioni", breve: "Senza percentuali: il carico lo scegli tu",
    lifts: null, durata: null, recupero: "1'30''",
  },
  {
    id: "pct", nome: "Percentuale a scelta", breve: "Serie, ripetizioni e % le decidi tu, con un aumento a settimana",
    lifts: null, durata: null, recupero: "2'-3'",
  },
  {
    id: "531", nome: "5/3/1", breve: "Quattro settimane sul Training Max, ultima serie al massimo",
    lifts: FONDAMENTALI, durata: 4, recupero: "3'-4'", tipo: "percentuale_531",
    base: "Percentuali sul Training Max, che è il 90% del massimale",
    intestazioni: ["Serie 1", "Serie 2", "Serie 3"],
    righe: righeDa(SCHEMA_531, "Sett.", s => s.serie.map(x => `${x.reps}${x.amrap ? "+" : ""} @${x.pct}%`)),
    nota: "Il + vuol dire più ripetizioni possibili. Se nella terza settimana chiudi almeno una ripetizione, il Training Max sale: +2,5 kg sopra, +5 kg sotto. La quarta settimana è di scarico.",
  },
  {
    id: "rirr", nome: "RIRR", breve: "Più serie e meno ripetizioni, dall'80 al 94%",
    lifts: FONDAMENTALI, durata: RIRR.length, recupero: "3'", tipo: "percentuale_p3", settimane: RIRR,
    base: "Percentuali sul massimale",
    intestazioni: ["Serie × reps", "%", "Recupero"],
    righe: righeDa(RIRR, "Sett.", s => [`${s.serie}×${s.reps}`, `${s.pct}%`, s.rec]),
    nota: "Ogni quattro settimane si riparte dal 5×4 con due punti in più.",
  },
  {
    id: "apree", nome: "A.P.R.E.E.", breve: "Il carico si regola sulle ripetizioni che riesci a fare",
    lifts: FONDAMENTALI, durata: APREE.length, recupero: "2'-4'", tipo: "percentuale", settimane: APREE,
    base: "Percentuali sul 6RM nelle prime tre settimane, sul 3RM nelle altre",
    intestazioni: ["Serie 1", "Serie 2", "Serie 3", "Serie 4", "Serie 5", "Serie 6"],
    righe: APREE.map((s, i) => ({ etichetta: `Sett. ${i + 1}`, celle: Array.from({ length: 6 }, (_, k) => {
      const x = s.serie[k];
      return x ? `${x.reps === "Max" ? "Max" : x.reps} @${x.pct}% ${x.ref}` : "—";
    }) })),
    nota: "A è il carico di partenza. Dopo la serie Max il diario ti dice di quanto cambiare: il carico nuovo diventa B, poi C e D.",
  },
  {
    id: "evat", nome: "EVAt", breve: "6×6 dal 70%, con una serie in più che sale ogni settimana",
    lifts: ["squat", "dead"], durata: 6, recupero: "3'", tipo: "evat",
    base: "Base al 70% del massimale",
    intestazioni: Array.from({ length: EVAT_NUM_SERIE }, (_, i) => `Serie ${i + 1}`),
    righe: Array.from({ length: 6 }, (_, w) => ({ etichetta: `Sett. ${w + 1}`, celle: Array.from({ length: EVAT_NUM_SERIE }, (_, n) => {
      const k = Math.max(0, w - n);
      return k ? `base +${k}` : "base";
    }) })),
    nota: `Tutte le serie da ${EVAT_REPS}. Ogni + vale 2,5 kg se lavori sotto i 90 kg, 5 kg fra 90 e 140, 10 kg oltre. Se non chiudi le 6×6, parti dal 67%.`,
  },
  {
    id: "605", nome: "605", breve: "Piramide che scende dal 6RM, serie a cedimento tecnico",
    lifts: ["squat", "bench", "dead", "military"], durata: 6, recupero: RECUPERO_605, tipo: "605", numSerie: 4,
    base: "Si parte dal 6RM: puoi inserirlo nel diario, altrimenti è stimato",
    intestazioni: ["6RM", "A serie", "A seduta"],
    righe: VARIANTI_605.map((v, i) => ({ etichetta: v.nome, celle: [FASCE_605[i], `−${v.decPerSerie} kg`, `+${String(v.incPerSessione).replace(".", ",")} kg`] })),
    nota: "Quattro serie. È normale che le ripetizioni calino di settimana in settimana, perché il carico sale.",
  },
  {
    id: "pyr7", nome: "Pyr7", breve: "Piramide di 7 serie, fino al 96%",
    lifts: ["squat", "bench", "frontSquat", "military"], durata: PYR7_TABLE.length, recupero: "1'30''-2'", tipo: "pyr7",
    base: "Percentuali sul massimale. Per il front squat vale il 75% dello squat",
    intestazioni: [...PYR7_TABLE[0].map((_, i) => `Serie ${i + 1}`), "Recupero"],
    righe: righeDa(PYR7_TABLE, "Sett.", (r, i) => [...r.map(x => `${x.reps} @${x.pct}%`), PYR7_RECUPERO[i]]),
  },
  {
    id: "wave6", nome: "Wave6", breve: "Due onde da tre serie",
    lifts: ["squat", "bench", "frontSquat", "military"], durata: WAVE6_TABLE.length, recupero: "2'-3'", tipo: "wave6",
    base: "Percentuali sul massimale. Per il front squat vale il 75% dello squat",
    intestazioni: [...WAVE6_TABLE[0].map((_, i) => `Serie ${i + 1}`), "Recupero"],
    righe: righeDa(WAVE6_TABLE, "Sett.", (r, i) => [...r.map(x => `${x.reps} @${x.pct}%`), WAVE6_RECUPERO[i]]),
  },
  {
    id: "russianBear", nome: "Russian Bear", breve: "Una serie pesante, poi tanto volume più leggero",
    lifts: ["squat", "dead"], durata: RUSSIAN_BEAR_TABLE.length, recupero: "3'", tipo: "russianBear",
    base: "Percentuali sul massimale", intestazioni: ["Money set", "Back-off 1", "Back-off 2"],
    righe: righeDa(RUSSIAN_BEAR_TABLE, "Sett.", r => [r.moneySet, r.backoff90, r.backoff80].map(p => `${RB_REPS} @${p}%`)),
    nota: "Il secondo back-off si ripete finché senti che alla serie dopo faresti 4 ripetizioni.",
  },
  {
    id: "tsbo", nome: "TS-BO", breve: "Top set, poi 4×5 più leggere",
    lifts: ["bench"], durata: TSBO_TABLE.length, recupero: "3'", tipo: "tsbo",
    base: "Percentuali sul massimale di bench press", intestazioni: ["Top set", "Back-off"],
    righe: righeDa(TSBO_TABLE, "Sett.", r => [`1×${TSBO_TOP_REPS} @${r.topSet}%`, `${TSBO_BACKOFF_SETS}×${TSBO_BACKOFF_REPS} @${r.backoff}%`]),
  },
];

export const metodoDi = id => METODI.find(m => m.id === id) || METODI[0];

// I metodi che valgono per un esercizio: quelli tabellati solo sulle alzate per
// cui sono pensati, gli altri due su tutto.
export function metodiPer(nome) {
  const lift = liftDaNome(nome);
  return METODI.filter(m => !m.lifts || m.lifts.includes(lift));
}

export const SETTIMANE_MAX = 16;
export const ESERCIZIO_VUOTO = { metodo: "libero", serie: 3, reps: "8", pct: 70, passo: 2.5 };

const intero = (v, min, max, def) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n > 0 ? Math.min(max, Math.max(min, n)) : def; };

// % della settimana w (da 0) per "Percentuale a scelta", mai oltre il 100.
export const pctSettimana = (e, w) => Math.min(100, Math.round(((Number(e.pct) || 0) + (Number(e.passo) || 0) * w) * 10) / 10);

// Plank e tenute: `reps` sono secondi. Vale solo per "Serie × ripetizioni".
export const aTempo = e => e.metodo === "libero" && isTimedExercise(e.nome);
export const esercizioNuovo = nome => ({ nome, ...ESERCIZIO_VUOTO, ...(isTimedExercise(nome) ? { reps: "30" } : {}) });
// "8" o "8-10" con `piu` ripetizioni (o secondi) in più
export const alzaReps = (reps, piu) => (piu && /^\d+(-\d+)?$/.test(String(reps ?? "")) ? String(reps).replace(/\d+/g, n => Math.max(1, Number(n) + piu)) : reps);
// Le ripetizioni della settimana w: `piuReps` = quante se ne aggiungono ogni settimana
export const repsSettimana = (e, w) => (e.metodo === "libero" ? alzaReps(e.reps, (Number(e.piuReps) || 0) * w) : e.reps);

// I numeri di un esercizio nella settimana w. `perSett[w]` = { serie, serieMax, rec, reps?, pct? }
// cambiati a mano: valgono insieme. `reps` e `pct` ci sono solo se scritte a mano: altrimenti
// seguono l'esercizio e il suo aumento.
const CONTO = { pct: pctSettimana, reps: repsSettimana };
const senza = (x, campo) => { const y = { ...x }; delete y[campo]; return y; };
export function valoriSettimana(e, w) {
  const { serie, serieMax, rec } = e, suoi = e.perSett?.[w];
  return { ...(suoi || { serie, serieMax, rec }), reps: suoi?.reps ?? repsSettimana(e, w), pct: suoi?.pct ?? pctSettimana(e, w) };
}
// Scritto a mano, e diverso da quello che verrebbe dal conto
export const ferma = (e, w, campo) => e.perSett?.[w]?.[campo] != null && e.perSett[w][campo] !== CONTO[campo](e, w);
// Cambia i numeri della settimana w senza fermare percentuale e ripetizioni, se non sono loro a cambiare
export function cambiaSettimana(e, w, patch) {
  const out = { ...valoriSettimana(e, w), ...patch };
  for (const c of Object.keys(CONTO)) {
    const v = c in patch ? patch[c] : ferma(e, w, c) ? e.perSett[w][c] : null;
    if (v == null) delete out[c]; else out[c] = v;
  }
  return out;
}
export const cisonoFerme = (e, settimane, campo) => (e.perSett || []).slice(0, settimane).some((_, w) => ferma(e, w, campo));
export const seguiAumento = (e, campo) => ({ perSett: e.perSett.map(x => x && senza(x, campo)) });
// Cambiando i numeri di partenza o l'aumento. Prima della v153 (la percentuale: v150) ogni settimana
// cambiata si portava dietro anche i numeri di quel momento: se sono ancora quelli del conto non
// li ha scritti nessuno, e devono muoversi col resto.
export const cambiaBase = (e, patch) => ({ ...patch, ...(e.perSett ? { perSett: e.perSett.map((x, w) => x && Object.keys(CONTO).reduce((y, c) => (ferma(e, w, c) ? y : senza(y, c)), x)) } : {}) });
export const settimaneCambiate = (e, settimane = SETTIMANE_MAX) => (e.perSett || []).slice(0, settimane).filter(Boolean).length;

export function compilaEsercizio(e, settimane) {
  // Circuiti e cardio non hanno un metodo: passano interi (lib/voceInDiario.js)
  if (eVoce(e)) return { nome: "", lift: null, tipo: "standard", settimane: [], voce: e };
  const disponibili = metodiPer(e.nome).map(m => m.id);
  const m = metodoDi(disponibili.includes(e.metodo) ? e.metodo : "libero");
  const lift = liftDaNome(e.nome);
  const comune = { nome: e.nome, recupero: e.rec || e.recupero || m.recupero, metodo: m.id };
  // Ogni settimana i suoi numeri: quelli dell'esercizio, o quelli cambiati a mano
  const gruppo = w => {
    const x = valoriSettimana(e, w), serie = intero(x.serie, 1, 20, 3), max = intero(x.serieMax, 1, 20, 0);
    return { serie, reps: String(x.reps || "").trim() || "8", ...(aTempo({ ...e, metodo: m.id }) ? { tempo: true } : {}), ...(max > serie ? { serieMax: max } : {}), ...(x.rec ? { recScritto: x.rec } : {}) };
  };
  if (m.id === "libero") {
    return { ...comune, lift: null, tipo: "standard", settimane: Array.from({ length: settimane }, (_, w) => [gruppo(w)]) };
  }
  if (m.id === "pct") {
    return { ...comune, lift: lift || chiaveCarico(e.nome), tipo: "percentuale_p3",
      settimane: Array.from({ length: settimane }, (_, w) => ({ blocco: "p3", ...gruppo(w), pct: valoriSettimana(e, w).pct, rec: valoriSettimana(e, w).rec || comune.recupero })) };
  }
  // Metodo più corto del protocollo: finita la tabella si ricomincia.
  return { ...comune, lift, tipo: m.tipo, ciclo: m.durata, settimane: m.settimane || [], ...(m.numSerie ? { numSerie: m.numSerie } : {}) };
}

export function compilaProtocollo(p) {
  const settimane = intero(p.settimane, 1, SETTIMANE_MAX, 6);
  return {
    id: p.id, nome: p.nome?.trim() || "Protocollo", settimane, mio: true,
    giorni: (p.sedute || []).filter(s => s.esercizi?.length).map(s => ({ nome: s.nome, esercizi: s.esercizi.map(e => ({ ...compilaEsercizio(e, settimane), ...(e.ss ? { ss: true } : {}) })) })),
  };
}

// Una riga per esercizio: "5/3/1", "4×8", "5×5 @70% +2,5".
// "3" o "3-5": le serie in più dopo la prima cifra si fanno se si vuole
export const testoSerie = e => (Number(e.serieMax) > Number(e.serie) ? `${e.serie}-${e.serieMax}` : `${e.serie}`);

export function riassuntoEsercizio(e) {
  const m = metodoDi(e.metodo), rec = `${e.rec ? ` · rec ${e.rec}` : ""}${settimaneCambiate(e) ? " · cambia nelle settimane" : ""}`;
  if (m.id === "libero") return `${testoSerie(e)}×${e.reps}${aTempo(e) ? " sec" : ""}${Number(e.piuReps) ? ` · +${e.piuReps} a settimana` : ""}${rec}`;
  if (m.id === "pct") return `${testoSerie(e)}×${e.reps} @${String(e.pct).replace(".", ",")}%${Number(e.passo) ? ` · +${String(e.passo).replace(".", ",")} a settimana` : ""}${rec}`;
  return m.nome;
}

// "Grey man" → "Grey man 2" → "Grey man 3", saltando i nomi già presi
export function nomeCopia(nome, presi = [], max = 40) {
  const [, base, n] = (nome || "Protocollo").trim().match(/^(.*?)(?:\s+(\d+))?$/);
  for (let i = (Number(n) || 1) + 1; ; i++) {
    const x = `${(base || "Protocollo").slice(0, max - String(i).length - 1).trim()} ${i}`;
    if (!presi.includes(x)) return x;
  }
}
