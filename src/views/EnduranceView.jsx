// ─── SESSIONI DI ENDURANCE ───────────────────────────────────────────────────
import { useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { SESSIONI_E, FUNRUN_INTRO } from "../data/blocco1.js";
import { sectionColor, color } from "../lib/tokens.js";

const CHIP = { fontSize: 11, fontWeight: 700, color: "#A1A1AA", background: "#1F1F23", borderRadius: 6, padding: "2px 8px", whiteSpace: "nowrap" };
const ACCENT = color.accent;
const ENDURANCE = sectionColor.endurance;

function IntroFunRun() {
  const [aperta, setAperta] = useState(false);
  return (
    <div style={{ background: "rgba(88,166,255,0.05)", border: "1px solid rgba(88,166,255,0.25)", borderRadius: 12, marginBottom: 10, overflow: "clip" }}>
      <button onClick={() => setAperta(a => !a)}
        style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "12px 14px", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 13, fontWeight: 800, color: ENDURANCE, textTransform: "uppercase", letterSpacing: 0.6 }}>{FUNRUN_INTRO.titolo}</span>
          <span style={{ display: "block", fontSize: 11.5, color: "#71717A", marginTop: 1 }}>{FUNRUN_INTRO.sottotitolo}</span>
        </span>
        <span style={{ color: ENDURANCE, fontSize: 13, flexShrink: 0, transform: aperta ? "rotate(90deg)" : "none", transition: "transform 150ms ease" }}>›</span>
      </button>
      {aperta && (
        <div style={{ padding: "0 14px 12px" }}>
          {FUNRUN_INTRO.corpo.map((p, i) => (
            <p key={i} style={{ fontSize: 12.5, color: "#bbb", lineHeight: 1.6, margin: "0 0 8px" }}>{p}</p>
          ))}
        </div>
      )}
    </div>
  );
}

function VersioneBox({ label, testo, colore }) {
  return (
    <div style={{ background: "#0A0A0B", border: `1px solid ${colore}33`, borderRadius: 10, padding: "10px 12px", marginTop: 8 }}>
      <div style={{ fontSize: 10, fontWeight: 800, color: colore, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 12.5, color: "#bbb", lineHeight: 1.55 }}>{testo}</div>
    </div>
  );
}

function versioni(s) {
  const d = s.dettaglio || {};
  const v = [{ id: "classica", label: "Classica", colore: ACCENT, testo: null }];
  if (d.base)        v.push({ id: "base",        label: "Base",        colore: "#3FB950", testo: d.base });
  if (d.avanzata)    v.push({ id: "avanzata",    label: "Avanzata",    colore: sectionColor.hic, testo: d.avanzata });
  if (d.alternativa) v.push({ id: "alternativa", label: "Alternativa", colore: ENDURANCE, testo: d.alternativa });
  return v;
}

