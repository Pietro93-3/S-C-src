// ─── CONFIRM DIALOG ───────────────────────────────────────────────────────────
// Sostituto in-app di window.confirm: nei contesti sandbox (es. artifact viewer)
// confirm() viene soppresso silenziosamente (ritorna false senza mostrare nulla),
// e nelle WebView è comunque inaffidabile/incoerente col design. Portal su body:
// immune a transform/stacking degli antenati. z-index 1100 (sopra le modali a 1000).

import { useIndietro } from "./useIndietro.js";
import { createPortal } from "react-dom";

export function ConfirmDialog({ open, message, confirmLabel = "Conferma", danger = false, onConfirm, onClose }) {
  useIndietro(onClose, !!open);
  if (!open) return null;
  return createPortal(
    <div onClick={onClose}
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.65)", zIndex: 1100, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div onClick={e => e.stopPropagation()}
        style={{ background: "#1C1C1F", border: "1px solid #3A3A40", borderRadius: 14, padding: "18px 18px 14px", width: "100%", maxWidth: 340, boxShadow: "0 12px 32px rgba(0,0,0,0.6)" }}>
        <div style={{ color: "#F2F3F5", fontSize: 15, lineHeight: 1.55 }}>{message}</div>
        <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
          <button onClick={onClose}
            style={{ flex: 1, background: "#242428", color: "#F2F3F5", border: "1px solid #3A3A40", borderRadius: 9, padding: "10px 0", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
            Annulla
          </button>
          <button onClick={() => { if (onConfirm) onConfirm(); if (onClose) onClose(); }}
            style={{ flex: 1, background: danger ? "#F85149" : "#CFEF32", color: danger ? "#F2F3F5" : "#242428", border: "none", borderRadius: 9, padding: "10px 0", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
