// ─── COLORE DELL'APP ──────────────────────────────────────────────────────────
// I colori nel codice restano scritti in lime e grigi neutri. In compilazione
// `strumenti/coloriDelTema.js` avvolge ogni testo che ne contiene uno in tinta(),
// che lo traduce nel colore scelto: così anche un componente nuovo segue il tema
// senza saperlo. I valori si leggono all'avvio, quindi cambiare colore ricarica l'app.
// Verde, arancione, rosso, blu del riposo e colori dei dati non cambiano mai.
export const TEMI = [
  { id: "lime",     nome: "Lime",     accento: "#CFEF32" },
  { id: "bianco",   nome: "Bianco",   accento: "#F2F1EC" },
  { id: "lilla",    nome: "Lilla",    accento: "#BCA5FF", fondo: [30, 20, 62], forza: 0.30 },
  { id: "ghiaccio", nome: "Ghiaccio", accento: "#84E1EC", fondo: [12, 34, 54], forza: 0.34 },
  { id: "rosa",     nome: "Rosa",     accento: "#FB9BD4", fondo: [56, 16, 44], forza: 0.26 },
];
const CHIAVE = "pb_colore";
const MAX_LIME = 239;                       // il canale più alto di #CFEF32
const DATI = new Set(["9BCB2E"]);           // colori che distinguono dati (Gambe)

const daHex = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
const inHex = c => "#" + c.map(n => Math.min(255, Math.max(0, Math.round(n))).toString(16).padStart(2, "0")).join("").toUpperCase();

function hsv([r, g, b]) {
  const M = Math.max(r, g, b), d = M - Math.min(r, g, b);
  const h = !d ? 0 : M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: M ? d / M : 0, v: M / 255 };
}
// "accento" (lime e i suoi toni scuri), "fondo" (i grigi quasi neri) o niente
export function ruolo(rgb) {
  const { h, s, v } = hsv(rgb);
  if (h >= 52 && h <= 90 && s > 0.35) return "accento";
  return s < 0.26 && v < 0.36 ? "fondo" : null;
}
function converti(rgb, tema) {
  const r = ruolo(rgb), M = Math.max(...rgb);
  if (r === "accento") return daHex(tema.accento.slice(1)).map(x => Math.min(255, Math.round(x * M / MAX_LIME)));
  if (r !== "fondo" || !tema.fondo) return rgb;
  const t = Math.max(...tema.fondo), f = tema.forza;
  return rgb.map((c, i) => Math.round(c * (1 - f) + M * 1.12 * f * tema.fondo[i] / t));
}

const COLORI = /#([0-9a-fA-F]{6})(?![0-9a-zA-Z])|rgba?\((\d+), ?(\d+), ?(\d+)/g;
export const haColoriDelTema = testo => [...testo.matchAll(COLORI)].some(m => (m[1] ? !DATI.has(m[1].toUpperCase()) && ruolo(daHex(m[1])) : ruolo([+m[2], +m[3], +m[4]]) === "accento"));

export function traduci(testo, tema) {
  if (!tema || tema.id === "lime") return testo;
  return testo.replace(COLORI, (tutto, hex, r, g, b) => {
    if (hex) return DATI.has(hex.toUpperCase()) ? tutto : inHex(converti(daHex(hex), tema));
    const c = [+r, +g, +b];
    return ruolo(c) === "accento" ? tutto.replace(/\d+, ?\d+, ?\d+/, converti(c, tema).join(",")) : tutto; // i veli neri restano neri
  });
}

function leggi() {
  try { const id = JSON.parse(localStorage.getItem(CHIAVE)); return TEMI.find(t => t.id === id) || TEMI[0]; } catch { return TEMI[0]; }
}
export const temaAttivo = leggi();
const fatti = new Map();
export function tinta(testo) {
  if (temaAttivo.id === "lime") return testo;
  if (!fatti.has(testo)) fatti.set(testo, traduci(testo, temaAttivo));
  return fatti.get(testo);
}

if (typeof document !== "undefined") {
  document.documentElement.style.setProperty("--accento", temaAttivo.accento);
  window.__scAccento = temaAttivo.accento;  // l'avviso di aggiornamento sta in index.html
}

// Dopo la ricarica si torna dov'era: nella stessa pagina delle impostazioni
const RITORNO = "sc_torna_a";
export const tornaA = (() => { try { const v = sessionStorage.getItem(RITORNO); sessionStorage.removeItem(RITORNO); return v; } catch { return null; } })();
export function scegliTema(id, ricarica = () => window.location.reload()) {
  if (id === temaAttivo.id || !TEMI.some(t => t.id === id)) return;
  try { localStorage.setItem(CHIAVE, JSON.stringify(id)); } catch { return; }
  ricaricaSu("aspetto", ricarica);
}
export function ricaricaSu(pagina, ricarica = () => window.location.reload()) {
  try { sessionStorage.setItem(RITORNO, pagina); } catch { /* si torna al diario */ }
  ricarica();
}
