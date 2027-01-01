// ─── COSA FARE IN UN CIRCUITO, NEL DIARIO ─────────────────────────────────────
// In vista la riga che dice di che lavoro si tratta; toccandola si apre il resto,
// una riga per voce: mentre ci si allena si legge un elenco.
import { useState } from "react";
import { ui } from "../lib/tokens.js";
import { rigaCircuito } from "../lib/rigaCircuito.js";
import { IconChevron } from "./icons.jsx";

export function Descrizione({ righe = [], versione }) {
  const [aperta, setAperta] = useState(false);
  // "Riscaldamento: 10 min" non dice che circuito è: in vista va il lavoro
  const k = Math.max(0, righe.findIndex(r => !/^riscaldamento/i.test(r)));
  const resto = k === 0 ? righe.slice(1) : righe;
  const altro = resto.length > 0 || !!versione;
  const riga = { fontSize: 13, color: ui.t2, lineHeight: 1.45, marginBottom: 2 };
  return (
    <>
      <button onClick={() => setAperta(a => !a)} aria-expanded={aperta} aria-label={`Come si fa: ${rigaCircuito(righe[k] || "")}`} disabled={!altro}
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, width: "100%", minHeight: 40, marginTop: -6, padding: 0, background: "transparent", border: "none", color: ui.t2, textAlign: "left", cursor: altro ? "pointer" : "default", fontFamily: "inherit" }}>
        <span style={{ minWidth: 0, fontSize: 13, fontWeight: 600, lineHeight: 1.35, color: ui.t1 }}>{rigaCircuito((righe[k] || "").replace(/:$/, ""))}</span>
        {altro && <span style={{ display: "inline-flex", flexShrink: 0, transform: aperta ? "rotate(180deg)" : "none", transition: "transform 0.15s" }}><IconChevron size={13} /></span>}
      </button>
      {aperta && (
        <div style={{ paddingBottom: 4 }}>
          {resto.map((r, i) => <div key={i} style={riga}>{rigaCircuito(r)}</div>)}
          {versione && <div style={{ ...riga, marginTop: resto.length ? 8 : 0 }}>{rigaCircuito(versione)}</div>}
        </div>
      )}
    </>
  );
}
