// ─── SUONO DEL TIMER ──────────────────────────────────────────────────────────
// Un modulo solo per tutti i timer dell'app (cronometro, WOD, EMOM): prima ce
// n'erano due copie, con lo stesso volume fisso a 0,3 scritto a mano.
//
// DUE REGOLE, entrambe imparate da un difetto vero:
//
// 1. L'audio non deve MAI poter bloccare un comando. Il pulsante di pausa
//    chiamava `unlockAudio()` prima di mettere in pausa: su iOS quella chiamata
//    può lanciare un'eccezione (il numero di AudioContext per pagina è limitato,
//    e un `resume()` può essere rifiutato), e in quel caso la pausa non veniva
//    mai eseguita. Sul browser di sviluppo non succedeva. Qui ogni funzione è
//    racchiusa in try/catch e non propaga niente.
//
// 2. Il volume deve essere regolabile. Con la musica nelle cuffie un beep a 0,3
//    di guadagno non si sente: la scala arriva a 2,5, cioè oltre l'unità, che in
//    Web Audio è lecito. L'onda dei bip è triangolare perché a pari ampiezza si sente
//    meglio di una sinusoide senza risultare stridula come un'onda quadra.
import { loadLS, saveLS } from "./storage.js";

const CHIAVE = "pb_timer_volume";
const GUADAGNO_MAX = 2.5;
const PREDEFINITO = 0.5;          // metà scala: com'era prima, in pratica

let _ctx = null;
let _volume = null;               // 0..1, scala utente

export function volumeTimer() {
  if (_volume == null) {
    const salvato = Number(loadLS(CHIAVE, PREDEFINITO));
    _volume = Number.isFinite(salvato) ? Math.min(1, Math.max(0, salvato)) : PREDEFINITO;
  }
  return _volume;
}

export function impostaVolumeTimer(v) {
  const n = Math.min(1, Math.max(0, Number(v) || 0));
  _volume = n;
  try { saveLS(CHIAVE, n); } catch { /* spazio pieno o modalità privata: pazienza */ }
  return n;
}

// ── iPhone in silenzioso ──
// Safari tratta l'audio di una pagina come una suoneria: con la levetta su silenzioso non si
// sente. "playback" lo fa suonare lo stesso, ma iOS ferma la musica delle altre app e non la
// fa ripartire: perciò è una scelta, spenta all'inizio. "ambient" suona sopra la musica.
// Vale per questo telefono, quindi `sc_`: non entra nei backup.
const CHIAVE_SILENZIOSO = "sc_suona_in_silenzioso";
const sessioneAudio = () => (typeof navigator !== "undefined" ? navigator.audioSession : null);
export const ceSilenzioso = () => !!sessioneAudio();
export const ancheInSilenzioso = () => loadLS(CHIAVE_SILENZIOSO, false) === true;
function tipoSessione() {
  try { const s = sessioneAudio(), t = ancheInSilenzioso() ? "playback" : "ambient"; if (s && s.type !== t) s.type = t; } catch { /* resta com'era */ }
}
export function impostaAncheInSilenzioso(si) {
  try { saveLS(CHIAVE_SILENZIOSO, !!si); } catch { /* vale comunque adesso */ }
  tipoSessione();
  return !!si;
}

// Dopo una chiamata, lo schermo bloccato o un cambio di app iOS ferma l'audio e lo chiama
// "interrupted", non "suspended": si risveglia tutto quello che non sta correndo.
function sveglia() {
  const c = _ctx;
  try { return Promise.resolve(c.resume()).then(() => c === _ctx && c.state === "running", () => false); } catch { return Promise.resolve(false); }
}

// Va chiamata da un gesto dell'utente, perché i browser sbloccano l'audio solo
// così. Se fallisce, fallisce in silenzio: nessun suono è meglio di un comando
// che non risponde.
export function sbloccaAudio() {
  try {
    tipoSessione();
    if (_ctx?.state === "closed") _ctx = null;
    if (!_ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      _ctx = new AC();
      ascolta();
    }
    if (_ctx.state !== "running") sveglia();
    return true;
  } catch {
    _ctx = null;
    return false;
  }
}

// Se l'audio si è fermato, lo riprende al ritorno nell'app o al primo tocco, qualunque sia
let _ascolta = false;
function ascolta() {
  if (_ascolta) return;
  _ascolta = true;
  const riprendi = () => { if (_ctx && _ctx.state !== "running" && document.visibilityState !== "hidden") sbloccaAudio(); };
  document.addEventListener("visibilitychange", riprendi);
  document.addEventListener("click", riprendi, true);
}

