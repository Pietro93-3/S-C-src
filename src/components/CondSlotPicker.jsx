// ─── PICKER SLOT CONDIZIONAMENTO ──────────────────────────────────────────────
// Mostra il workout consigliato per uno slot (giorno) e permette di sostituirlo
// scegliendone un altro dalla libreria, filtrato per categoria.

import { useState } from "react";
import { COND_WORKOUTS } from "../data/conditioning.js";
import { ui } from "../lib/tokens.js";

const CAT_LABEL = { cbi: "CBI — Bassa intensità", cai: "CAI — Alta intensità", wc: "Work Capacity (GC)", power: "Power" };

export function CondSlotPicker({ label, cats = ["cbi"], suggested, value, onChange, suggestedLabel = "consigliato" }) {
  const [open, setOpen] = useState(false);
  const currentId = value || suggested;
  const current = COND_WORKOUTS.find(w => w.id === currentId);
  const isOverridden = !!value && value !== suggested;

  return (
    <div style={{ background: ui.card, border: "none", borderRadius: 16, padding: "14px 15px", marginBottom: 10 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 12.5, fontWeight: 550, color: ui.t3 }}>{label}</div>
          <div style={{ fontSize: 14.5, fontWeight: 600, color: ui.t1, letterSpacing: "-0.015em", marginTop: 3 }}>
            {current?.nome || "—"}
            {!isOverridden && <span style={{ fontSize: 12, color: ui.green, fontWeight: 550, marginLeft: 7 }}>{suggestedLabel}</span>}
          </div>
        </div>
        <button onClick={() => setOpen(o => !o)}
          style={{ flexShrink: 0, background: open ? "rgba(207,240,50,0.14)" : ui.inset, border: "none", borderRadius: 11, color: open ? ui.accent : ui.t2, fontSize: 13, fontWeight: 600, padding: "9px 14px", cursor: "pointer", fontFamily: "inherit" }}>
          {open ? "Chiudi" : "Cambia"}
        </button>
      </div>

      {open && (
        <div style={{ marginTop: 12, maxHeight: 240, overflowY: "auto", borderTop: `1px solid ${ui.hairline}`, paddingTop: 10 }}>
          {isOverridden && (
            <button onClick={() => { onChange(null); setOpen(false); }}
              style={{ display: "block", width: "100%", textAlign: "left", padding: "9px 8px", background: "transparent", border: "none", borderBottom: `1px solid ${ui.hairline}`, cursor: "pointer", fontFamily: "inherit", fontSize: 13, color: ui.green, fontWeight: 600 }}>
              ↺ Torna al consigliato
            </button>
          )}
          {cats.map(cat => {
            const list = COND_WORKOUTS.filter(w => w.categoria === cat);
            if (!list.length) return null;
            return (
              <div key={cat}>
                <div style={{ fontSize: 12.5, fontWeight: 600, color: ui.t2, padding: "10px 0 5px", position: "sticky", top: 0, background: ui.card }}>{CAT_LABEL[cat]}</div>
                {list.map(w => {
                  const sel = currentId === w.id;
                  return (
                    <button key={w.id} onClick={() => { onChange(w.id === suggested ? null : w.id); setOpen(false); }}
                      style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "9px 8px", background: sel ? "rgba(255,255,255,0.05)" : "transparent", border: "none", borderBottom: `1px solid ${ui.hairline}`, borderRadius: sel ? 10 : 0, cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
                      <span style={{ width: 16, height: 16, borderRadius: "50%", flexShrink: 0, border: `1.5px solid ${sel ? ui.accent : ui.t4}`, background: sel ? ui.accent : "transparent" }} />
                      <span style={{ fontSize: 13.5, color: sel ? ui.accent : ui.t1 }}>{w.nome}</span>
                      {w.id === suggested && <span style={{ fontSize: 12, color: ui.green, fontWeight: 550, marginLeft: "auto" }}>consigliato</span>}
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
