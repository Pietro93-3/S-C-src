// ─── CONDIZIONAMENTO ──────────────────────────────────────────────────────────
// Vista unificata: CBI, CAI, Work Capacity, Power e WOD con tab di navigazione.
import { useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { COND_WORKOUTS, COND_CATEGORIE } from "../data/conditioning.js";
import { sectionColor } from "../lib/tokens.js";
import { WodPanel } from "../components/ConditioningModal.jsx";

const COLORE_WOD = "#D2A8FF";

const TAB_COLORS = {
  cbi: "#58A6FF",
  cai: "#F0883E",
  wc: "#C084FC",
  power: "#F85149",
  finisher: "#E8A838",
};

function VersioneBox({ label, testo, colore }) {
  return (
    <div style={{ background: "#0A0A0B", border: `1px solid ${colore}33`, borderRadius: 10, padding: "10px 12px", marginTop: 8 }}>
      <div style={{ fontSize: 10, fontWeight: 800, color: colore, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 12.5, color: "#bbb", lineHeight: 1.55 }}>{testo}</div>
    </div>
  );
}

function versioni(w) {
  const v = [{ id: "classica", label: "Classica", colore: TAB_COLORS[w.categoria] || "#CFEF32", testo: null }];
  if (w.base)        v.push({ id: "base",        label: "Base",        colore: "#3FB950", testo: w.base });
  if (w.avanzata)    v.push({ id: "avanzata",    label: "Avanzata",    colore: "#F0883E", testo: w.avanzata });
  if (w.alternativa) v.push({ id: "alternativa", label: "Alternativa", colore: "#58A6FF", testo: w.alternativa });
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
            <span style={{ fontSize: 11.5, color: v.testo ? "#999" : "#666", lineHeight: 1.4, flex: 1 }}>
              {v.testo || "Schema standard"}
            </span>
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

function CondCard({ workout, index, accent, onAdd }) {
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

  return (
    <div style={{ background: "#141416", border: `1px solid ${aperta ? `${accent}55` : "#2A2A2E"}`, borderRadius: 12, marginBottom: 10, overflow: "clip" }}>
      <button onClick={() => { setAperta(a => !a); setPicking(false); }}
        style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", padding: "14px 14px", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
        <span style={{ width: 26, height: 26, borderRadius: 8, flexShrink: 0, background: `${accent}18`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800, color: accent }}>
          {index + 1}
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
          {workout.avanzata && <VersioneBox label="Versione avanzata" testo={workout.avanzata} colore="#F0883E" />}
          {workout.alternativa && <VersioneBox label="Versione alternativa" testo={workout.alternativa} colore="#58A6FF" />}

          {picking ? (
            <VersionePicker workout={workout} onSelect={(v) => { setPicking(false); onAdd(workout, v); }} onCancel={() => setPicking(false)} />
          ) : (
            <button onClick={handleClickAdd}
              style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, width: "100%", marginTop: 12, padding: "10px", background: `${accent}14`, border: `1px solid ${accent}`, borderRadius: 8, color: accent, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
              + Aggiungi al diario
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function ConditioningView() {
  const { setView, addConditioningToDay, selectedDay, todayKeyNow } = useAppContext();
  const [tab, setTab] = useState("cbi");
  const targetDay = selectedDay || todayKeyNow();

  const handleAdd = (workout, versione) => {
    addConditioningToDay(targetDay, workout, versione);
    setView("calendar");
  };

  // WOD non e' una categoria del catalogo ma vive nella stessa barra: e' lo
  // stesso gesto ("scelgo il lavoro metabolico di oggi"), quindi stessa vista.
  const inWod = tab === "wod";
  const catMeta = COND_CATEGORIE[tab];
  const accent = TAB_COLORS[tab] || COLORE_WOD;
  const workouts = inWod ? [] : COND_WORKOUTS.filter(w => w.categoria === tab);

  return (
    <div style={{ padding: "16px 0 24px" }}>
      <div style={{ fontFamily: "var(--font-display)", fontSize: 23, fontWeight: 600, letterSpacing: 0.3, color: "#fff", marginBottom: 4 }}>Condizionamento</div>
      <div style={{ fontSize: 12.5, color: "#A1A1AA", lineHeight: 1.5, marginBottom: 14 }}>
        Sessioni di condizionamento organizzate per intensità e obiettivo.
      </div>

      {/* Tab bar */}
      <div style={{ display: "flex", gap: 6, marginBottom: 16, overflowX: "auto", paddingBottom: 2 }}>
        {Object.entries(COND_CATEGORIE).map(([key, meta]) => {
          const active = tab === key;
          const c = TAB_COLORS[key];
          return (
            <button key={key} onClick={() => setTab(key)}
              style={{
                padding: "7px 14px", borderRadius: 8, border: `1px solid ${active ? c : "#2A2A2E"}`,
                background: active ? `${c}18` : "transparent",
                color: active ? c : "#71717A", fontSize: 12, fontWeight: 700, cursor: "pointer",
                fontFamily: "inherit", whiteSpace: "nowrap", flexShrink: 0,
              }}>
              {meta.sigla}
            </button>
          );
        })}
        {/* I WOD benchmark rispondono alla stessa domanda delle altre categorie
            ("che lavoro metabolico faccio oggi?"): sono una scheda come le altre. */}
        <button onClick={() => setTab("wod")}
          style={{
            padding: "7px 14px", borderRadius: 8, border: `1px solid ${inWod ? COLORE_WOD : "#2A2A2E"}`,
            background: inWod ? `${COLORE_WOD}18` : "transparent",
            color: inWod ? COLORE_WOD : "#71717A", fontSize: 12, fontWeight: 700,
            cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap", flexShrink: 0,
          }}>
          WOD
        </button>
      </div>

      {inWod ? <WodPanel /> : (<>
      {/* Category header */}
      <div style={{ fontSize: 10, fontWeight: 800, color: accent, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 6 }}>
        {catMeta.label}
      </div>
      {catMeta.intro && (
        <div style={{ background: `${accent}0A`, border: `1px solid ${accent}30`, borderRadius: 10, padding: "10px 12px", marginBottom: 12 }}>
          <p style={{ fontSize: 12.5, color: "#bbb", lineHeight: 1.6, margin: 0 }}>{catMeta.intro}</p>
        </div>
      )}

      {/* Workout cards */}
      {workouts.map((w, i) => (
        <CondCard key={w.id} workout={w} index={i} accent={accent} onAdd={handleAdd} />
      ))}
      </>)}

      <button onClick={() => setView("calendar")}
        style={{ marginTop: 8, background: "none", border: "none", color: "#71717A", fontSize: 13, cursor: "pointer", fontFamily: "inherit", padding: "8px 0" }}>
        ← Torna al diario
      </button>
    </div>
  );
}
