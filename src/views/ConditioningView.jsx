// ─── CONDIZIONAMENTO ──────────────────────────────────────────────────────────
// Vista unificata: CBI, CAI, Work Capacity, Power e WOD con tab di navigazione.
import { useAggiungiCircuito } from "../components/useAggiungiCircuito.js";
import { testoEn } from "../lib/nomiEsercizi.js";
import { useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { COND_WORKOUTS, COND_CATEGORIE } from "../data/conditioning.js";
import { useSwipeOrizzontale, scorriScheda } from "../components/useSwipeOrizzontale.js";
import { ui, radiusUi, spaceUi, typeUi } from "../lib/tokens.js";
import { VersionePicker } from "../components/VersionePicker.jsx";
import { versioni } from "../lib/versioni.js";
import { FormFasi } from "../components/FormFasi.jsx";
import { PannelloMiei, MieiDelTipo } from "../components/MieiCircuiti.jsx";
import { WodPanel } from "../components/ConditioningModal.jsx";

function VersioneBox({ label, testo, colore }) {
  return (
    <div style={{ background: ui.inset, borderRadius: radiusUi.chip, padding: "13px 15px", marginTop: 10 }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: colore, marginBottom: 5 }}>{label}</div>
      <div style={{ ...typeUi.meta, color: ui.t2, lineHeight: 1.6 }}>{testo}</div>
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
                <div key={ri} style={{ fontSize: 13, color: ri === 0 ? ui.t1 : ui.t2, lineHeight: 1.7, fontWeight: ri === 0 ? 600 : 400 }}>{testoEn(r)}</div>
              ))}
            </div>
          )}
          {workout.corpo.map((p, pi) => (
            <p key={pi} style={{ ...typeUi.body, color: ui.t2, margin: "0 0 11px" }}>{testoEn(p)}</p>
          ))}
          {workout.base && <VersioneBox label="Versione base" testo={testoEn(workout.base)} colore={ui.t1} />}
          {workout.avanzata && <VersioneBox label="Versione avanzata" testo={testoEn(workout.avanzata)} colore={ui.t1} />}
          {workout.alternativa && <VersioneBox label="Versione alternativa" testo={testoEn(workout.alternativa)} colore={ui.t1} />}

          {picking ? (
            <VersionePicker workout={workout} onSelect={(v) => { setPicking(false); onAdd(workout, v); }} onCancel={() => setPicking(false)} />
          ) : (
            <button onClick={handleClickAdd}
              style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, width: "100%", marginTop: 14, height: 46, background: accent, border: "none", borderRadius: radiusUi.chip, color: "#0B0C0D", fontSize: 15, fontWeight: 650, cursor: "pointer", fontFamily: "inherit" }}>
              + Aggiungi al diario
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function ConditioningView() {
  const { setView, selectedDay, todayKeyNow, mieiCircuiti, salvaCircuito } = useAppContext();
  const [forma, setForma] = useState(null); // cardio in creazione o modifica
  const aggiungi = useAggiungiCircuito();
  const [tab, setTab] = useState(mieiCircuiti.length ? "mio" : "cbi");
  const targetDay = selectedDay || todayKeyNow();

  const handleAdd = (workout, versione) => {
    aggiungi(targetDay, workout, versione);
    setView("calendar");
  };

  // WOD non e' una categoria del catalogo ma vive nella stessa barra: e' lo
  // stesso gesto ("scelgo il lavoro metabolico di oggi"), quindi stessa vista.
  const inWod = tab === "wod";
  const catMeta = COND_CATEGORIE[tab];

  // Scorrimento orizzontale fra le schede: le sigle sono corte e la riga
  // scorre, quindi la scheda successiva spesso non si vede nemmeno. Trascinare
  // è il gesto che ci si aspetta quando i contenuti sono affiancati.
  const schede = ["mio", "cbi", "cai", "wc", "power", "finisher", "wod"];
  const swipe = useSwipeOrizzontale(
    () => setTab(t => scorriScheda(schede, t, -1)),
    () => setTab(t => scorriScheda(schede, t, +1)),
  );
  const accent = ui.accent;
  const [spin, setSpin] = useState(() => { try { return localStorage.getItem("sc_cond_spin") === "1"; } catch { return false; } });
  const scegliSpin = v => { setSpin(v); try { localStorage.setItem("sc_cond_spin", v ? "1" : "0"); } catch { /* vale solo per ora */ } };
  // Il numero resta quello della lista intera: è così che li si ritrova
  const tutti = inWod ? [] : COND_WORKOUTS.filter(w => w.categoria === tab).map((w, i) => ({ w, i }));
  const perSpin = tutti.filter(({ w }) => w.mezzo === "cyclette" || w.spin);
  const workouts = spin && perSpin.length ? perSpin : tutti;

  if (forma) return (
    <div style={{ padding: "8px 0 24px" }}>
      <FormFasi iniziale={forma} onAnnulla={() => setForma(null)} onSalva={c => { salvaCircuito(c); setForma(null); }} />
    </div>
  );

  return (
    <div style={{ padding: "16px 0 24px" }} {...swipe}>
      {/* Tab bar */}
      <div style={{ display: "flex", gap: 2, marginBottom: spaceUi.row, overflowX: "auto", background: ui.inset, borderRadius: radiusUi.pill, padding: 3, scrollbarWidth: "none" }}>
        {[["mio", { sigla: "Miei" }], ...Object.entries(COND_CATEGORIE)].map(([key, meta]) => {
          const active = tab === key;
          return (
            <button key={key} className="tocco" onClick={() => setTab(key)}
              style={{
                padding: "8px 9px", borderRadius: 999, flexGrow: 1, border: "none",
                background: active ? ui.card2 : "transparent",
                color: active ? ui.accent : ui.t3, fontSize: 13, fontWeight: active ? 650 : 500,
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
        <button className="tocco" onClick={() => setTab("wod")}
          style={{
            padding: "8px 9px", borderRadius: 999, flexGrow: 1, border: "none",
            background: inWod ? ui.card2 : "transparent",
            color: inWod ? ui.accent : ui.t3, fontSize: 13, fontWeight: inWod ? 650 : 500,
            cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap", flexShrink: 0,
            boxShadow: inWod ? "0 1px 3px rgba(0,0,0,0.45)" : "none",
            transition: "background 180ms ease-out, color 180ms ease-out",
          }}>
          WOD
        </button>
      </div>

      {inWod ? <WodPanel /> : tab === "mio" ? <PannelloMiei giorno={targetDay} onForma={setForma} /> : (<>
      {/* Category header */}
      <div style={{ fontSize: 20, fontWeight: 650, color: ui.t1, letterSpacing: "-0.02em", marginBottom: 10 }}>
        {catMeta.label}
      </div>
      {catMeta.intro && (
        <div style={{ background: ui.card, borderRadius: radiusUi.card, padding: spaceUi.card, marginBottom: spaceUi.gap }}>
          <p style={{ ...typeUi.body, color: ui.t2, margin: 0 }}>{catMeta.intro}</p>
        </div>
      )}

      {(tab === "cbi" || tab === "cai") && <MieiDelTipo tipo={tab} giorno={targetDay} onForma={setForma} />}

      {/* Workout cards */}
      {perSpin.length > 0 && (
        <div role="radiogroup" aria-label="Quali circuiti" style={{ display: "flex", gap: 8, margin: `0 0 ${spaceUi.gap}px` }}>
          {[[false, "Tutti", tutti.length], [true, "Spinbike", perSpin.length]].map(([v, nome, n]) => (
            <button key={nome} role="radio" aria-checked={spin === v} onClick={() => scegliSpin(v)}
              style={{ minHeight: 44, padding: "0 16px", borderRadius: 999, border: "none", background: spin === v ? `${accent}22` : ui.card, color: spin === v ? accent : ui.t2, fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>{nome} {n}</button>
          ))}
        </div>
      )}
      {workouts.map(({ w, i }) => (
        <CondCard key={w.id} workout={w} index={i} accent={accent} onAdd={handleAdd} />
      ))}
      </>)}

    </div>
  );
}
