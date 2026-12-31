// ─── PROGRESSI ────────────────────────────────────────────────────────────────
// Tre schede, una domanda ciascuna: sto diventando più forte (Forza), ogni muscolo
// lavora abbastanza (Muscoli), faccio abbastanza cardio (Cardio). I dettagli si
// aprono da una riga. Contano solo le serie svolte: vedi sessionsToArray.
import { useState, useMemo } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { ProgForza } from "../components/ProgForza.jsx";
import { ProgMuscoli } from "../components/ProgMuscoli.jsx";
import { ProgCardio } from "../components/ProgCardio.jsx";
import { primario, testo, RigaPagina } from "../components/NutriBase.jsx";
import { sessionsToArray } from "../lib/progressStats.js";
import { tutteLeAlzate } from "../lib/statsAlzate.js";
import { riepilogoSettimana } from "../lib/settimana.js";
import { annoDaRaccontare } from "../lib/anno.js";
import { ui } from "../lib/tokens.js";

// "ipertrofia" resta l'identificativo salvato in localStorage; a schermo è Muscoli
const SCHEDE = [["forza", "Forza"], ["ipertrofia", "Muscoli"], ["cardio", "Cardio"]];

const riquadro = { flex: 1, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, minHeight: 44, padding: "0 14px", border: "none", borderRadius: 12, fontSize: 13, fontWeight: 600, whiteSpace: "nowrap", cursor: "pointer", fontFamily: "inherit" };

export function Dashboard() {
  const { timerWodLog, profile, sessions, bwLog, cardioLog, setView, todayKeyNow } = useAppContext();
  const oggi = todayKeyNow();
  const [scheda, setScheda] = useState(() => {
    try { const t = localStorage.getItem("pb_dash_tab"); return SCHEDE.some(([id]) => id === t) ? t : "forza"; } catch { return "forza"; }
  });
  const vai = t => { setScheda(t); try { localStorage.setItem("pb_dash_tab", t); } catch { /* no-op */ } };

  const sessArr = useMemo(() => sessionsToArray(sessions).filter(s => s.date <= oggi), [sessions, oggi]);
  const alzate = useMemo(() => tutteLeAlzate(sessions, profile, { bwLog, todayKey: oggi }), [sessions, profile, bwLog, oggi]);
  const settimana = useMemo(() => riepilogoSettimana({ sessArr, cardioLog, sessions, todayKey: oggi }), [sessArr, cardioLog, sessions, oggi]);

  const vuoto = !sessArr.length && !alzate.principali.some(a => a.valore > 0) && !alzate.altri.length
    && !Object.values(cardioLog || {}).some(l => l?.length);
  if (vuoto) {
    return (
      <div style={{ padding: "18vh 0 24px", textAlign: "center" }}>
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: "-0.02em", color: ui.t1 }}>Qui vedrai se stai migliorando</h1>
        <p style={{ ...testo, fontSize: 15, margin: "10px 0 24px" }}>Crea un protocollo e registra i tuoi allenamenti: massimali, serie per muscolo e cardio compaiono da soli.</p>
        <button onClick={() => setView("feedback")} style={primario}>Inizia qui</button>
      </div>
    );
  }

  const anno = annoDaRaccontare(oggi);
  return (
    <div style={{ padding: "10px 0 28px" }}>
      <div role="tablist" aria-label="Progressi" style={{ display: "flex", gap: 4, marginBottom: 12 }}>
        {SCHEDE.map(([id, label]) => {
          const sel = scheda === id;
          return (
            <button key={id} role="tab" aria-selected={sel} onClick={() => vai(id)}
              style={{ flex: 1, height: 44, borderRadius: 12, border: "none", background: sel ? "#1F2126" : "transparent", color: sel ? ui.t1 : ui.t2, fontWeight: sel ? 600 : 500, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>{label}</button>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
        {anno && <button onClick={() => setView("anno")} style={{ ...riquadro, background: ui.accent, color: "#1A1A00" }}>Il tuo {anno}<span aria-hidden="true">›</span></button>}
        <button onClick={() => setView("blocco")} style={{ ...riquadro, background: ui.card, color: ui.t1 }}>Le tue settimane<span aria-hidden="true" style={{ color: ui.t2 }}>›</span></button>
      </div>
      {scheda === "forza" ? <ProgForza alzate={alzate} oggi={oggi} />
        : scheda === "ipertrofia" ? <ProgMuscoli sessArr={sessArr} oggi={oggi} settimana={settimana} />
        : <ProgCardio sessArr={sessArr} sessions={sessions} cardioLog={cardioLog} timerWodLog={timerWodLog} oggi={oggi} />}
      {!anno && <div style={{ marginTop: 24, borderTop: `1px solid ${ui.hairline}` }}><RigaPagina label="Il tuo anno" onClick={() => setView("anno")} ultima /></div>}
    </div>
  );
}
