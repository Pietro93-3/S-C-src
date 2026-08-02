// ─── OPEN FOOD FACTS ──────────────────────────────────────────────────────────
// Ricerca di un prodotto dal codice a barre. I dati vengono da Open Food Facts,
// database collaborativo distribuito con licenza ODbL: richiede attribuzione.
// Interroghiamo l'API a runtime senza ridistribuire il database, quindi non
// scatta lo share-alike.
//
// I nomi dei prodotti si tengono come sono: rinominarli non aggirerebbe nulla
// (il barcode identifica comunque il prodotto) e toglierebbe l'attribuzione,
// passando da uso conforme a uso non conforme.
//
// Ogni prodotto trovato viene messo in cache locale: la seconda volta che
// scansioni lo stesso codice non serve la rete. L'app resta offline-first.

import { MICRO_IDS } from "./micronutrienti.js";

const API = "https://world.openfoodfacts.org/api/v2/product/";
const CACHE_KEY = "pb_off_cache";
const MAX_CACHE = 300;   // prodotti tenuti in locale

export const ATTRIBUZIONE = "Dati da Open Food Facts · licenza ODbL";

// Corrispondenza fra i nostri micronutrienti e i campi dell'API (per 100 g).
// Dove OFF usa un'unità diversa dalla nostra, `f` converte.
const MAPPA_MICRO = {
  saturi:       { campo: "saturated-fat_100g" },
  trans:        { campo: "trans-fat_100g" },
  monoinsaturi: { campo: "monounsaturated-fat_100g" },
  polinsaturi:  { campo: "polyunsaturated-fat_100g" },
  omega3:       { campo: "omega-3-fat_100g" },
  colesterolo:  { campo: "cholesterol_100g", f: v => v * 1000 },   // g → mg
  fibra:        { campo: "fiber_100g" },
  zuccheri:     { campo: "sugars_100g" },
  polioli:      { campo: "polyols_100g" },
  sale:         { campo: "salt_100g" },
  sodio:        { campo: "sodium_100g", f: v => v * 1000 },        // g → mg
  calcio:       { campo: "calcium_100g", f: v => v * 1000 },
  ferro:        { campo: "iron_100g", f: v => v * 1000 },
  magnesio:     { campo: "magnesium_100g", f: v => v * 1000 },
  potassio:     { campo: "potassium_100g", f: v => v * 1000 },
  fosforo:      { campo: "phosphorus_100g", f: v => v * 1000 },
  zinco:        { campo: "zinc_100g", f: v => v * 1000 },
  rame:         { campo: "copper_100g", f: v => v * 1000 },
  manganese:    { campo: "manganese_100g", f: v => v * 1000 },
  selenio:      { campo: "selenium_100g", f: v => v * 1e6 },       // g → mcg
  iodio:        { campo: "iodine_100g", f: v => v * 1e6 },
  vitA:         { campo: "vitamin-a_100g", f: v => v * 1e6 },
  vitB1:        { campo: "vitamin-b1_100g", f: v => v * 1000 },
  vitB2:        { campo: "vitamin-b2_100g", f: v => v * 1000 },
  vitB3:        { campo: "vitamin-pp_100g", f: v => v * 1000 },
  vitB5:        { campo: "pantothenic-acid_100g", f: v => v * 1000 },
  vitB6:        { campo: "vitamin-b6_100g", f: v => v * 1000 },
  vitB9:        { campo: "folates_100g", f: v => v * 1e6 },
  vitB12:       { campo: "vitamin-b12_100g", f: v => v * 1e6 },
  vitC:         { campo: "vitamin-c_100g", f: v => v * 1000 },
  vitD:         { campo: "vitamin-d_100g", f: v => v * 1e6 },
  vitE:         { campo: "vitamin-e_100g", f: v => v * 1000 },
  vitK:         { campo: "vitamin-k_100g", f: v => v * 1e6 },
};

const CAMPI = [
  "code", "product_name", "product_name_it", "brands", "quantity", "serving_size", "nutriments",
].join(",");

// I codici EAN-13 / UPC-A / EAN-8 sono numerici. Nient'altro è valido.
export function barcodeValido(code) {
  const c = String(code || "").trim();
  return /^\d{8}$|^\d{12,14}$/.test(c);
}

