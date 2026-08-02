// ─── DESIGN SYSTEM — TOKEN CENTRALIZZATI ──────────────────────────────────────
// Fonte di verità unica per colori, tipografia, spaziatura, radius, ombre, motion.
// Ogni componente deve importare da qui: nessun valore hardcoded sparso nel codice.
// Tema scuro (l'app è dark-only). Tutti i contrasti testo verificati WCAG AA.

// ── COLORI ────────────────────────────────────────────────────────────────────
export const color = {
  // Superfici (scala neutra coerente, profondità crescente)
  bg:          "#0A0A0B", // sfondo app
  surface1:    "#141416", // card livello 1
  surface2:    "#1C1C1F", // card livello 2 / elevata
  surface3:    "#242428", // input, elementi interattivi
  // Bordi e divisori
  border:      "#2A2A2E", // bordo sottile
  borderStrong:"#3A3A40", // bordo marcato
  divider:     "#222226", // separatori interni
  // Testo (contrasto AA su superfici scure)
  textPrimary:   "#FFFFFF",
  textSecondary: "#A1A1AA", // ratio ~7:1 su surface1 — era #888 (sotto AA)
  textTertiary:  "#71717A", // solo per testo grande/non essenziale
  // Accento (signature del brand)
  accent:        "#CFEF32", // lime
  accentPressed: "#B8D62C",
  accentText:    "#111111", // testo su sfondo accento
  // Stati (ricalibrati, non Flat-UI)
  success: "#3FB950",
  warning: "#F0883E",
  danger:  "#F85149",
  info:    "#58A6FF",
  // Stati interattivi
  disabled:   "#3A3A40",
  focusRing:  "#CFEF32",
  hoverOverlay:  "rgba(255,255,255,0.04)",
  pressedOverlay:"rgba(0,0,0,0.20)",
};

// Colori grafici (serie 1RM, gruppi) — derivati dalla palette, coerenti.
export const chartColor = {
  squat: "#CFEF32",
  bench: "#58A6FF",
  dead:  "#3FB950",
  grid:  "#2A2A2E",
  axis:  "#71717A",
};

// Colori sezione — palette coerente per tutte le aree dell'app.
export const sectionColor = {
  hic:       "#F0883E", // arancione — condizionamento anaerobico
  endurance: "#58A6FF", // blu — lavoro aerobico
  se:        "#C084FC", // viola — circuiti forza-resistenza
  timer:     "#2DD4BF", // teal — timer/strumenti
  wod:       "#F0883E", // arancione — benchmark
  // ── Famiglie di protocolli: colore condiviso per famiglia, collisioni risolte ──
  fighter:   "#F0883E", // arancione — Titano forza (2)
  operator:  "#F0883E", // arancione — Titano forza (3) · era lime (in conflitto con l'accento app)
  zulu:      "#F0883E", // arancione — Titano forza (4) · era lime
  gladiator: "#F472B6", // rosa — forza alta intensità
  zeus:      "#FBBF24", // ambra — potenza · era arancione (in conflitto coi Titano)
  kratos:    "#2DD4BF", // teal — forza + condizionamento
  atlante:   "#58A6FF", // blu — resistenza
  ares:      "#F85149", // rosso — forza + CBI
  bloccobase:"#3FB950", // verde — reset / capacità di lavoro
  fr:        "#C084FC", // viola — circuiti forza-resistenza (come la sezione FR)
  wcblock:   "#22D3EE", // ciano — work capacity · era teal (in conflitto con Kratos)
  ipertrofia:"#B47FE0", // viola — blocco mass
  superprog: "#E879F9", // magenta — super programmi periodizzati · era arancione
  blocco1:   "#58A6FF", // blu — base building
};

