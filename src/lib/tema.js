// ─── COLORE DELL'APP ──────────────────────────────────────────────────────────
// I colori nel codice restano scritti in lime e grigi neutri. In compilazione
// `strumenti/coloriDelTema.js` avvolge ogni testo che ne contiene uno in tinta(),
// che lo traduce nel colore scelto: così anche un componente nuovo segue il tema
// senza saperlo. I valori si leggono all'avvio, quindi cambiare colore ricarica l'app.
// Verde, arancione, rosso, blu del riposo e colori dei dati non cambiano mai: su Carta, che è
// chiara, si scuriscono soltanto quel che serve a leggerli.
//
// Gli ultimi quattro hanno `neutri`: una scala per TUTTI i grigi, testi compresi. Ogni riga è
// [luminosità del grigio scritto nel codice, colore che prende]. Con `chiaro` la scala è rovesciata.
// "#FFFFFF" resta bianco in ogni tema: è il testo sopra un tasto rosso.
const GRAZIE = 'h1,h2,h3,[style*="font-weight: 7"]:not([style*="Oswald"]),[style*="font-weight: 8"]:not([style*="Oswald"]){font-family:ui-serif,"Noto Serif",serif!important}';
const MACCHINA = '*:not([style*="Oswald"]):not([style*="font-display"]){font-family:ui-monospace,"Droid Sans Mono","Roboto Mono",monospace!important;letter-spacing:-.06em!important}[style*="border-radius"]:not([style*="50%"]){border-radius:3px!important}';
export const TEMI = [
  { id: "lime",     nome: "Lime",     accento: "#CFEF32" },
  { id: "bianco",   nome: "Bianco",   accento: "#F2F1EC" },
  { id: "lilla",    nome: "Lilla",    accento: "#BCA5FF", fondo: [30, 20, 62], forza: 0.30 },
  { id: "ghiaccio", nome: "Ghiaccio", accento: "#84E1EC", fondo: [12, 34, 54], forza: 0.34 },
  { id: "rosa",     nome: "Rosa",     accento: "#FB9BD4", fondo: [56, 16, 44], forza: 0.26 },
  { id: "carta", nome: "Carta", nota: "Chiara, verde bosco", accento: "#1F5C46", inchiostro: "#FFFFFF", chiaro: true,
    neutri: [[0, "#F4F0E7"], [0.052, "#F4F0E7"], [0.07, "#FFFDF8"], [0.1, "#EEE9DD"], [0.36, "#CDC6B6"], [0.5, "#7C7568"], [0.6, "#625C51"], [0.72, "#565146"], [0.96, "#1C1E1B"]] },
  { id: "cobalto", nome: "Cobalto", nota: "Blu notte", accento: "#7AA2FF", inchiostro: "#080E28",
    neutri: [[0, "#060916"], [0.052, "#070B1A"], [0.07, "#0F152C"], [0.1, "#171F3E"], [0.36, "#3A4670"], [0.6, "#8C99BE"], [0.72, "#A6B1D0"], [0.96, "#EEF2FF"]] },
  { id: "tramonto", nome: "Tramonto", nota: "Prugna e pesca, titoli da libro", accento: "#FFAA8C", inchiostro: "#2D0E14", css: GRAZIE,
    neutri: [[0, "#190D1B"], [0.052, "#1B0E1D"], [0.07, "#29172A"], [0.1, "#362035"], [0.36, "#62425C"], [0.6, "#BB9BAF"], [0.72, "#CDB0C0"], [0.96, "#FFF0E8"]] },
  { id: "terminale", nome: "Terminale", nota: "Nero puro, caratteri da computer", accento: "#5EF0B2", inchiostro: "#00140C", css: MACCHINA,
    neutri: [[0, "#000000"], [0.052, "#000000"], [0.07, "#0B0E0D"], [0.1, "#141917"], [0.36, "#2D3834"], [0.6, "#82988F"], [0.72, "#9AAEA6"], [0.96, "#E2F0EA"]] },
];
const CHIAVE = "pb_colore";
const MAX_LIME = 239;                       // il canale più alto di #CFEF32
const DATI = new Set(["9BCB2E"]);           // colori che distinguono dati (Gambe)
const INCHIOSTRI = new Set(["1A1A00", "14160A"]); // il testo sopra l'accento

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