function leggiCache() {
  try { return JSON.parse(localStorage.getItem(CACHE_KEY) || "{}"); } catch { return {}; }
}
function scriviCache(cache) {
  try {
    const chiavi = Object.keys(cache);
    if (chiavi.length > MAX_CACHE) {
      chiavi.sort((a, b) => (cache[a].ts || 0) - (cache[b].ts || 0))
        .slice(0, chiavi.length - MAX_CACHE)
        .forEach(k => delete cache[k]);
    }
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch { /* quota piena: la cache è un'ottimizzazione, non un requisito */ }
}

export function prodottoInCache(code) {
  return leggiCache()[String(code).trim()] || null;
}
export function svuotaCache() {
  try { localStorage.removeItem(CACHE_KEY); } catch { /* no-op */ }
}
export function dimensioneCache() {
  return Object.keys(leggiCache()).length;
}

const num = v => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : 0; };

// Normalizza la risposta dell'API nella forma usata dall'app.
// I valori nutrizionali di Open Food Facts sono per 100 g/ml.
export function mappaProdotto(p) {
  if (!p) return null;
  const n = p.nutriments || {};
  const kcal100 = num(n["energy-kcal_100g"]) || Math.round(num(n["energy_100g"]) / 4.184);
  const nome = (p.product_name_it || p.product_name || "").trim();
  if (!nome) return null;

  const per100 = {
    kcal: kcal100,
    carb: num(n.carbohydrates_100g),
    prot: num(n.proteins_100g),
    gras: num(n.fat_100g),
  };
  // Micronutrienti: solo quelli davvero presenti, convertiti nella nostra unità
  for (const [id, m] of Object.entries(MAPPA_MICRO)) {
    const grezzo = n[m.campo];
    if (grezzo == null || grezzo === "") continue;
    const v = num(grezzo);
    if (v <= 0) continue;
    const conv = m.f ? m.f(v) : v;
    per100[id] = Math.round(conv * 100) / 100;
  }

  return {
    code: String(p.code || ""),
    nome,
    marca: (p.brands || "").split(",")[0].trim(),
    confezione: (p.quantity || "").trim(),
    porzione: (p.serving_size || "").trim(),
    per100,
    nMicro: MICRO_IDS.filter(id => per100[id] > 0).length,
    completo: kcal100 > 0,
  };
}

