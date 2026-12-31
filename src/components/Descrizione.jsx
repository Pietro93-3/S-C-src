// ─── COSA FARE IN UN CIRCUITO, NEL DIARIO ─────────────────────────────────────
// La riga che dice di che lavoro si tratta sta accanto al cronometro; il resto si
// apre con "Come si fa", una riga per voce: mentre ci si allena si legge un elenco.
import { useState } from "react";
import { ui, TAP_MIN } from "../lib/tokens.js";
import { testoEn } from "../lib/nomiEsercizi.js";
import { IconChevron } from "./icons.jsx";

export function Descrizione({ righe = [], versione, tasto }) {
  const [aperta, setAperta] = useState(false);
  // "Riscaldamento: 10 min" non dice che circuito è: in vista va il lavoro
  const k = Math.max(0, righe.findIndex(r => !/^riscaldamento/i.test(r)));
  const resto = k === 0 ? righe.slice(1) : righe;
  const riga = { fontSize: 13, color: ui.t2, lineHeight: 1.45, marginBottom: 2 };
  return (
    <>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <span style={{ minWidth: 0, fontSize: 13, fontWeight: 600, lineHeight: 1.35, color: ui.t1 }}>{testoEn((righe[k] || "").replace(/:$/, ""))}</span>
        {tasto}
      </div>
      {(resto.length > 0 || versione) && (
        <button onClick={() => setAperta(a => !a)} aria-expanded={aperta}
          style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", minHeight: TAP_MIN, margin: "-4px 0", padding: 0, background: "transparent", border: "none", color: ui.t2, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
          Come si fa
          <span style={{ display: "inline-flex", transform: aperta ? "rotate(180deg)" : "none", transition: "transform 0.15s" }}><IconChevron size={13} /></span>
        </button>
      )}
      {aperta && (
        <div style={{ paddingBottom: 4 }}>
          {resto.map((r, i) => <div key={i} style={riga}>{testoEn(r)}</div>)}
          {versione && <div style={{ ...riga, marginTop: resto.length ? 8 : 0 }}>{testoEn(versione)}</div>}
        </div>
      )}
    </>
  );
}
