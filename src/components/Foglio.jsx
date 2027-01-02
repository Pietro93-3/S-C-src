// Foglio che sale dal basso, chiudibile toccando fuori
import { useIndietro } from "./useIndietro.js";
import { createPortal } from "react-dom";
import { ui, typeUi } from "../lib/tokens.js";

export function Foglio({ titolo, sotto, onClose, children }) {
  useIndietro(onClose);
  return createPortal(
    <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
      <div role="dialog" aria-label={titolo} onClick={e => e.stopPropagation()}
        style={{ width: "100%", maxWidth: 480, maxHeight: "85vh", overflowY: "auto", boxSizing: "border-box", background: ui.card2, borderRadius: "24px 24px 0 0", padding: "22px 20px calc(20px + env(safe-area-inset-bottom, 0px))" }}>
        <div style={{ fontSize: 20, fontWeight: 700, color: ui.t1, letterSpacing: "-0.02em" }}>{titolo}</div>
        {sotto && <div style={{ ...typeUi.meta, color: ui.t2, marginTop: 4 }}>{sotto}</div>}
        {children}
      </div>
    </div>, document.body);
}