// Cerca un prodotto: prima in cache, poi in rete. Non lancia mai eccezioni.
// Ritorna { ok, prodotto, daCache, errore }.
export async function cercaProdotto(code, { signal } = {}) {
  const c = String(code || "").trim();
  if (!barcodeValido(c)) return { ok: false, errore: "Codice a barre non valido." };

  const cached = prodottoInCache(c);
  if (cached) return { ok: true, prodotto: cached, daCache: true };

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return { ok: false, errore: "Sei offline e il prodotto non è in memoria. Inseriscilo a mano." };
  }

  // Senza scadenza una rete lenta lascerebbe la ricerca appesa per sempre:
  // dopo 8 secondi si rinuncia e si passa all'inserimento manuale.
  const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 8000) : null;
  if (signal && ctrl) signal.addEventListener("abort", () => ctrl.abort(), { once: true });

  try {
    const res = await fetch(`${API}${encodeURIComponent(c)}.json?fields=${CAMPI}`, { signal: ctrl?.signal ?? signal });
    if (res.status === 404) return { ok: false, errore: "Prodotto non presente su Open Food Facts. Inseriscilo a mano." };
    if (!res.ok) return { ok: false, errore: `Errore di rete (${res.status}). Riprova o inserisci a mano.` };
    const json = await res.json();
    if (json.status !== 1 || !json.product) return { ok: false, errore: "Prodotto non trovato. Inseriscilo a mano." };

    const prod = mappaProdotto(json.product);
    if (!prod) return { ok: false, errore: "Il prodotto non ha un nome utilizzabile." };
    if (!prod.completo) return { ok: false, errore: "Il prodotto è censito ma senza valori nutrizionali.", prodotto: prod };

    const cache = leggiCache();
    cache[c] = { ...prod, ts: Date.now() };
    scriviCache(cache);
    return { ok: true, prodotto: prod, daCache: false };
  } catch (e) {
    if (signal?.aborted) return { ok: false, errore: null, annullato: true };
    if (e?.name === "AbortError") return { ok: false, errore: "Open Food Facts non risponde. Inseriscilo a mano." };
    return { ok: false, errore: "Impossibile raggiungere Open Food Facts. Inseriscilo a mano." };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

// Scala i valori per 100 g sulla quantità effettiva, micronutrienti compresi.
export function porzione(per100, grammi) {
  const g = Number(grammi) || 0;
  const f = g / 100;
  const out = {
    kcal: Math.round((per100?.kcal || 0) * f),
    carb: Math.round((per100?.carb || 0) * f * 10) / 10,
    prot: Math.round((per100?.prot || 0) * f * 10) / 10,
    gras: Math.round((per100?.gras || 0) * f * 10) / 10,
  };
  for (const id of MICRO_IDS) {
    const v = Number(per100?.[id]);
    if (Number.isFinite(v) && v > 0) out[id] = Math.round(v * f * 100) / 100;
  }
  return out;
}

// Estrae i grammi da una stringa tipo "30 g", "250ml" o "2 biscuits (16 g)".
// Il numero deve essere seguito subito dall'unità: in "2 biscuits (16 g)" il 2
// conta i biscotti, non i grammi.
export function grammiDaTesto(testo) {
  const m = String(testo || "").match(/(\d+(?:[.,]\d+)?)\s*(?:g|ml)\b/i);
  if (!m) return 0;
  return Number(m[1].replace(",", ".")) || 0;
}

// ─── DISPONIBILITÀ DELLO SCANNER ──────────────────────────────────────────────
// Lo scanner nativo può mancare per tre motivi diversi, e distinguerli conta:
//  · la pagina non è servita in HTTPS → la fotocamera è vietata dal browser
//  · il browser non ha BarcodeDetector (Safari iOS, Firefox)
//  · BarcodeDetector esiste ma non ha i formati caricati (su Android dipende da
//    un modulo di Google Play Services che a volte non è ancora stato scaricato)
// Senza distinguerli l'utente vede solo "non funziona" e non sa cosa fare.

export const MOTIVI_SCANNER = {
  ok: null,
  insicuro: "La fotocamera richiede una connessione sicura (https). Apri l'app dal suo indirizzo https, non da http.",
  nonSupportato: "Questo browser non sa leggere i codici a barre. Su iPhone succede con Safari: prova con Chrome, oppure digita il codice.",
  formatiAssenti: "Il lettore di codici del sistema non è disponibile. Su Android a volte si attiva dopo un aggiornamento di Google Play Services.",
  permesso: "Permesso della fotocamera negato. Concedilo nelle impostazioni del sito, oppure digita il codice.",
  nessunaCamera: "Nessuna fotocamera disponibile su questo dispositivo.",
};

// Controllo sincrono e grossolano: serve solo a decidere se mostrare il pulsante
// "usa la fotocamera". La verifica vera è quella asincrona qui sotto.
export function scannerDisponibile() {
  if (typeof window === "undefined") return false;
  return !!(window.isSecureContext && "BarcodeDetector" in window && navigator.mediaDevices?.getUserMedia);
}

// Verifica completa, da chiamare prima di accendere la fotocamera.
// Ritorna { ok, motivo, formati } — `motivo` è già un testo leggibile.
export async function verificaScanner() {
  if (typeof window === "undefined") return { ok: false, motivo: MOTIVI_SCANNER.nonSupportato };
  if (!window.isSecureContext) return { ok: false, motivo: MOTIVI_SCANNER.insicuro };
  if (!navigator.mediaDevices?.getUserMedia) return { ok: false, motivo: MOTIVI_SCANNER.nessunaCamera };
  if (!("BarcodeDetector" in window)) return { ok: false, motivo: MOTIVI_SCANNER.nonSupportato };

  // I formati vanno chiesti al sistema: la classe può esistere senza saperli leggere
  try {
    const supportati = await window.BarcodeDetector.getSupportedFormats();
    const utili = ["ean_13", "ean_8", "upc_a", "upc_e"].filter(f => supportati.includes(f));
    if (!utili.length) return { ok: false, motivo: MOTIVI_SCANNER.formatiAssenti, formati: supportati };
    return { ok: true, motivo: null, formati: utili };
  } catch {
    return { ok: false, motivo: MOTIVI_SCANNER.formatiAssenti };
  }
}