// ── I temi con una scala loro ──
const mescola = (a, b, k) => a.map((x, i) => Math.round(x + (b[i] - x) * k));
const lum = c => c.map(x => x / 255).map(x => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
export const contrasto = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
function suScala(v, scala) {
  const i = scala.findIndex(([q]) => v <= q);
  if (i < 0) return daHex(scala.at(-1)[1].slice(1));
  if (!i) return daHex(scala[0][1].slice(1));
  const [q0, a] = scala[i - 1], [q1, b] = scala[i];
  return mescola(daHex(a.slice(1)), daHex(b.slice(1)), (v - q0) / (q1 - q0));
}
// Un colore che dice qualcosa, scurito finché si legge sulla carta
function leggibile(rgb, tema) {
  const carta = daHex(tema.neutri[0][1].slice(1));
  let c = rgb;
  for (let k = 0.95; contrasto(c, carta) < 4.6 && k > 0.1; k -= 0.05) c = rgb.map(x => Math.round(x * k));
  return c;
}
function convertiScala(hex, tema) {
  const rgb = daHex(hex), { s, v } = hsv(rgb), acc = daHex(tema.accento.slice(1)), dato = DATI.has(hex);
  if (hex === "FFFFFF") return rgb;
  if (INCHIOSTRI.has(hex)) return daHex(tema.inchiostro.slice(1));
  if (!dato && ruolo(rgb) === "accento") {
    // I lime spenti: l'accento verso il fondo, che sulla carta è chiaro
    return tema.chiaro ? (v > 0.85 ? acc : mescola(acc, daHex(tema.neutri[0][1].slice(1)), 0.4 + (1 - v) * 0.55)) : v > 0.6 ? acc.map(x => Math.min(255, Math.round((x * v * 255) / MAX_LIME))) : mescola(daHex(tema.neutri[0][1].slice(1)), acc, v);
  }
  if (!dato && s < 0.26) return suScala(v, tema.neutri);
  if (!tema.chiaro) return rgb;
  return v < 0.2 ? daHex(tema.neutri[2][1].slice(1)) : leggibile(rgb, tema); // i verdi e i rossi quasi neri sono testo sopra un tasto pieno
}
// `solo`: il colore è tutto il testo, quindi è un velo sulla pagina; altrimenti è un'ombra
function veloScala(c, a, tema, solo) {
  const { v } = hsv(c);
  if (ruolo(c) === "accento") return [daHex(tema.accento.slice(1)), a];
  if (!tema.chiaro) return [c, a];
  if (v > 0.9 && hsv(c).s < 0.1) return [[70, 60, 40], Math.min(1, a * 1.6)];
  if (v < 0.1) return [[60, 52, 38], a * (solo ? 0.65 : 0.3)];
  return [c, a];
}

const COLORI = /#([0-9a-fA-F]{6})(?![0-9a-zA-Z])|rgba?\((\d+), ?(\d+), ?(\d+)/g;
const CON_ALFA = /#([0-9a-fA-F]{6})(?![0-9a-zA-Z])|rgba?\((\d+), ?(\d+), ?(\d+)(?:, ?([\d.]+))?\)/g;
export const haColoriDelTema = testo => [...testo.matchAll(COLORI)].some(m => m[1]?.toUpperCase() !== "FFFFFF");

export function traduci(testo, tema) {
  if (!tema || tema.id === "lime") return testo;
  if (tema.neutri) {
    return testo.replace(CON_ALFA, (tutto, hex, r, g, b, a) => {
      if (hex) return inHex(convertiScala(hex.toUpperCase(), tema));
      const [c, z] = veloScala([+r, +g, +b], a == null ? 1 : +a, tema, testo.trim() === tutto);
      return `rgba(${c.join(",")},${Math.round(z * 1000) / 1000})`;
    });
  }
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
// Lo schermo del timer a colore pieno (components/SchermoFase.jsx). Il riposo è scuro dove il lavoro
// è acceso, e chiaro su Carta, dove l'accento è scuro: si distinguono anche con un tema blu o
// senza vedere bene i colori.
const fase = (fondo, testo) => ({ fondo, testo, pista: `rgba(${daHex(testo.slice(1)).join(",")},0.2)` });
export const FASI = {
  lavoro: fase(temaAttivo.accento, temaAttivo.inchiostro || "#1A1A00"),
  riposo: temaAttivo.chiaro ? fase("#BCD8F4", "#0E2A47") : fase("#12407A", "#FFFFFF"),
  preparati: fase("#F0883E", "#201005"),
  sforzo: fase("#F0883E", "#201005"),
};
const fatti = new Map();
export function tinta(testo) {
  if (temaAttivo.id === "lime") return testo;
  if (!fatti.has(testo)) fatti.set(testo, traduci(testo, temaAttivo));
  return fatti.get(testo);
}

if (typeof document !== "undefined") {
  document.documentElement.style.setProperty("--accento", temaAttivo.accento);
  window.__scAccento = temaAttivo.accento;  // l'avviso di aggiornamento sta in index.html
  window.__scInchiostro = temaAttivo.inchiostro;
  if (temaAttivo.neutri) {
    const stile = document.createElement("style");
    // Sull'iPhone l'ora e la batteria sono sempre bianche: sulla carta serve una striscia scura dietro
    stile.textContent = (temaAttivo.css || "") + (temaAttivo.chiaro ? `body::before{content:"";position:fixed;top:0;left:0;right:0;height:env(safe-area-inset-top,0px);background:${temaAttivo.accento};z-index:2147483000;pointer-events:none}` : "");
    document.head.append(stile);
  }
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
