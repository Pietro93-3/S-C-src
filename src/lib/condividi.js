// ─── SCAMBIARSI UN ALLENAMENTO ────────────────────────────────────────────────
// L'allenamento viaggia dentro il link (dopo il #, che non arriva mai al server).
// Chi riceve ricostruisce tutto da capo: di quello che c'è nel link si prendono solo
// i campi conosciuti, controllati uno per uno. I circuiti del catalogo viaggiano
// come sigla. Pesi, note e risultati di chi manda restano a casa, salvo i pesi se
// lo sceglie.
import { COND_WORKOUTS } from "../data/conditioning.js";
import { CARDIO_TYPES } from "../data/cardio.js";
import { creaCircuito, soloDelModo, comeWorkout } from "./mieiCircuiti.js";
import { apriDieta } from "./dieta.js";
import { normale, valida, RITMI, FASE_NOME_MAX } from "./fasi.js";

const SEGNO = "ricevi=";
const MAX_LINK = 30000, MAX_TESTO = 200000;

const testo = (v, max) => (typeof v === "string" ? v.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max) : ""); // eslint-disable-line no-control-regex
const numero = (v, min, max) => { const n = Number(v); return v !== "" && v != null && Number.isFinite(n) && n >= min && n <= max ? n : null; };
const lista = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);

// ── Circuiti ──────────────────────────────────────────────────────────────────
const SERVONO = { amrap: ["amrapMin"], fortime: [], emom: ["emomRounds", "emomIntSec"], tabata: ["tabWorkSec", "tabRestSec", "tabRounds"], deathby: ["dbIntSec", "dbStartRep"] };

function pulisciFasi(c) {
  const fase = (f, tipi) => {
    if (!f || typeof f !== "object" || !tipi.includes(f.tipo)) return null;
    const m = numero(f.m, 1, 100000), sec = numero(f.sec, 1, 14400), nome = testo(f.nome, FASE_NOME_MAX);
    if (!m && !sec && !f.libera) return null;
    return { tipo: f.tipo, ...(nome ? { nome } : {}), ...(m ? { m } : f.libera ? { libera: true } : { sec }) };
  };
  if (!c || !Array.isArray(c.blocchi)) return null;
  const vecchio = normale({ ...c, blocchi: lista(c.blocchi, 10).filter(b => b && typeof b === "object") });
  const blocchi = vecchio.blocchi.map(b => {
    const fasi = lista(b.fasi, 8).map(f => fase(f, [...Object.keys(RITMI), "costante"])).filter(Boolean);
    const volte = numero(b.volte, 1, 50);
    return fasi.length && volte ? { volte: Math.round(volte), fasi, ...(b.senzaFine ? { senzaFine: true } : {}) } : null;
  }).filter(Boolean);
  if (!blocchi.length) return null;
  const cfg = {
    mezzo: CARDIO_TYPES.some(t => t.id === c.mezzo) ? c.mezzo : "altro", tipo: c.tipo === "cbi" ? "cbi" : "cai", blocchi,
    riscaldamento: fase(vecchio.riscaldamento, ["riscaldamento"]), defaticamento: fase(vecchio.defaticamento, ["defaticamento"]),
    ...(numero(c.prep, 5, 60) ? { prep: numero(c.prep, 5, 60) } : {}),
  };
  return valida(cfg) ? cfg : null;
}

export function pulisciCircuito(c) {
  if (!c || typeof c !== "object") return null;
  const nome = testo(c.nome, 40), cardio = ["facile", "moderata", "intensa"].includes(c.cardio) ? c.cardio : null;
  if (!nome) return null;
  if (c.mode === "fasi") {
    const cfg = pulisciFasi(c.cfg);
    return cfg && { nome, mode: "fasi", cfg, esercizi: [], cardio: cardio || "facile" };
  }
  if (!Object.hasOwn(SERVONO, c.mode)) return null;
  const cfg = {};
  for (const [k, v] of Object.entries(soloDelModo(c.mode, c.cfg || {}))) {
    if (k === "amrapExtra") {
      const extra = lista(v, 10).map(b => ({ rest: numero(b?.rest, 0, 3600), min: numero(b?.min, 1, 180) })).filter(b => b.rest != null && b.min);
      if (extra.length) cfg[k] = extra;
    } else if (typeof v === "boolean") cfg[k] = v;
    else if (numero(v, 0, 7200) != null) cfg[k] = numero(v, 0, 7200);
  }
  if (SERVONO[c.mode].some(k => !(cfg[k] > 0) && k !== "tabRestSec")) return null;
  const esercizi = lista(c.esercizi, 30).map(e => ({ nome: testo(e?.nome, 60), reps: numero(e?.reps, 1, 10000), ...(numero(e?.min, 1, 60) ? { min: Math.round(numero(e.min, 1, 60)) } : {}) })).filter(e => e.nome);
  return { nome, mode: c.mode, cfg, esercizi, cardio };
}

// ── Seduta ────────────────────────────────────────────────────────────────────
const RIPETIZIONI = /^[\d\s+\-–/]{0,10}$/;

