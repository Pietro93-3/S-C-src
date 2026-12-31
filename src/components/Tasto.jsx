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
