// ─── PEZZI COMUNI DI NUTRIZIONE ───────────────────────────────────────────────
import { useIndietro } from "./useIndietro.js";
import { useEffect, useRef } from "react";
import { ui, radiusUi, typeUi, TAP_MIN } from "../lib/tokens.js";

// Tinte dei macro verificate per il daltonismo, schiarite quanto basta a leggersi
// sul fondo scuro anche in una barra sottile.
export const C_CARB = "#2BC4A3", C_PROT = "#5B8DFF", C_GRAS = "#E98B5B";
export const MACRO = [["prot", "Proteine", C_PROT], ["carb", "Carboidrati", C_CARB], ["gras", "Grassi", C_GRAS]];

export const card = { background: ui.card2, borderRadius: 16 };
export const field = { background: ui.inset, border: "1px solid #3A3A40", borderRadius: radiusUi.chip, color: ui.t1, fontSize: 15, padding: "11px 12px", fontFamily: "inherit", boxSizing: "border-box", width: "100%" };
export const lbl = { display: "block", fontSize: 15, color: ui.t2, marginBottom: 6 };
export const titolo = { fontSize: 17, fontWeight: 600, color: ui.t1, letterSpacing: "-0.01em", margin: 0 };
export const testo = { fontSize: 15, color: ui.t2, lineHeight: 1.5, margin: 0 };
export const primario = { width: "100%", minHeight: 52, border: "none", borderRadius: 16, background: ui.accent, color: "#0B0C0D", fontSize: 17, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" };

export const virgola = (n, dec = 1) => Number(n).toLocaleString("it-IT", { minimumFractionDigits: 0, maximumFractionDigits: dec });
export const conSegno = (n, dec = 1) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${virgola(Math.abs(n), dec)}`;

export function Segmento({ valore, onChange, opzioni, etichetta }) {
  return (
    <div role="group" aria-label={etichetta} style={{ display: "flex", gap: 6 }}>
      {opzioni.map(([id, label]) => {
        const sel = valore === id;
        return (
          <button key={id} onClick={() => onChange(id)} aria-pressed={sel}
            style={{ flex: "1 1 auto", minHeight: 48, padding: "0 6px", borderRadius: 14, border: `2px solid ${sel ? ui.accent : "transparent"}`, background: sel ? "rgba(207,239,50,0.12)" : ui.card2, color: sel ? ui.t1 : ui.t2, fontSize: 15, fontWeight: sel ? 600 : 500, cursor: "pointer", fontFamily: "inherit" }}>
            {label}
          </button>
        );
      })}
    </div>
  );
}

// Riga che apre una pagina: a destra il valore attuale, così spesso non serve aprirla
export function RigaPagina({ label, valore, onClick, ultima }) {
  return (
    <button onClick={onClick}
      style={{ width: "100%", minHeight: 52, display: "flex", alignItems: "center", gap: 10, border: "none", borderBottom: ultima ? "none" : `1px solid ${ui.hairline}`, background: "transparent", padding: 0, color: ui.t1, fontSize: 15, textAlign: "left", cursor: "pointer", fontFamily: "inherit" }}>
      <span style={{ flex: 1 }}>{label}</span>
      {valore && <span style={{ color: ui.t2, fontSize: 15 }}>{valore}</span>}
      <span aria-hidden="true" style={{ color: ui.t2, fontSize: 20 }}>›</span>
    </button>
  );
}

export function PaginaInterna({ indietro, onIndietro, nome, children }) {
  // Si apre da righe in fondo alla pagina: senza, ci si ritrova a metà della nuova
  useIndietro(onIndietro);
  const cima = useRef(null);
  useEffect(() => { cima.current?.scrollIntoView?.({ block: "start" }); }, [nome]);
  return (
    <>
      <button onClick={onIndietro} ref={cima}
        style={{ scrollMarginTop: "calc(env(safe-area-inset-top, 0px) + 12px)", minHeight: TAP_MIN, background: "transparent", border: "none", padding: 0, color: ui.accent, fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>‹ {indietro}</button>
      <h1 style={{ ...typeUi.section, fontSize: 20, fontWeight: 700, color: ui.t1, margin: "4px 0 18px" }}>{nome}</h1>
      {children}
    </>
  );
}
