// ─── CONDIZIONAMENTO ──────────────────────────────────────────────────────────
// Vista unificata: CBI, CAI, Work Capacity, Power e WOD con tab di navigazione.
import { eAfterburner } from "../lib/afterburner.js";
import { bozzaCardio, siRegistraComeCardio } from "../lib/cardioCircuito.js";
import { testoEn } from "../lib/nomiEsercizi.js";
import { useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { COND_WORKOUTS, COND_CATEGORIE } from "../data/conditioning.js";
import { useSwipeOrizzontale, scorriScheda } from "../components/useSwipeOrizzontale.js";
import { sectionColor, ui, radiusUi, spaceUi, typeUi } from "../lib/tokens.js";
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
    <div style={{ background: ui.inset, borderRadius: radiusUi.chip, padding: "13px 15px", marginTop: 10 }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: colore, marginBottom: 5 }}>{label}</div>
      <div style={{ ...typeUi.meta, color: ui.t2, lineHeight: 1.6 }}>{testo}</div>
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
    <div style={{ marginTop: 14, background: ui.inset, borderRadius: radiusUi.chip, padding: "14px 14px 10px" }}>
      <div style={{ ...typeUi.label, color: ui.t3, marginBottom: 12 }}>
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
    <div style={{ background: ui.card, borderRadius: radiusUi.card, marginBottom: 10, overflow: "clip" }}>
      <button onClick={() => { setAperta(a => !a); setPicking(false); }}
        style={{ display: "flex", alignItems: "center", gap: 13, width: "100%", padding: "17px 18px", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
        <span style={{ width: 30, height: 30, borderRadius: radiusUi.chip, flexShrink: 0, background: `${accent}1F`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 650, color: accent }}>
          {index + 1}
        </span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", ...typeUi.section, color: ui.t1 }}>{testoEn(workout.nome)}</span>
        </span>
        <span style={{ color: ui.t3, fontSize: 15, flexShrink: 0, transform: aperta ? "rotate(90deg)" : "none", transition: "transform 180ms ease-out" }}>›</span>
      </button>

      {aperta && (
        <div style={{ padding: "0 18px 18px" }}>
          {workout.schema && workout.schema.length > 0 && (
            <div style={{ background: ui.inset, borderRadius: radiusUi.chip, padding: "13px 15px", marginBottom: 14 }}>
              {workout.schema.map((r, ri) => (
                <div key={ri} style={{ fontSize: 13.5, color: ri === 0 ? ui.t1 : ui.t2, lineHeight: 1.7, fontWeight: ri === 0 ? 600 : 400 }}>{testoEn(r)}</div>
              ))}
            </div>
          )}
          {workout.corpo.map((p, pi) => (
            <p key={pi} style={{ ...typeUi.body, color: ui.t2, margin: "0 0 11px" }}>{testoEn(p)}</p>
          ))}
          {workout.base && <VersioneBox label="Versione base" testo={testoEn(workout.base)} colore="#3FB950" />}
          {workout.avanzata && <VersioneBox label="Versione avanzata" testo={testoEn(workout.avanzata)} colore="#F0883E" />}
          {workout.alternativa && <VersioneBox label="Versione alternativa" testo={testoEn(workout.alternativa)} colore="#58A6FF" />}

          {picking ? (
            <VersionePicker workout={workout} onSelect={(v) => { setPicking(false); onAdd(workout, v); }} onCancel={() => setPicking(false)} />
          ) : (
            <button onClick={handleClickAdd}
              style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, width: "100%", marginTop: 14, height: 46, background: accent, border: "none", borderRadius: radiusUi.chip, color: "#0B0C0D", fontSize: 14.5, fontWeight: 650, cursor: "pointer", fontFamily: "inherit" }}>
              + Aggiungi al diario
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function ConditioningView() {
  const { setView, addConditioningToDay, selectedDay, todayKeyNow, sessions, setCardioDraft, setCardioModal } = useAppContext();
  const [tab, setTab] = useState("cbi");
  const targetDay = selectedDay || todayKeyNow();

  const handleAdd = (workout, versione) => {
    addConditioningToDay(targetDay, workout, versione);
    // Il lavoro aerobico si registra subito, col mezzo usato. Non nei giorni
    // futuri: lì è un programma, e nei Progressi entra solo ciò che si è fatto.
    // Afterburner ha i suoi comandi nella scheda (Avvia, Già fatto).
    // I Work Capacity sono misti: lì il tasto sta nella scheda, senza chiedere.
    const ex = { nome: workout.nome, condData: { condId: workout.id, categoria: workout.categoria } };
    if (targetDay <= todayKeyNow() && workout.categoria !== "wc" && !eAfterburner(ex) && siRegistraComeCardio(ex)) {
      setCardioDraft(bozzaCardio(ex, sessions));
      setCardioModal({ dkey: targetDay, ei: sessions[targetDay]?.sessione?.length || 0, appenaAggiunto: true });
    }
    setView("calendar");
  };

  // WOD non e' una categoria del catalogo ma vive nella stessa barra: e' lo
  // stesso gesto ("scelgo il lavoro metabolico di oggi"), quindi stessa vista.
  const inWod = tab === "wod";
  const catMeta = COND_CATEGORIE[tab];

  // Scorrimento orizzontale fra le schede: le sigle sono corte e la riga
  // scorre, quindi la scheda successiva spesso non si vede nemmeno. Trascinare
  // è il gesto che ci si aspetta quando i contenuti sono affiancati.
  const schede = ["cbi", "cai", "wc", "power", "finisher", "wod"];
  const swipe = useSwipeOrizzontale(
    () => setTab(t => scorriScheda(schede, t, -1)),
    () => setTab(t => scorriScheda(schede, t, +1)),
  );
  const accent = TAB_COLORS[tab] || COLORE_WOD;
  const workouts = inWod ? [] : COND_WORKOUTS.filter(w => w.categoria === tab);

  return (
    <div style={{ padding: "16px 0 24px" }} {...swipe}>
      {/* Tab bar */}
      <div style={{ display: "flex", gap: 2, marginBottom: spaceUi.row, overflowX: "auto", background: ui.inset, borderRadius: radiusUi.pill, padding: 3, scrollbarWidth: "none" }}>
        {Object.entries(COND_CATEGORIE).map(([key, meta]) => {
          const active = tab === key;
          const c = TAB_COLORS[key];
          return (
            <button key={key} onClick={() => setTab(key)}
              style={{
                padding: "8px 15px", borderRadius: 999, border: "none",
                background: active ? ui.card2 : "transparent",
                color: active ? c : ui.t3, fontSize: 12.5, fontWeight: active ? 650 : 500,
                cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap", flexShrink: 0,
                boxShadow: active ? "0 1px 3px rgba(0,0,0,0.45)" : "none",
                transition: "background 180ms ease-out, color 180ms ease-out",
              }}>
              {meta.sigla}
            </button>
          );
        })}
        {/* I WOD benchmark rispondono alla stessa domanda delle altre categorie
            ("che lavoro metabolico faccio oggi?"): sono una scheda come le altre. */}
        <button onClick={() => setTab("wod")}
          style={{
            padding: "8px 15px", borderRadius: 999, border: "none",
            background: inWod ? ui.card2 : "transparent",
            color: inWod ? COLORE_WOD : ui.t3, fontSize: 12.5, fontWeight: inWod ? 650 : 500,
            cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap", flexShrink: 0,
            boxShadow: inWod ? "0 1px 3px rgba(0,0,0,0.45)" : "none",
            transition: "background 180ms ease-out, color 180ms ease-out",
          }}>
          WOD
        </button>
      </div>

      {inWod ? <WodPanel /> : (<>
      {/* Category header */}
      <div style={{ fontSize: 19, fontWeight: 650, color: ui.t1, letterSpacing: "-0.02em", marginBottom: 10 }}>
        {catMeta.label}
      </div>
      {catMeta.intro && (
        <div style={{ background: ui.card, borderRadius: radiusUi.card, padding: spaceUi.card, marginBottom: spaceUi.gap }}>
          <p style={{ ...typeUi.body, color: ui.t2, margin: 0 }}>{catMeta.intro}</p>
        </div>
      )}

      {/* Workout cards */}
      {workouts.map((w, i) => (
        <CondCard key={w.id} workout={w} index={i} accent={accent} onAdd={handleAdd} />
      ))}
      </>)}

    </div>
  );
}