function VersionePicker({ sessione, onSelect, onCancel }) {
  const vs = versioni(sessione);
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

function SessioneCard({ s, index, onAdd }) {
  const [aperta, setAperta] = useState(false);
  const [picking, setPicking] = useState(false);

  const hasSingleVersion = versioni(s).length === 1;

  const handleClickAdd = () => {
    if (hasSingleVersion) {
      onAdd(s, { id: "classica", label: "Classica", testo: null });
    } else {
      setPicking(true);
    }
  };

  return (
    <div style={{ background: "#141416", border: `1px solid ${aperta ? "rgba(207,240,50,0.35)" : "#2A2A2E"}`, borderRadius: 12, marginBottom: 10, overflow: "clip" }}>
      <button onClick={() => { setAperta(a => !a); setPicking(false); }}
        style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", padding: "14px 14px", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
        <span style={{ width: 26, height: 26, borderRadius: 8, flexShrink: 0, background: "rgba(207,240,50,0.10)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800, color: ACCENT }}>
          {index + 1}
        </span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 14.5, fontWeight: 700, color: "#fff", lineHeight: 1.3 }}>{s.nome}</span>
          {s.sottotitolo && <span style={{ display: "block", fontSize: 11.5, color: "#71717A", marginTop: 1 }}>{s.sottotitolo}</span>}
        </span>
        <span style={{ color: "#5f5e5a", fontSize: 13, flexShrink: 0, transform: aperta ? "rotate(90deg)" : "none", transition: "transform 150ms ease" }}>›</span>
      </button>

      {aperta && (
        <div style={{ padding: "0 14px 14px" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
            {(s.attivita || []).map(a => <span key={a} style={CHIP}>{a}</span>)}
            {s.durata && <span style={{ ...CHIP, color: ACCENT, background: "rgba(207,240,50,0.10)" }}>{s.durata}</span>}
            {s.carico && <span style={{ ...CHIP, color: "#F0883E", background: "rgba(240,136,62,0.10)" }}>{s.carico}</span>}
            {s.intensita && <span style={{ ...CHIP, color: ENDURANCE, background: "rgba(88,166,255,0.10)" }}>Intensità {s.intensita.toLowerCase()}</span>}
          </div>

          {s.dettaglio ? (
            <>
              {s.dettaglio.schema && (
                <div style={{ background: "#0A0A0B", borderRadius: 10, padding: "10px 12px", marginBottom: 12 }}>
                  {s.dettaglio.schema.map((r, ri) => (
                    <div key={ri} style={{ fontSize: 12.5, color: "#ddd", lineHeight: 1.7, fontWeight: ri === 0 ? 700 : 400 }}>{r}</div>
                  ))}
                </div>
              )}
              {s.dettaglio.corpo.map((p, pi) => (
                <p key={pi} style={{ fontSize: 13, color: "#ccc", lineHeight: 1.6, margin: "0 0 10px" }}>{p}</p>
              ))}
              {s.dettaglio.base && <VersioneBox label="Versione base" testo={s.dettaglio.base} colore="#3FB950" />}
              {s.dettaglio.avanzata && <VersioneBox label="Versione avanzata" testo={s.dettaglio.avanzata} colore={sectionColor.hic} />}
              {s.dettaglio.alternativa && <VersioneBox label="Versione alternativa" testo={s.dettaglio.alternativa} colore={ENDURANCE} />}
            </>
          ) : (
            <>
              <p style={{ fontSize: 13, color: "#ccc", lineHeight: 1.6, margin: 0 }}>{s.descrizione}</p>
              {s.note && <p style={{ fontSize: 12, color: "#71717A", lineHeight: 1.5, margin: "8px 0 0" }}>{s.note}</p>}
            </>
          )}

          {picking ? (
            <VersionePicker sessione={s} onSelect={(v) => { setPicking(false); onAdd(s, v); }} onCancel={() => setPicking(false)} />
          ) : (
            <button onClick={handleClickAdd}
              style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, width: "100%", marginTop: 12, padding: "10px", background: "rgba(207,240,50,0.08)", border: `1px solid ${ACCENT}`, borderRadius: 8, color: ACCENT, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
              + Aggiungi al diario
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function EnduranceView() {
  const { setView, addEnduranceToDay, selectedDay, todayKeyNow } = useAppContext();
  const targetDay = selectedDay || todayKeyNow();

  const handleAdd = (sessione, versione) => {
    addEnduranceToDay(targetDay, sessione, versione);
    setView("calendar");
  };

  return (
    <div style={{ padding: "16px 0 24px" }}>
      <div style={{ fontFamily: "var(--font-display)", fontSize: 23, fontWeight: 600, letterSpacing: 0.3, color: ACCENT, marginBottom: 4 }}>Sessioni di endurance</div>
      <div style={{ fontSize: 12.5, color: "#A1A1AA", lineHeight: 1.5, marginBottom: 18 }}>
        Le 7 sessioni E del programma. Tocca una scheda per la descrizione completa.
      </div>

      {SESSIONI_E.map((s, i) => (
        <div key={s.id}>
          {s.id === "funrun_standard" && <IntroFunRun />}
          <SessioneCard s={s} index={i} onAdd={handleAdd} />
        </div>
      ))}

      <button onClick={() => setView("calendar")}
        style={{ marginTop: 8, background: "none", border: "none", color: "#71717A", fontSize: 13, cursor: "pointer", fontFamily: "inherit", padding: "8px 0" }}>
        ← Torna al diario
      </button>
    </div>
  );
}
