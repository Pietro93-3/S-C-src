// ─── DESIGN SYSTEM — TOKEN CENTRALIZZATI ──────────────────────────────────────
// Fonte di verità unica per colori, tipografia, spaziatura, radius, ombre, motion.
// Ogni componente deve importare da qui: nessun valore hardcoded sparso nel codice.
// Tema scuro (l'app è dark-only). Tutti i contrasti testo verificati WCAG AA.

// ── COLORI ────────────────────────────────────────────────────────────────────
export const color = {
  bg:          "#0A0A0B", // sfondo app
  accent:        "#CFEF32", // lime
};

// ── TIPOGRAFIA ───────────────────────────────────────────────────────────────
// Sei grandezze: 13 · 15 · 17 · 20 · 26 · 34. Oltre solo le cifre giganti (cronometro, totale del
// giorno). Mai sotto i 13. Lo controlla `stile_unico.test.js`.
export const font = {
  // Oswald (definito in styles.css): per numeri chiave, titoli e wordmark
  displayFamily: "'Oswald', 'Segoe UI', system-ui, sans-serif",
  body:       { fontSize: 15, fontWeight: 400, lineHeight: 1.5 },
  label:      { fontSize: 13, fontWeight: 600, lineHeight: 1.2, letterSpacing: "0.04em", textTransform: "uppercase" },
};

// Cifre a larghezza fissa: da applicare a QUALSIASI numero che vive in colonna o
// che cambia a runtime (kg, rep, 1RM, percentuali, totali) così le colonne restano
// allineate e i numeri non "ballano" mentre si aggiornano.
export const tabularNums = { fontVariantNumeric: "tabular-nums" };

// ── MIN TAP TARGET (WCAG 2.2 / Apple HIG) ─────────────────────────────────────
export const TAP_MIN = 44;

// ══ LINGUAGGIO 2026 ═══════════════════════════════════════════════════════════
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
  orange: "#D9713C",
  green:  "#3FB950",
  red:    "#F0625A",
};

export const radiusUi = { card: 24, tight: 18, chip: 12, pill: 999 };

// Margine schermo 22 px (era 14): è la voce che da sola cambia di più la
// percezione di qualità. Respiro fra blocchi 28 px (era 11).
export const spaceUi = { screen: 22, block: 28, card: 22, row: 16, gap: 12 };

export const typeUi = {
  title:   { fontSize: 26, fontWeight: 600, letterSpacing: "-0.028em", lineHeight: 1.1 },
  section: { fontSize: 17, fontWeight: 550, letterSpacing: "-0.015em", lineHeight: 1.25 },
  body:    { fontSize: 15, fontWeight: 400, lineHeight: 1.6 },
  label:   { fontSize: 13, fontWeight: 450, lineHeight: 1.5 },
  meta:    { fontSize: 13, fontWeight: 400, lineHeight: 1.5 },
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