// ── TIPOGRAFIA ───────────────────────────────────────────────────────────────
// Scala modulare. Mai sotto i 12px. Peso 400 per il corpo (crea contrasto).
export const font = {
  family: "-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif",
  // Oswald (definito in styles.css): per numeri chiave, titoli e wordmark
  displayFamily: "'Oswald', 'Segoe UI', system-ui, sans-serif",
  display:    { fontSize: 36, fontWeight: 800, lineHeight: 1.0,  letterSpacing: "-0.02em" },
  h1:         { fontSize: 28, fontWeight: 700, lineHeight: 1.1,  letterSpacing: "-0.01em" },
  h2:         { fontSize: 20, fontWeight: 700, lineHeight: 1.2 },
  h3:         { fontSize: 16, fontWeight: 600, lineHeight: 1.3 },
  body:       { fontSize: 15, fontWeight: 400, lineHeight: 1.5 },
  bodyStrong: { fontSize: 15, fontWeight: 600, lineHeight: 1.5 },
  caption:    { fontSize: 13, fontWeight: 400, lineHeight: 1.4 },
  label:      { fontSize: 12, fontWeight: 600, lineHeight: 1.2, letterSpacing: "0.04em", textTransform: "uppercase" },
};

// Cifre a larghezza fissa: da applicare a QUALSIASI numero che vive in colonna o
// che cambia a runtime (kg, rep, 1RM, percentuali, totali) così le colonne restano
// allineate e i numeri non "ballano" mentre si aggiornano.
export const tabularNums = { fontVariantNumeric: "tabular-nums" };

// ── SPAZIATURA (griglia 4px) ──────────────────────────────────────────────────
export const space = {
  xs: 4, sm: 8, md: 12, lg: 16, xl: 20, "2xl": 24, "3xl": 32, "4xl": 40, "5xl": 48,
};

// ── RADIUS ────────────────────────────────────────────────────────────────────
export const radius = {
  sm: 8, md: 12, lg: 16, xl: 20, pill: 999,
};

// ── OMBRE / ELEVAZIONE ────────────────────────────────────────────────────────
export const shadow = {
  card: "0 1px 3px rgba(0,0,0,0.3)",
  elevated: "0 4px 16px rgba(0,0,0,0.5)",
  nav: "0 -4px 16px rgba(0,0,0,0.4)",
};

// ── MOTION ────────────────────────────────────────────────────────────────────
export const motion = {
  fast: "120ms ease-out",
  base: "180ms ease-out",
  slow: "250ms ease-out",
};

// ── MIN TAP TARGET (WCAG 2.2 / Apple HIG) ─────────────────────────────────────
export const TAP_MIN = 44;

// ── STILI COMPONENTE PRECONFEZIONATI (riuso) ──────────────────────────────────
// Card standard: superficie 1, bordo sottile, radius md, padding lg.
export const cardStyle = {
  background: color.surface1,
  borderRadius: radius.md,
  border: `1px solid ${color.border}`,
  padding: space.lg,
};

// Titolo di card (label uppercase).
export const cardTitleStyle = {
  ...font.label,
  color: color.textSecondary,
  marginBottom: space.md,
};

// Pulsante primario (accento).
export const btnPrimary = {
  background: color.accent,
  color: color.accentText,
  border: "none",
  borderRadius: radius.md,
  padding: `${space.md}px ${space["2xl"]}px`,
  fontSize: font.bodyStrong.fontSize,
  fontWeight: 800,
  fontFamily: font.family,
  cursor: "pointer",
  minHeight: TAP_MIN,
  transition: `transform ${motion.fast}, background ${motion.fast}`,
};

// Pulsante secondario (ghost con bordo accento).
export const btnGhost = {
  background: "transparent",
  color: color.accent,
  border: `1px solid ${color.accent}`,
  borderRadius: radius.sm,
  padding: `${space.sm}px ${space.lg}px`,
  fontSize: font.caption.fontSize,
  fontWeight: 700,
  fontFamily: font.family,
  cursor: "pointer",
  minHeight: TAP_MIN,
  transition: `background ${motion.fast}`,
};

// Input di testo/numero.
export const inputStyle = {
  width: "100%",
  background: color.surface3,
  border: `1px solid ${color.border}`,
  borderRadius: radius.sm,
  color: color.textPrimary,
  fontSize: font.body.fontSize,
  padding: `${space.md}px ${space.md}px`,
  fontFamily: font.family,
  boxSizing: "border-box",
  minHeight: TAP_MIN,
  transition: `border-color ${motion.fast}`,
};
