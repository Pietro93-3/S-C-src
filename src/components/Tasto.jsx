// ─── TASTO DELL'ESERCIZIO ─────────────────────────────────────────────────────
// Carichi, riscaldamento e recupero stanno in una riga sola sotto il nome. La
// pillola è alta 28, l'area da toccare 40.
import { ui, tabularNums } from "../lib/tokens.js";

export const pillola = { display: "flex", alignItems: "center", gap: 5, height: 28, minWidth: 0, borderRadius: 999, background: "#242428", fontSize: 13, fontWeight: 600, color: ui.t1, whiteSpace: "nowrap", ...tabularNums };
export const nudo = { display: "flex", alignItems: "center", height: 40, minWidth: 0, padding: 0, background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit" };

export function Tasto({ aperto, etichetta, onClick, children, stretto = false }) {
  return (
    <button onClick={onClick} aria-expanded={aperto} aria-label={etichetta} style={{ ...nudo, flexShrink: stretto ? 1 : 0 }}>
      <span style={{ ...pillola, padding: "0 10px", boxShadow: aperto ? `inset 0 0 0 1.5px ${ui.accent}` : "none" }}>{children}</span>
    </button>
  );
}

// Finisher e circuiti: lo stesso ▶ del recupero, accanto al nome
export function TastoCronometro({ onClick, testo = "Cronometro" }) {
  return (
    <button onClick={onClick} aria-label={testo} style={{ ...nudo, width: 40, justifyContent: "center", flexShrink: 0 }}>
      <span style={{ width: 30, height: 30, borderRadius: "50%", background: "rgba(207,239,50,0.14)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width="12" height="12" viewBox="0 0 12 12" fill={ui.accent} aria-hidden="true"><path d="M2.8 1.2v9.6L11 6z" /></svg>
      </span>
    </button>
  );
}
