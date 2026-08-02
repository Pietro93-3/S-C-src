// ─── PICKER SLOT CONDIZIONAMENTO ──────────────────────────────────────────────
// Mostra il workout consigliato per uno slot (giorno) e permette di sostituirlo
// scegliendone un altro dalla libreria, filtrato per categoria.

import { useState } from "react";
import { COND_WORKOUTS } from "../data/conditioning.js";

const CAT_LABEL = { cbi: "CBI — Bassa intensità", cai: "CAI — Alta intensità", wc: "Work Capacity (GC)", power: "Power" };

export function CondSlotPicker({ label, cats = ["cbi"], suggested, value, onChange, suggestedLabel = "consigliato" }) {
  const [open, setOpen] = useState(false);
  const currentId = value || suggested;
  const current = COND_WORKOUTS.find(w => w.id === currentId);
  const isOverridden = !!value && value !== suggested;

  return (
    <div style={{ background: "#141416", border: "1px solid #2A2A2E", borderRadius: 10, padding: "10px 12px", marginBottom: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.5 }}>{label}</div>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#ddd", marginTop: 2 }}>
            {current?.nome || "—"}
            {!isOverridden && <span style={{ fontSize: 10, color: "#3FB950", fontWeight: 600, marginLeft: 6 }}>{suggestedLabel}</span>}
          </div>
        </div>
        <button onClick={() => setOpen(o => !o)}
          style={{ flexShrink: 0, background: "transparent", border: `1px solid ${open ? "#CFEF32" : "#3A3A40"}`, borderRadius: 8, color: open ? "#CFEF32" : "#999", fontSize: 11, fontWeight: 700, padding: "6px 10px", cursor: "pointer", fontFamily: "inherit" }}>
          {open ? "Chiudi" : "Cambia"}
        </button>
      </div>

      {open && (
        <div style={{ marginTop: 10, maxHeight: 220, overflowY: "auto", borderTop: "1px solid #2A2A2E", paddingTop: 8 }}>
          {isOverridden && (
            <button onClick={() => { onChange(null); setOpen(false); }}
              style={{ display: "block", width: "100%", textAlign: "left", padding: "6px 6px", background: "transparent", border: "none", borderBottom: "1px solid #242428", cursor: "pointer", fontFamily: "inherit", fontSize: 11.5, color: "#3FB950", fontWeight: 700 }}>
              ↺ Torna al consigliato
            </button>
          )}
          {cats.map(cat => {
            const list = COND_WORKOUTS.filter(w => w.categoria === cat);
            if (!list.length) return null;
            return (
              <div key={cat}>
                <div style={{ fontSize: 9.5, fontWeight: 700, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.5, padding: "6px 0 3px", position: "sticky", top: 0, background: "#141416" }}>{CAT_LABEL[cat]}</div>
                {list.map(w => {
                  const sel = currentId === w.id;
                  return (
                    <button key={w.id} onClick={() => { onChange(w.id === suggested ? null : w.id); setOpen(false); }}
                      style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "6px 6px", background: sel ? "rgba(207,240,50,0.08)" : "transparent", border: "none", borderBottom: "1px solid #242428", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
                      <span style={{ width: 12, height: 12, borderRadius: "50%", flexShrink: 0, border: `1.5px solid ${sel ? "#CFEF32" : "#3A3A40"}`, background: sel ? "#CFEF32" : "transparent" }} />
                      <span style={{ fontSize: 12, color: sel ? "#CFEF32" : "#ccc" }}>{w.nome}</span>
                      {w.id === suggested && <span style={{ fontSize: 9, color: "#3FB950", fontWeight: 700, marginLeft: "auto" }}>consigliato</span>}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