// { seduta, saltati }: i pezzi che non si possono mandare (schemi dei vecchi protocolli)
export function pacchettoSeduta(sess, { pesi = false, nome = "" } = {}) {
  const saltati = [];
  const e = (sess?.sessione || []).map(ex => {
    const s = ex.superset ? { s: 1 } : {}, cd = ex.condData;
    if (cd?.mio) return { m: { nome: ex.nome, cardio: cd.mio.cardio, ...cd.mio.timer }, ...s };
    if (cd?.condId && COND_WORKOUTS.some(w => w.id === cd.condId)) return { c: cd.condId, v: cd.versione || "classica", ...s };
    if (!ex.serie?.length) { saltati.push(ex.nome); return null; }
    return {
      n: ex.nome, ...(ex.rec ? { r: String(ex.rec) } : {}), ...(ex.rir !== "" && ex.rir != null ? { i: String(ex.rir) } : {}), ...s,
      x: ex.serie.map(q => [q.reps ?? "", q.sec ?? "", ...(pesi && Number(q.kg) > 0 ? [Number(q.kg)] : [])]),
    };
  }).filter(Boolean);
  return { dati: { v: 1, t: "s", ...(nome ? { n: nome } : {}), e }, saltati };
}
export const pacchettoCircuito = c => ({ v: 1, t: "c", c: { nome: c.nome, mode: c.mode, cfg: soloDelModo(c.mode, c.cfg), esercizi: c.esercizi, cardio: c.cardio } });

// → { tipo: "circuito", circuito } | { tipo: "seduta", nome, esercizi } | null
export function apriPacchetto(d) {
  if (!d || typeof d !== "object" || d.v !== 1) return null;
  if (d.t === "c") { const circuito = pulisciCircuito(d.c); return circuito ? { tipo: "circuito", circuito } : null; }
  if (d.t === "d") return apriDieta(d);
  if (d.t !== "s") return null;
  const esercizi = lista(d.e, 40).map(e => {
    if (!e || typeof e !== "object") return null;
    const superset = !!e.s;
    if (e.m) { const c = pulisciCircuito(e.m); return c && { nome: c.nome, superset, workout: comeWorkout(creaCircuito(c)), circuito: c }; }
    if (typeof e.c === "string") { const w = COND_WORKOUTS.find(x => x.id === e.c); return w ? { nome: w.nome, superset, workout: w, versione: testo(e.v, 20) } : null; }
    const nome = testo(e.n, 80);
    const serie = lista(e.x, 40).map(q => {
      if (!Array.isArray(q)) return null;
      const reps = typeof q[0] === "number" ? (numero(q[0], 0, 1000) ?? "") : RIPETIZIONI.test(q[0] ?? "x") ? q[0].trim() : "";
      return { reps, ...(numero(q[1], 1, 7200) ? { sec: numero(q[1], 1, 7200) } : {}), kg: numero(q[2], 0.1, 1000) ?? "" };
    }).filter(Boolean);
    return nome && serie.length ? { nome, superset, rec: testo(e.r, 20), rir: testo(e.i, 10), serie } : null;
  }).filter(Boolean);
  return esercizi.length ? { tipo: "seduta", nome: testo(d.n, 40), esercizi, conPesi: esercizi.some(e => e.serie?.some(s => s.kg)) } : null;
}

// ── Il link ───────────────────────────────────────────────────────────────────
const inBase = b => { let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const daBase = t => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));

async function attraversa(bytes, flusso, max = Infinity) {
  const w = flusso.writable.getWriter();
  w.write(bytes).catch(() => {}); w.close().catch(() => {});
  const r = flusso.readable.getReader(), pezzi = [];
  let n = 0;
  for (;;) {
    const { done, value } = await r.read();
    if (done) break;
    n += value.length;
    if (n > max) { r.cancel().catch(() => {}); throw new Error("troppo grande"); }
    pezzi.push(value);
  }
  const out = new Uint8Array(n);
  pezzi.reduce((i, p) => (out.set(p, i), i + p.length), 0);
  return out;
}

export async function creaLink(dati, base) {
  const bytes = new TextEncoder().encode(JSON.stringify(dati));
  let corpo = "j" + inBase(bytes);
  if (typeof CompressionStream === "function") {
    try { const z = "z" + inBase(await attraversa(bytes, new CompressionStream("deflate-raw"))); if (z.length < corpo.length) corpo = z; } catch { /* resta quello semplice */ }
  }
  return `${base}#${SEGNO}${corpo}`;
}

// Da un link, o da un messaggio intero che lo contiene. null = non c'è niente per noi
export async function leggiLink(scritto) {
  const m = String(scritto || "").slice(0, MAX_LINK).match(/#ricevi=([zj])([\w-]+)/);
  if (!m) return null;
  try {
    let b = daBase(m[2]);
    if (m[1] === "z") b = await attraversa(b, new DecompressionStream("deflate-raw"), MAX_TESTO);
    return apriPacchetto(JSON.parse(new TextDecoder().decode(b)));
  } catch { return null; }
}
export const haPacchetto = hash => String(hash || "").includes(`#${SEGNO}`);

// "condiviso" | "copiato" | "annullato" | "errore"
export async function mandaLink(link, titolo, nav = navigator, corpo = "") {
  const text = [titolo, corpo, link].filter(Boolean).join(corpo ? "\n\n" : "\n");
  try {
    if (nav.share) { await nav.share({ title: titolo, text }); return "condiviso"; }
  } catch (e) { if (e?.name === "AbortError") return "annullato"; }
  try { await nav.clipboard.writeText(text); return "copiato"; } catch { return "errore"; }
}
