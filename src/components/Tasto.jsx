// ─── TASTO DELL'ESERCIZIO ─────────────────────────────────────────────────────
// Carichi, riscaldamento e recupero stanno in una riga sola sotto il nome. La
// pillola è alta 34, l'area da toccare 44.
import { ui, tabularNums, TAP_MIN } from "../lib/tokens.js";

export const pillola = { display: "flex", alignItems: "center", gap: 5, height: 34, minWidth: 0, borderRadius: 999, background: "#242428", fontSize: 13, fontWeight: 600, color: ui.t1, whiteSpace: "nowrap", ...tabularNums };
export const nudo = { display: "flex", alignItems: "center", height: TAP_MIN, minWidth: 0, padding: 0, background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit" };

export function Tasto({ aperto, etichetta, onClick, children, stretto = false }) {
  return (
    <button onClick={onClick} aria-expanded={aperto} aria-label={etichetta} style={{ ...nudo, flexShrink: stretto ? 1 : 0 }}>
      <span style={{ ...pillola, padding: "0 10px", boxShadow: aperto ? `inset 0 0 0 1.5px ${ui.accent}` : "none" }}>{children}</span>
    </button>
  );
}

// Finisher e circuiti: lo stesso ▶ del recupero
export function TastoCronometro({ onClick, testo = "Cronometro", fondo = "#242428" }) {
  return (
    <button onClick={onClick} style={{ ...nudo, flexShrink: 0 }}>
      <span style={{ ...pillola, padding: "0 13px", gap: 7, background: fondo }}>
        {testo}<svg width="11" height="11" viewBox="0 0 12 12" fill={ui.accent} aria-hidden="true"><path d="M2.5 1.2v9.6L10.8 6z" /></svg>
      </span>
    </button>
  );
}