// A contesto fermo l'orologio dell'audio non va avanti: le note si accumulerebbero e
// uscirebbero tutte insieme dopo. Si suona solo se si risveglia subito.
function suona(fai) {
  if (_ctx.state === "running") { fai(); return; }
  const t = Date.now();
  sveglia().then(ok => { if (ok && Date.now() - t < 600) fai(); }).catch(() => {});
}

// ── Gli stili ─────────────────────────────────────────────────────────────────
// I timer non chiedono una nota ma dicono COSA succede (`segnala`): partire e
// fermarsi devono suonare diversi anche senza guardare lo schermo.
//   conta  → 3, 2, 1        via    → si lavora        riposo → ci si ferma
//   fine   → tutto finito   meta   → metà intervallo o segnale di ritmo
export const STILI = [
  { id: "bip", nome: "Bip", testo: "Brevi e precisi" },
  { id: "campana", nome: "Campana", testo: "Un colpo si parte, due si riposa, tre è finita" },
  { id: "fischietto", nome: "Fischietto", testo: "Da allenatore, passa sopra la musica" },
  { id: "sirena", nome: "Sirena", testo: "Sale quando parti, scende quando ti fermi" },
  { id: "voce", nome: "Voce", testo: "Ti dice cosa fare" },
];
const CHIAVE_STILE = "pb_timer_suono";
let _stile = null;
export function stileSuono() {
  if (_stile == null) {
    const s = loadLS(CHIAVE_STILE, "bip");
    _stile = STILI.some(x => x.id === s) ? s : "bip";
  }
  return _stile;
}
export function impostaStileSuono(id) {
  if (!STILI.some(x => x.id === id)) return stileSuono();
  _stile = id;
  try { saveLS(CHIAVE_STILE, id); } catch { /* vale comunque fino alla chiusura */ }
  return id;
}

const forza = () => volumeTimer() * GUADAGNO_MAX;

// Una nota. `a` = fra quanti secondi, `verso` = frequenza a cui scivola.
function nota(freq, sec, { tipo = "triangle", v = 1, a = 0, verso, tremolo } = {}) {
  const t0 = _ctx.currentTime + a, vol = forza() * v;
  const o = _ctx.createOscillator(), g = _ctx.createGain();
  o.type = tipo;
  o.connect(g); g.connect(_ctx.destination);
  o.frequency.setValueAtTime(freq, t0);
  if (verso) o.frequency.exponentialRampToValueAtTime(verso, t0 + sec);
  if (tremolo) {                                  // la pallina del fischietto
    const l = _ctx.createOscillator(), lg = _ctx.createGain();
    l.frequency.value = 38; lg.gain.value = tremolo;
    l.connect(lg); lg.connect(o.frequency); l.start(t0); l.stop(t0 + sec);
  }
  // Piccole dissolvenze: un attacco o un troncamento netto produce un click che a
  // volume alto si sente più del suono stesso.
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.006);
  g.gain.setValueAtTime(vol, t0 + Math.max(0.01, sec - 0.03));
  g.gain.linearRampToValueAtTime(0, t0 + sec);
  o.start(t0); o.stop(t0 + sec + 0.02);
}

function colpo(a = 0, sec = 1.6) {
  const t0 = _ctx.currentTime + a, vol = forza() * 0.55;
  for (const [m, q] of [[1, 1], [2.01, 0.6], [2.76, 0.45], [4.07, 0.3], [5.4, 0.2]]) {
    const o = _ctx.createOscillator(), g = _ctx.createGain();
    o.frequency.setValueAtTime(620 * m, t0);
    o.connect(g); g.connect(_ctx.destination);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol * q, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + sec / Math.sqrt(m));
    o.start(t0); o.stop(t0 + sec);
  }
}
const fischio = (sec, a = 0) => nota(2350, sec, { tipo: "square", v: 0.4, a, tremolo: 170 });
const tic = () => nota(1500, 0.06, { tipo: "square", v: 0.35 });

