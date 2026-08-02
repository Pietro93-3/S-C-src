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
//    Web Audio è lecito. L'onda è triangolare perché a pari ampiezza si sente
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

// Va chiamata da un gesto dell'utente, perché i browser sbloccano l'audio solo
// così. Se fallisce, fallisce in silenzio: nessun suono è meglio di un comando
// che non risponde.
export function sbloccaAudio() {
  try {
    if (!_ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      _ctx = new AC();
    }
    if (_ctx.state === "suspended") _ctx.resume();
    return true;
  } catch {
    _ctx = null;
    return false;
  }
}

export function beep(freq, durataMs) {
  try {
    if (!_ctx) return false;
    const vol = volumeTimer() * GUADAGNO_MAX;
    if (vol <= 0) return false;                 // muto: si esce senza creare nodi
    const o = _ctx.createOscillator();
    const g = _ctx.createGain();
    o.type = "triangle";
    o.connect(g); g.connect(_ctx.destination);
    o.frequency.value = freq;
    g.gain.value = vol;
    const t0 = _ctx.currentTime;
    o.start(t0);
    // Piccola dissolvenza finale: senza, un troncamento netto produce un click
    // che a volume alto si sente più del beep stesso.
    g.gain.setValueAtTime(vol, t0 + Math.max(0, durataMs / 1000 - 0.02));
    g.gain.linearRampToValueAtTime(0, t0 + durataMs / 1000);
    o.stop(t0 + durataMs / 1000);
    return true;
  } catch {
    return false;
  }
}

// Suono di prova per la regolazione: due note, come il "via".
export function provaSuono() {
  sbloccaAudio();
  beep(880, 200);
  setTimeout(() => beep(1100, 220), 260);
}
