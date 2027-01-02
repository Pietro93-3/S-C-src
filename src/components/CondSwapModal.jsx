import { useIndietro } from "./useIndietro.js";
import { useState } from "react";
import { createPortal } from "react-dom";
import { useAppContext } from "../store/AppContext.jsx";
import { COND_WORKOUTS, COND_CATEGORIE } from "../data/conditioning.js";
import { comeWorkout } from "../lib/mieiCircuiti.js";

// Scelta di un circuito, i miei e il catalogo: per sostituirne uno nel diario e nei protocolli
export function CondSwapModal({ currentId, onPick, onClose, titolo = "Sostituisci workout — solo per questo giorno" }) {
  useIndietro(onClose);
  const { mieiCircuiti } = useAppContext();
  const miei = mieiCircuiti.map(comeWorkout);
  const [q, setQ] = useState("");
  const ql = q.trim().toLowerCase();
  return createPortal(
    <div onClick={onClose}
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 1000 }}>
      <div onClick={e => e.stopPropagation()}
        style={{ background: "#141416", borderRadius: "16px 16px 0 0", padding: 18, width: "100%", maxWidth: 480, border: "1px solid #3A3A40", maxHeight: "85vh", display: "flex", flexDirection: "column", boxSizing: "border-box" }}>
        <div style={{ color: "#F2F3F5", fontSize: 15, fontWeight: 700, marginBottom: 12 }}>{titolo}</div>
        <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Cerca un workout…"
          style={{ width: "100%", background: "#242428", border: "1px solid #3A3A40", borderRadius: 8, color: "#F2F3F5", fontSize: 15, padding: "10px 12px", fontFamily: "inherit", boxSizing: "border-box", marginBottom: 12 }} />
        <div style={{ overflowY: "auto", flex: 1 }}>
          {[["mio", { sigla: "Miei" }], ...Object.entries(COND_CATEGORIE)].map(([cat, meta]) => {
            const items = [...miei, ...COND_WORKOUTS].filter(w => w.categoria === cat && (!ql || w.nome.toLowerCase().includes(ql)));
            if (!items.length) return null;
            return (
              <div key={cat} style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 13, color: "#CFEF32", fontWeight: 700, marginBottom: 4 }}>{meta.sigla}</div>
                {items.map(w => (
                  <div key={w.id} onClick={() => onPick(w)}
                    style={{ padding: "10px 8px", borderRadius: 8, cursor: "pointer", color: w.id === currentId ? "#CFEF32" : "#F2F3F5", fontWeight: w.id === currentId ? 700 : 400, fontSize: 13, borderBottom: "1px solid #1C1C1F" }}>
                    {w.nome}{w.id === currentId ? "  · attuale" : ""}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
        <button onClick={onClose}
          style={{ background: "#2A2A2E", color: "#A3A9B1", border: "none", borderRadius: 8, padding: "11px", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit", marginTop: 8 }}>Chiudi</button>
      </div>
    </div>,
    document.body
  );
}
