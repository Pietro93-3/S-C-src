// ─── SCELTA DELLA VERSIONE DI UN CIRCUITO ─────────────────────────────────────
// Usata da Condizionamento e dalla scheda Aerobica di "Aggiungi".
import { ui, radiusUi, typeUi } from "../lib/tokens.js";

export function versioni(w) {
  const v = [{ id: "classica", label: "Classica", colore: ui.accent, testo: null }];
  if (w.base)        v.push({ id: "base",        label: "Base",        colore: ui.t2, testo: w.base });
  if (w.avanzata)    v.push({ id: "avanzata",    label: "Avanzata",    colore: ui.t2, testo: w.avanzata });
  if (w.alternativa) v.push({ id: "alternativa", label: "Alternativa", colore: ui.t2, testo: w.alternativa });
  return v;
}

export function VersionePicker({ workout, onSelect, onCancel }) {
  const vs = versioni(workout);
  return (
    <div style={{ marginTop: 14, background: ui.inset, borderRadius: radiusUi.chip, padding: "14px 14px 10px" }}>
      <div style={{ ...typeUi.label, color: ui.t3, marginBottom: 12 }}>
        Scegli la versione
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
        {vs.map(v => (
          <button key={v.id} onClick={() => onSelect(v)}
            style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "9px 10px", background: `${v.colore}10`, border: `1px solid ${v.colore}30`, borderRadius: 8, cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: v.colore, textTransform: "uppercase", letterSpacing: 0.4, flexShrink: 0, paddingTop: 1 }}>{v.label}</span>
            <span style={{ fontSize: 13, color: v.testo ? "#A3A9B1" : "#8B9199", lineHeight: 1.4, flex: 1 }}>
              {v.testo || "Schema standard"}
            </span>
          </button>
        ))}
      </div>
      <button onClick={onCancel}
        style={{ width: "100%", marginTop: 8, padding: "7px", background: "transparent", border: "none", color: "#8B9199", fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
        Annulla
      </button>
    </div>
  );
}
