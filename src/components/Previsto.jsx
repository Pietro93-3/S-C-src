// Un pasto del programma: non conta finché non si dice di averlo mangiato.
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { totaliVoci, r0 } from "../lib/nutrizione.js";
import { ui } from "../lib/tokens.js";

const tasto = { flex: 1, minHeight: 44, border: "none", borderRadius: 12, fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" };

export function Previsto({ nome, voci, futuro, onMangiato, onAltro, onTogli }) {
  return (
    <div style={{ border: "1px dashed #4A4F57", borderRadius: 16, padding: "14px 18px" }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
        <span style={{ flex: 1, fontSize: 17, fontWeight: 600, color: ui.t1 }}>{nome}</span>
        <span style={{ fontSize: 15, color: ui.t2 }}>previste {r0(totaliVoci(voci).kcal)} kcal</span>
      </div>
      <div style={{ marginTop: 4, fontSize: 15, lineHeight: 1.5, color: ui.t2, overflowWrap: "anywhere" }}>{voci.map(v => [v.nome, v.qta].filter(Boolean).join(" ")).join(", ")}</div>
      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        {futuro ? <button onClick={onTogli} aria-label={`Togli ${nome} dal programma`} style={{ ...tasto, background: ui.card2, color: ui.t1 }}>Togli</button> : (
          <>
            <button onClick={onMangiato} aria-label={`${nome}: mangiato`} style={{ ...tasto, background: "rgba(207,239,50,0.14)", color: ui.accent }}>Mangiato</button>
            <button onClick={onAltro} aria-label={`${nome}: ho mangiato altro`} style={{ ...tasto, background: ui.card2, color: ui.t1 }}>Altro</button>
          </>
        )}
      </div>
    </div>
  );
}

// "Annulla" per qualche secondo; in Nutrizione sta sopra il tasto "Aggiungi cibo". tolto: { testo, rimetti }
export function Annulla({ tolto, onFine, basso = 170 }) {
  useEffect(() => { if (!tolto) return; const t = setTimeout(onFine, 6000); return () => clearTimeout(t); }, [tolto]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!tolto) return null;
  return createPortal(
    <div role="status" style={{ position: "fixed", left: 12, right: 12, bottom: `calc(${basso}px + env(safe-area-inset-bottom, 0px))`, maxWidth: 456, margin: "0 auto", zIndex: 290, display: "flex", alignItems: "center", gap: 8, background: "#26282D", borderRadius: 16, padding: "6px 8px 6px 18px", boxShadow: "0 12px 40px rgba(0,0,0,.6)" }}>
      <span style={{ flex: 1, minWidth: 0, fontSize: 15, color: ui.t1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{tolto.testo}</span>
      <button onClick={() => { tolto.rimetti(); onFine(); }} style={{ ...tasto, flex: "none", padding: "0 14px", background: "transparent", color: ui.accent, fontWeight: 700 }}>Annulla</button>
    </div>, document.body);
}
