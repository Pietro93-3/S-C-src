// ─── LE FASI DEI CIRCUITI CAI DEL CATALOGO ────────────────────────────────────
// Gli intervalli del catalogo partono col cronometro a tappe (lib/fasi.js), come i
// cardio creati dall'utente. Una corsa a metri o un "10 Burpees" non hanno durata:
// si chiudono col tasto "Fatto". Dove il testo dà una forbice, il riposo è il più
// corto (sul cronometro c'è "+30 s") e i giri si cambiano dalla scheda del diario.
// Restano fuori le prove a tempo (5 km a tempo, scala di burpees…): lì conta il cronometro.
import { schemaDi } from "../data/conditioning.js";
import { timerDaCondizionamento } from "./timerDaCondizionamento.js";

const forte = (x, nome) => ({ tipo: "forte", ...x, ...(nome ? { nome } : {}) });
const lento = (x, nome) => ({ tipo: "lento", ...x, ...(nome ? { nome } : {}) });
const sec = s => ({ sec: s }), m = x => ({ m: x }), tocco = { libera: true };
const fai = nome => forte(tocco, nome);
const fermo = s => ({ tipo: "fermo", sec: s });
const RIPOSO_MIN = 60;
const medio = (s, nome) => ({ tipo: "medio", sec: s, nome });
// `quanti` blocchi uguali, con una pausa facile in mezzo
const aBlocchi = (quanti, volte, fasi, pausa, senzaFine = true) => Array.from({ length: quanti * 2 - 1 }, (_, i) =>
  (i % 2 ? { volte: 1, fasi: [lento(sec(pausa), "Recupero")] } : { volte, fasi, ...(senzaFine ? { senzaFine } : {}) }));