const SUONI = {
  bip: { conta: () => nota(1100, 0.12), via: () => nota(880, 0.4), riposo: () => { nota(660, 0.16); nota(660, 0.16, { a: 0.24 }); }, fine: () => nota(440, 0.6), meta: () => nota(550, 0.18) },
  campana: { conta: tic, via: () => colpo(), riposo: () => { colpo(0, 0.7); colpo(0.28); }, fine: () => [0, 0.3, 0.6].forEach(a => colpo(a, 1.8)), meta: tic },
  fischietto: { conta: tic, via: () => fischio(0.65), riposo: () => { fischio(0.16); fischio(0.16, 0.26); }, fine: () => { fischio(0.2); fischio(0.2, 0.3); fischio(0.9, 0.6); }, meta: tic },
  sirena: {
    conta: () => nota(900, 0.09, { tipo: "square", v: 0.4 }),
    via: () => nota(500, 0.5, { tipo: "sawtooth", v: 0.6, verso: 1250 }),
    riposo: () => nota(1000, 0.5, { tipo: "sawtooth", v: 0.55, verso: 420 }),
    fine: () => { nota(1000, 0.45, { tipo: "sawtooth", v: 0.55, verso: 420 }); nota(1000, 0.8, { tipo: "sawtooth", v: 0.55, verso: 300, a: 0.5 }); },
    meta: tic,
  },
};

const PAROLE = { via: "Via!", riposo: "Riposo", fine: "Finito", recupero: "Recupero finito", veloce: "Veloce", lento: "Lento", medio: "Medio" };
// Eventi che hanno una parola loro ma il suono di un altro
const COME = { recupero: "via", veloce: "via", lento: "riposo", medio: "via" };
const NUMERI = { 1: "uno", 2: "due", 3: "tre" };
function parla(testo) {
  const synth = window.speechSynthesis;
  if (!synth || !window.SpeechSynthesisUtterance) return false;
  const voci = synth.getVoices?.() || [];
  const it = voci.find(v => /^it/i.test(v.lang));
  if (voci.length && !it) return false;           // leggerebbe l'italiano in un'altra lingua
  synth.cancel();
  const u = new window.SpeechSynthesisUtterance(testo);
  u.lang = "it-IT"; u.rate = 1.15; u.volume = Math.min(1, volumeTimer() * 1.6);
  if (it) u.voice = it;
  synth.speak(u);
  return true;
}

// `n`: il numero da contare. "recupero" = finita la pausa fra due serie.
export function segnala(evento, n) {
  try {
    if (volumeTimer() <= 0) return false;          // muto: si esce senza creare nodi
    const base = COME[evento] || evento;
    let stile = stileSuono();
    if (stile === "voce") {
      const testo = evento === "conta" ? NUMERI[n] : PAROLE[evento];
      let detto = false;
      try { detto = !!testo && parla(testo); } catch { /* resta il bip */ }
      // La voce può tardare o mancare: sotto resta un bip leggero, che è in orario
      if (detto) { if (_ctx) suona(() => nota(evento === "conta" ? 1100 : 880, 0.08, { v: 0.35 })); return true; }
      stile = "bip";
    }
    if (!_ctx) return false;
    suona(SUONI[stile][base]);
    return true;
  } catch {
    return false;
  }
}

// ── La voce che dice cosa viene dopo ──
// Si aggiunge al suono scelto, qualunque sia. `pezzi`: [[testo, "it" | "en"], …], vedi
// lib/voceGuida.js. Si mette in coda: non taglia "Riposo" se la voce lo sta dicendo.
const CHIAVE_VOCE = "pb_timer_voce";
let _voce = null;
export const voceGuida = () => (_voce ??= loadLS(CHIAVE_VOCE, false) === true);
export function impostaVoceGuida(si) {
  _voce = !!si;
  try { saveLS(CHIAVE_VOCE, _voce); } catch { /* vale fino alla chiusura */ }
  return _voce;
}
export const cePerParlare = () => typeof window !== "undefined" && !!window.speechSynthesis && !!window.SpeechSynthesisUtterance;
export function dici(pezzi) {
  try {
    if (!pezzi?.length || !voceGuida() || volumeTimer() <= 0 || !cePerParlare()) return false;
    const synth = window.speechSynthesis, voci = synth.getVoices?.() || [];
    for (const [testo, lingua] of pezzi) {
      const u = new window.SpeechSynthesisUtterance(testo), v = voci.find(x => x.lang?.toLowerCase().startsWith(lingua));
      u.lang = lingua === "en" ? "en-US" : "it-IT"; u.rate = 1.1; u.volume = Math.min(1, volumeTimer() * 1.6);
      if (v) u.voice = v;
      synth.speak(u);
    }
    return true;
  } catch { return false; }
}

// Prova per la regolazione: partenza e poi riposo, i due da distinguere.
let _prova = null;
export function provaSuono() {
  sbloccaAudio();
  clearTimeout(_prova);
  segnala("via");
  _prova = setTimeout(() => segnala("riposo"), 1100);
}
