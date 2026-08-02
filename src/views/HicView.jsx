// ─── CONDIZIONAMENTO HIC ───────────────────────────────────────────────────────
// Libreria workout HIC: schede espandibili raggruppate per categoria.
import { useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { HIC_WORKOUTS, HIC_CATEGORIE } from "../data/hic.js";
import { IconBolt } from "../components/icons.jsx";
import { sectionColor } from "../lib/tokens.js";

const ACCENT = sectionColor.hic;

function VersioneBox({ label, testo, colore }) {
  return (
    <div style={{ background: "#0A0A0B", border: `1px solid ${colore}33`, borderRadius: 10, padding: "10px 12px", marginTop: 8 }}>
      <div style={{ fontSize: 10, fontWeight: 800, color: colore, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 12.5, color: "#bbb", lineHeight: 1.55 }}>{testo}</div>
    </div>
  );
}

// Versioni disponibili per un workout
function versioni(w) {
  const v = [{ id: "classica", label: "Classica", colore: ACCENT, testo: null }];
  if (w.base)        v.push({ id: "base",        label: "Base",        colore: "#3FB950", testo: w.base });
  if (w.avanzata)    v.push({ id: "avanzata",    label: "Avanzata",    colore: sectionColor.hic, testo: w.avanzata });
  if (w.alternativa) v.push({ id: "alternativa", label: "Alternativa", colore: sectionColor.endurance, testo: w.alternativa });
  return v;
}

function VersionePicker({ workout, onSelect, onCancel }) {
  const vs = versioni(workout);
  return (
    <div style={{ marginTop: 12, background: "#0A0A0B", borderRadius: 10, padding: "12px 12px 8px" }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 10 }}>
        Scegli la versione
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
        {vs.map(v => (
          <button key={v.id} onClick={() => onSelect(v)}
            style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "9px 10px", background: `${v.colore}10`, border: `1px solid ${v.colore}40`, borderRadius: 8, cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
            <span style={{ fontSize: 11, fontWeight: 800, color: v.colore, textTransform: "uppercase", letterSpacing: 0.4, flexShrink: 0, paddingTop: 1 }}>{v.label}</span>
            {v.testo && (
              <span style={{ fontSize: 11.5, color: "#999", lineHeight: 1.4, flex: 1 }}>{v.testo}</span>
            )}
            {!v.testo && (
              <span style={{ fontSize: 11.5, color: "#666", lineHeight: 1.4, flex: 1 }}>Schema standard</span>
            )}
          </button>
        ))}
      </div>
      <button onClick={onCancel}
        style={{ width: "100%", marginTop: 8, padding: "7px", background: "transparent", border: "none", color: "#555", fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>
        Annulla
      </button>
    </div>
  );
}

function HicCard({ workout, globalNum, onAdd }) {
  const [aperta, setAperta] = useState(false);
  const [picking, setPicking] = useState(false);

  const hasSingleVersion = versioni(workout).length === 1;

  const handleClickAdd = () => {
    if (hasSingleVersion) {
      onAdd(workout, { id: "classica", label: "Classica", testo: null });
    } else {
      setPicking(true);
    }
  };

  const handleSelect = (v) => {
    setPicking(false);
    onAdd(workout, v);
  };

  return (
    <div style={{ background: "#141416", border: `1px solid ${aperta ? `${ACCENT}55` : "#2A2A2E"}`, borderRadius: 12, marginBottom: 10, overflow: "clip" }}>
      <button onClick={() => { setAperta(a => !a); setPicking(false); }}
        style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", padding: "14px 14px", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
        <span style={{ width: 26, height: 26, borderRadius: 8, flexShrink: 0, background: "rgba(240,136,62,0.12)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800, color: ACCENT }}>
          {globalNum}
        </span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 14, fontWeight: 700, color: "#fff", lineHeight: 1.3 }}>{workout.nome}</span>
        </span>
        <span style={{ color: "#5f5e5a", fontSize: 13, flexShrink: 0, transform: aperta ? "rotate(90deg)" : "none", transition: "transform 150ms ease" }}>›</span>
      </button>

      {aperta && (
        <div style={{ padding: "0 14px 14px" }}>
          {workout.schema && workout.schema.length > 0 && (
            <div style={{ background: "#0A0A0B", borderRadius: 10, padding: "10px 12px", marginBottom: 12 }}>
              {workout.schema.map((r, ri) => (
                <div key={ri} style={{ fontSize: 12.5, color: "#ddd", lineHeight: 1.7, fontWeight: ri === 0 ? 700 : 400 }}>{r}</div>
              ))}
            </div>
          )}
          {workout.corpo.map((p, pi) => (
            <p key={pi} style={{ fontSize: 13, color: "#ccc", lineHeight: 1.6, margin: "0 0 10px" }}>{p}</p>
          ))}
          {workout.base && <VersioneBox label="Versione base" testo={workout.base} colore="#3FB950" />}
          {workout.avanzata && <VersioneBox label="Versione avanzata" testo={workout.avanzata} colore={ACCENT} />}
          {workout.alternativa && <VersioneBox label="Versioni alternative" testo={workout.alternativa} colore="#58A6FF" />}

          {picking ? (
            <VersionePicker workout={workout} onSelect={handleSelect} onCancel={() => setPicking(false)} />
          ) : (
            <button onClick={handleClickAdd}
              style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, width: "100%", marginTop: 12, padding: "10px", background: "rgba(240,136,62,0.12)", border: `1px solid ${ACCENT}`, borderRadius: 8, color: ACCENT, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
              <IconBolt size={14} color={ACCENT} /> Aggiungi al diario
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function HicView() {
  const { setView, addHicToDay, selectedDay, todayKeyNow } = useAppContext();
  const targetDay = selectedDay || todayKeyNow();

  const handleAdd = (workout, versione) => {
    addHicToDay(targetDay, workout, versione);
    setView("calendar");
  };

  return (
    <div style={{ padding: "16px 0 24px" }}>
      <div style={{ fontSize: 20, fontWeight: 800, color: ACCENT, marginBottom: 4 }}>Condizionamento HIC</div>
      <div style={{ fontSize: 12.5, color: "#A1A1AA", lineHeight: 1.5, marginBottom: 18 }}>
        Libreria workout ad alta intensità. Tocca una scheda per la descrizione completa.
      </div>

      {Object.entries(HIC_CATEGORIE).map(([catKey, catMeta]) => {
        const workouts = HIC_WORKOUTS.filter(w => w.categoria === catKey);
        if (!workouts.length) return null;
        return (
          <div key={catKey} style={{ marginBottom: 6 }}>
            <div style={{ fontSize: 10, fontWeight: 800, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.8, padding: "4px 0 8px" }}>
              {catMeta.label}
            </div>
            {catMeta.intro && (
              <div style={{ background: "rgba(240,136,62,0.06)", border: "1px solid rgba(240,136,62,0.2)", borderRadius: 10, padding: "10px 12px", marginBottom: 10 }}>
                <p style={{ fontSize: 12.5, color: "#bbb", lineHeight: 1.6, margin: 0 }}>{catMeta.intro}</p>
              </div>
            )}
            {workouts.map(w => (
              <HicCard key={w.id} workout={w} globalNum={w.id} onAdd={handleAdd} />
            ))}
          </div>
        );
      })}

      <button onClick={() => setView("calendar")}
        style={{ marginTop: 8, background: "none", border: "none", color: "#71717A", fontSize: 13, cursor: "pointer", fontFamily: "inherit", padding: "8px 0" }}>
        ← Torna al diario
      </button>
    </div>
  );
}