// n: giri di [classica, base, avanzata]. fasi(v): il giro della versione v.
// prima/dopo: riscaldamento e defaticamento in secondi. senzaFine: l'ultimo recupero
// non serve. coda: blocchi dopo i giri. fissi: i giri non si cambiano.
const DUE_CORSE = { classica: [10, 800, 5, 400], base: [5, 400, 5, 400], avanzata: [20, 800, 10, 400] };
const CIRCUITI = {
  "cai-1": { n: [8, 4, 15], fasi: () => [forte(m(400)), lento(m(400))] },
  "cai-2": { n: [4, 3], prima: 600, dopo: 300, senzaFine: true, fasi: () => [forte(sec(480)), lento(sec(120))] },
  "cai-3": { n: [8, 5, 10], senzaFine: true, fasi: () => [forte(sec(10), "Sprint in salita"), fermo(120)] },
  "cai-6": { n: [4, 3], prima: 600, dopo: 300, senzaFine: true, fasi: () => [forte(sec(240)), lento(sec(180))] },
  "cai-9": { n: [6, 4, 10], prima: 600, senzaFine: true, fasi: () => [forte(m(600)), fermo(240)] },
  "cai-10": { n: [5, 4, 10], senzaFine: true, fasi: v => [forte(sec(v === "base" ? 60 : v === "avanzata" ? 120 : 90)), fermo(120)] },
  "cai-11": { n: [5, 5, 10], senzaFine: true, fasi: v => [forte(sec(v === "base" ? 60 : 120)), fermo(240)] },
  "cai-12": { n: [5, 3, 5], senzaFine: true, fasi: v => {
    const a = v === "alternativa" ? "Push Press" : "Snatch", corto = v === "avanzata" ? 60 : 30;
    return [forte(sec(60), a), forte(sec(60), "Burpees"), forte(sec(corto), a), forte(sec(corto), "Burpees"), fermo(120)];
  } },
  "cai-13": { n: [5, 3, 5], senzaFine: true, fasi: v => [forte(sec(v === "avanzata" ? 120 : 60), "Kettlebell Swing"), forte(m(800), "Corsa"), fermo(120)] },
  "cai-14": { n: [3, 3, 4], senzaFine: true, fasi: v => {
    const [a, b, c, d] = DUE_CORSE[v] || DUE_CORSE.classica;
    return [fai(`${a} Burpees`), forte(m(b), "Corsa"), fai(`${c} Burpees`), forte(m(d), "Corsa"), fermo(120)];
  } },
  "cai-16": { n: [3, 2, 5], senzaFine: true, fasi: () => [30, 30, 180].flatMap(r => [forte(m(200), "Sprint"), fermo(r)]) },
  "cai-17": { n: [1, 1, 3], senzaFine: true, fasi: v => [
    ...[[400, 40], [300, 30], [200, 20], [100, v === "base" ? 120 : 10], [100, 10], [200, 20], [300, 30]].flatMap(([x, r]) => [forte(m(x), "Corsa"), fermo(r)]),
    forte(m(400), "Corsa"), fermo(120)] },
  // L'avanzata è una prova a tempo: resta il cronometro
  "cai-18": { n: [10, 5, null], senzaFine: true, fasi: v => [forte(m(100), "Sprint"), fai(v === "alternativa" ? "20 Swing manubrio" : "20 Swing"), lento(tocco, "Ritorno")] },
  "cai-19": { n: [10], senzaFine: true, fasi: () => [fai("10 Swing"), fai("10 Burpees"), fermo(60)] },
  "cai-20": { n: [4], fasi: () => [fai("10 Burpees"), forte(sec(120), "Swing"), fermo(60)],
    coda: [{ volte: 3, senzaFine: true, fasi: [forte(sec(30), "Plank"), fermo(10), forte(sec(30), "Plank laterale"), fermo(10)] }] },
  "cai-21": { n: [8], senzaFine: true, fasi: () => [fai("Sprint in salita"), fermo(RIPOSO_MIN)] },
  "cai-22": { n: [8], senzaFine: true, fasi: () => [fai("Sprint in salita"), fai("10 Swing in cima"), lento(tocco, "Discesa"), fermo(RIPOSO_MIN)] },
  "cai-23": { n: [5], senzaFine: true, fasi: () => [fai("10 Piegamenti"), fai("Sprint in salita"), fai("10 Burpees in cima"), lento(tocco, "Discesa")] },
  "cai-24": { n: [8, 5, 10], senzaFine: true, fasi: v => [fai("10 Burpees"), fai("Sprint in salita"), fai("5 Snatch per lato"), lento(tocco, "Discesa"), ...(v === "avanzata" ? [] : [fermo(RIPOSO_MIN)])] },
  "cai-25": { n: [1], fissi: true, fasi: () => [
    ...[[800, 400], [800, 400], [400, 200], [400, 200]].flatMap(([a, b]) => [lento(m(a), "Jogging"), forte(m(b), "Sprint")]), fai("50 Piegamenti")] },
  "cai-26": { n: [4], senzaFine: true, fasi: () => [fai("10 Burpees"), forte(m(400), "Corsa"), fai("10 Swing"), fermo(45)] },
  "cai-27": { n: [5], fasi: () => [fai("10 Clean and Press"), forte(m(300), "Sprint"), forte(m(100), "Affondi")] },
  "cai-28": { n: [6, 6, 1], prima: 600, dopo: 600, fasi: v => (v === "avanzata"
    ? [[60, 60], [120, 120], [180, 120], [240, 120], [180, 120], [120, 60], [60, 0]].flatMap(([a, b]) => [forte(sec(a)), ...(b ? [lento(sec(b))] : [])])
    : [forte(sec(60)), lento(sec(120))]), senza: ["alternativa"] },
  "cai-29": { n: [1, 1, 1], prima: 600, dopo: 600, fissi: true, fasi: v => [{ tipo: "medio", nome: "Ritmo sostenuto", sec: v === "avanzata" ? 1500 : 1200 }] },
  "cai-30": { n: [5], senzaFine: true, fasi: () => [forte(sec(180)), lento(sec(180))] },
  "cai-31": { n: [10], senzaFine: true, fissi: true, fasi: () => [forte(m(30), "Sprint"), fermo(30)],
    coda: [{ volte: 1, fasi: [fermo(300)] }, { volte: 10, senzaFine: true, fasi: [forte(m(30), "Sprint"), fermo(30)] }] },
  "cai-32": { n: [20, 15, 30], prima: 600, dopo: 600, fasi: () => [forte(sec(30)), lento(sec(30))] },
  "cai-33": { n: [8, 4, 15], fasi: () => [forte(m(800)), lento(m(800))] },
  "cai-34": { n: [9, 6, 12], prima: 600, dopo: 600, senzaFine: true, fasi: () => [forte(m(100), "Sprint"), lento(sec(60))] },
  "cai-35": { n: [3, 2, 4], prima: 600, dopo: 600, senzaFine: true, fasi: () => [forte(m(1600)), lento(sec(150))] },
  "cai-36": { n: [10, 8, 12], prima: 600, dopo: 600, fasi: () => [forte(sec(120)), lento(sec(60))] },
  "cai-39": { n: [8, 5, 10], senzaFine: true, fasi: () => [fai("Sprint"), fai("10 Swing"), lento(tocco, "Ritorno"), fermo(RIPOSO_MIN)] },
  // ── Spinbike ──
  "cbi-7": { n: [4, 3, 6], prima: 300, dopo: 240, fasi: () => [medio(180, "Agile, 95 rpm"), medio(180, "Normale, 85 rpm"), medio(180, "Piena, 70 rpm")] },
  "cbi-8": { n: [5, 3, 8], fasi: () => [lento(sec(540), "Seduto, facile"), medio(60, "In piedi, leggero")] },
  "cbi-9": { n: [4, 3, 5], fasi: () => [lento(sec(240), "Leggerissimo"), medio(60, "Gambe veloci")] },
  "cai-40": { prima: 600, dopo: 300, blocchi: v => aBlocchi({ base: 2, avanzata: 4 }[v] || 3, 8, [forte(sec(40)), lento(sec(20))], 240) },
  "cai-41": { n: [5, 3, 6], prima: 480, dopo: 300, senzaFine: true, fasi: () => [forte(sec(120), "Seduto, duro"), forte(sec(60), "In piedi"), forte(sec(60), "Seduto, resisti"), lento(sec(180))] },
  "cai-42": { n: [10, 6, 14], prima: 600, dopo: 300, senzaFine: true, fasi: () => [forte(sec(15), "Sprint"), lento(sec(105))] },
  "cai-43": { prima: 480, dopo: 300, blocchi: v => {
    const cima = { base: 3, avanzata: 5 }[v] || 4, su = Array.from({ length: cima }, (_, i) => i + 1), scala = [...su, ...su.slice(0, -1).reverse()];
    return [{ volte: 1, fasi: scala.flatMap((min, i) => [forte(sec(min * 60)), ...(i < scala.length - 1 ? [lento(sec(Math.max(60, min * 30)))] : [])]) }];
  } },
  "cai-44": { n: [3, 2, 4], prima: 600, dopo: 300, senzaFine: true, fasi: () => [medio(600, "Sostenuto"), lento(sec(120))] },
  "cai-45": { prima: 600, dopo: 300, blocchi: v => aBlocchi({ base: 2, avanzata: 4 }[v] || 3, 3, [medio(120, "Sostenuto"), forte(sec(60), "Più forte")], 240, false) },
  "cai-46": { n: [12, 8, 16], prima: 480, dopo: 300, senzaFine: true, fasi: () => [forte(sec(60)), lento(sec(60))] },
  "cai-47": { n: [4, 3, 5], prima: 480, dopo: 300, senzaFine: true, fasi: () => [medio(90, "Carico medio"), medio(90, "Un gradino in più"), forte(sec(90), "Ancora uno"), forte(sec(60), "Tutto"), lento(sec(180))] },
};
export const GIRI_CIRCUITO_MAX = 30;

