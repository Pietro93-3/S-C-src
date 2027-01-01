// ─── SUONI E PREPARAZIONE ─────────────────────────────────────────────────────
// Si regolano una volta e poi basta: una riga sola che dice come stanno, e si apre
// con un tocco. `children`: quello che serve solo in quella schermata.
import { useState } from "react";
import { SuonoTimer } from "./SuonoTimer.jsx";
import { STILI, stileSuono, volumeTimer } from "../lib/suonoTimer.js";
import { ui, TAP_MIN } from "../lib/tokens.js";

const PREPARAZIONE = [0, 3, 5, 10]; // max 10": oltre non serve

export function PannelloSuoni({ prep, onPrep, children }) {
  return (
    <div style={{ paddingBottom: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <span style={{ fontSize: 13, color: ui.t3, marginRight: "auto" }}>Preparazione</span>
        {PREPARAZIONE.map(s => {
          const sel = prep === s;
          return (
            <button key={s} type="button" aria-pressed={sel} onClick={() => onPrep(s)}
              style={{ minWidth: TAP_MIN, minHeight: TAP_MIN, padding: "0 9px", background: sel ? `${ui.accent}22` : ui.inset, border: "none", borderRadius: 10, color: sel ? ui.accent : ui.t2, fontSize: 13, fontWeight: sel ? 650 : 500, cursor: "pointer", fontFamily: "inherit" }}>
              {s === 0 ? "subito" : `${s}"`}
            </button>
          );
        })}
      </div>
      <SuonoTimer />
      {children}
    </div>
  );
}

export function OpzioniTimer({ prep, onPrep, titolo = "Suoni e preparazione" }) {
  const [aperto, setAperto] = useState(false);
  const suono = volumeTimer() > 0 ? STILI.find(s => s.id === stileSuono())?.nome : "Muto";
  return (
    <div style={{ marginTop: 16, borderTop: `1px solid ${ui.hairline}`, textAlign: "left" }}>
      <button type="button" onClick={() => setAperto(a => !a)} aria-expanded={aperto}
        style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", minHeight: 52, padding: 0, background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
        <span style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 600, color: ui.t1 }}>{titolo}</span>
        {!aperto && <span style={{ fontSize: 13, color: ui.t2, whiteSpace: "nowrap" }}>{suono}, {prep ? `${prep}"` : "subito"}</span>}
        <span aria-hidden="true" style={{ fontSize: 15, color: ui.t3, transform: aperto ? "rotate(90deg)" : "none", transition: "transform 180ms ease-out" }}>›</span>
      </button>
      {aperto && (
        <PannelloSuoni prep={prep} onPrep={onPrep} />
      )}
    </div>
  );
}
