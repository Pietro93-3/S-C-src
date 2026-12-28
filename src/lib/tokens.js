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
  textPrimary:   "#F2F3F5",
  textSecondary: "#A3A9B1", // ratio ~7:1 su surface1 — sotto AA non si va
  textTertiary:  "#8B9199", // solo per testo grande/non essenziale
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
// Sei grandezze: 13 · 15 · 17 · 20 · 26 · 34. Oltre solo le cifre giganti (cronometro, totale del
// giorno). Mai sotto i 13. Lo controlla `stile_unico.test.js`.
export const font = {
  family: "-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif",
  // Oswald (definito in styles.css): per numeri chiave, titoli e wordmark
  displayFamily: "'Oswald', 'Segoe UI', system-ui, sans-serif",
  display:    { fontSize: 34, fontWeight: 700, lineHeight: 1.0,  letterSpacing: "-0.02em" },
  h1:         { fontSize: 26, fontWeight: 700, lineHeight: 1.1,  letterSpacing: "-0.01em" },
  h2:         { fontSize: 20, fontWeight: 700, lineHeight: 1.2 },
  h3:         { fontSize: 15, fontWeight: 600, lineHeight: 1.3 },
  body:       { fontSize: 15, fontWeight: 400, lineHeight: 1.5 },
  bodyStrong: { fontSize: 15, fontWeight: 600, lineHeight: 1.5 },
  caption:    { fontSize: 13, fontWeight: 400, lineHeight: 1.4 },
  label:      { fontSize: 13, fontWeight: 600, lineHeight: 1.2, letterSpacing: "0.04em", textTransform: "uppercase" },
};

// Cifre a larghezza fissa: da applicare a QUALSIASI numero che vive in colonna o
// che cambia a runtime (kg, rep, 1RM, percentuali, totali) così le colonne restano
// allineate e i numeri non "ballano" mentre si aggiornano.
export const tabularNums = { fontVariantNumeric: "tabular-nums" };

// ── SPAZIATURA (griglia 4px) ──────────────────────────────────────────────────

// ── RADIUS ────────────────────────────────────────────────────────────────────

// ── OMBRE / ELEVAZIONE ────────────────────────────────────────────────────────

// ── MOTION ────────────────────────────────────────────────────────────────────

// ── MIN TAP TARGET (WCAG 2.2 / Apple HIG) ─────────────────────────────────────
export const TAP_MIN = 44;

// ══ LINGUAGGIO 2026 ═══════════════════════════════════════════════════════════
// Nuovo strato visivo, in corso di adozione schermata per schermata (per ora
// Progressi e Nutrizione). Vive accanto ai token storici invece di sostituirli:
// cambiare `color`/`font` di colpo avrebbe toccato venti viste in un colpo solo,
// con 739 test da riverificare e nessun modo di tornare indietro per gradi.
//
// Le quattro decisioni che lo definiscono, e il problema che risolvono:
//
//  1. UN NUMERO PROTAGONISTA per schermata. Prima quattro valori stavano
//     affiancati a 17 px: il totale calorie pesava quanto la durata della
//     seduta, e la schermata non diceva qual era la cosa importante.
//  2. L'ACCENTO È RARO. Il lime marcava titoli, numeri, bordi attivi e barre.
//     Quando tutto è evidenziato non lo è niente. Ora compare al massimo due
//     volte per schermata: su ciò che va fatto adesso e su ciò che è cambiato.
//  3. NIENTE BORDI. Card dentro card con cornice a un pixel: su 375 px se ne
//     perdevano quasi 30 solo di bordi. La gerarchia la fanno spazio e peso.
//  4. ETICHETTE IN TONDO. Il maiuscoletto spaziato a 9-10 px è il dettaglio
//     che più invecchia un'interfaccia. Resta solo per i titoli di sezione.

export const ui = {
  // Superfici: fondo più profondo del precedente #0A0A0B. Su OLED il nero
  // quasi puro fa sparire i bordi dello schermo e la card sembra sospesa.
  bg:       "#08090A",
  card:     "#101114",
  card2:    "#17181C",
  inset:    "#0C0D0F",   // tracce incassate, campi
  hairline: "rgba(255,255,255,0.055)",

  // Testo: il bianco e due grigi, tutti leggibili sulle card (contrasto 5:1 o più)
  t1: "#F2F3F5",
  t2: "#A3A9B1",
  t3: "#8B9199",
  t4: "#8B9199",   // come t3: il quarto grigio non si leggeva

  accent: color.accent,     // resta la firma: cambia la frequenza, non la tinta
  blue:   "#5B8DFF",
  teal:   "#10A183",
  orange: "#D9713C",
  green:  "#3FB950",
  red:    "#F0625A",
};

export const radiusUi = { card: 24, tight: 18, chip: 12, pill: 999 };

// Margine schermo 22 px (era 14): è la voce che da sola cambia di più la
// percezione di qualità. Respiro fra blocchi 28 px (era 11).
export const spaceUi = { screen: 22, block: 28, card: 22, row: 16, gap: 12 };

export const typeUi = {
  hero:    { fontSize: 60, fontWeight: 600, letterSpacing: "-0.045em", lineHeight: 0.9, ...tabularNums },
  metric:  { fontSize: 34, fontWeight: 600, letterSpacing: "-0.032em", lineHeight: 1,   ...tabularNums },
  metricS: { fontSize: 26, fontWeight: 600, letterSpacing: "-0.025em", lineHeight: 1.05, ...tabularNums },
  title:   { fontSize: 26, fontWeight: 600, letterSpacing: "-0.028em", lineHeight: 1.1 },
  section: { fontSize: 17, fontWeight: 550, letterSpacing: "-0.015em", lineHeight: 1.25 },
  body:    { fontSize: 15, fontWeight: 400, lineHeight: 1.6 },
  label:   { fontSize: 13, fontWeight: 450, lineHeight: 1.5 },
  meta:    { fontSize: 13, fontWeight: 400, lineHeight: 1.5 },
  // L'unico superstite del maiuscoletto: titoli di sezione, dove serve a
  // separare senza disegnare una riga.
  kicker:  { fontSize: 13, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase" },
};

// Card senza bordo. La separazione la fa il salto di superficie; il raggio
// grande e l'assenza di cornice sono ciò che distingue una card premium da un
// riquadro.
export const cardUi = {
  background: ui.card,
  borderRadius: radiusUi.card,
  padding: spaceUi.card,
  marginBottom: spaceUi.gap,
};

// ── STILI COMPONENTE PRECONFEZIONATI (riuso) ──────────────────────────────────