// → { mode: "fasi", cfg, esercizi: [], giri }, o null. `giri` null: non si cambiano.
export function fasiDelCircuito(condData, { giri, mezzo = "corsa" } = {}) {
  const c = CIRCUITI[condData?.condId], v = condData?.versione || "classica";
  if (!c || c.senza?.includes(v)) return null;
  const capo = (s, tipo) => (s ? { tipo, sec: s } : null);
  const cfg = { mezzo, tipo: condData.condId.startsWith("cbi") ? "cbi" : "cai", riscaldamento: capo(c.prima, "riscaldamento"), defaticamento: capo(c.dopo, "defaticamento") };
  if (c.blocchi) return { mode: "fasi", esercizi: [], giri: null, cfg: { ...cfg, blocchi: c.blocchi(v) } };
  const suoi = v === "base" ? c.n[1] : v === "avanzata" ? c.n[2] : c.n[0];
  if (suoi === null) return null;
  const volte = (!c.fissi && giri > 0 && Math.min(GIRI_CIRCUITO_MAX, Math.floor(giri))) || suoi || c.n[0];
  return {
    mode: "fasi", esercizi: [], giri: c.fissi ? null : volte,
    cfg: {
      ...cfg,
      blocchi: [{ volte, fasi: c.fasi(v), ...(c.senzaFine ? { senzaFine: true } : {}) }, ...(c.coda || [])],
    },
  };
}

// Il timer di un circuito messo in diario: suo, a fasi, o letto dallo schema
export function timerDelCircuito(ex, mezzo) {
  const cd = ex.condData;
  return cd?.mio?.timer || fasiDelCircuito(cd, { giri: ex.giriCircuito, mezzo })
    || timerDaCondizionamento({ nome: ex.nome, schema: schemaDi(cd), corpo: cd?.versioneTesto ? [cd.versioneTesto] : [] });
}
