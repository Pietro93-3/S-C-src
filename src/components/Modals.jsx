// ─── MODALI MEMOIZZATI ────────────────────────────────────────────────────────
// Componenti estratti a livello modulo per evitare la ridefinizione a ogni render.
// Dipendenze: lib/calc.js (lastTimeForExercise).
import { nomeEn } from "../lib/nomiEsercizi.js";
import { memo } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { lastTimeForExercise } from "../lib/calc.js";

export const LastTimeModalCmp = memo(function LastTimeModalCmp({ lastTimeView, setLastTimeView, sessions }) {
  if (!lastTimeView) return null;
  const res = lastTimeForExercise(sessions, lastTimeView.name, lastTimeView.beforeKey);
  return (
    <div onClick={() => setLastTimeView(null)}
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 20 }}>
      <div onClick={e => e.stopPropagation()}
        style={{ background: "#1C1C1F", borderRadius: 16, padding: 20, width: "100%", maxWidth: 360, border: "1px solid #3A3A40" }}>
        <div style={{ color: "#F2F3F5", fontSize: 15, fontWeight: 700, marginBottom: 2 }}>Ultima volta</div>
        <div style={{ color: "#A3A9B1", fontSize: 13, marginBottom: 16 }}>{nomeEn(lastTimeView.name)}</div>
        {res ? (
          <>
            <div style={{ color: "#CFEF32", fontSize: 13, fontWeight: 700, marginBottom: 10 }}>
              {(() => { const [y, m, d] = res.date.split("-"); return `${d}/${m}/${y}`; })()}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {res.serie.map((s, i) => (
                <div key={i} style={{ minWidth: 60, padding: "6px 8px", borderRadius: 8, background: "#242428", border: "1px solid #222226", textAlign: "center" }}>
                  <div style={{ color: "#F2F3F5", fontSize: 15, fontWeight: 700 }}>{s.kg !== "" && s.kg != null ? s.kg : "–"}<span style={{ fontSize: 13, color: "#A3A9B1" }}> kg</span></div>
                  <div style={{ color: "#A3A9B1", fontSize: 13 }}>{s.reps} rep</div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div style={{ color: "#A3A9B1", fontSize: 13 }}>Nessuna esecuzione precedente registrata per questo esercizio.</div>
        )}
        <button onClick={() => setLastTimeView(null)}
          style={{ width: "100%", background: "#2A2A2E", color: "#A3A9B1", border: "none", borderRadius: 8, padding: "11px", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit", marginTop: 18 }}>Chiudi</button>
      </div>
    </div>
  );
});

export const ExNoteModalCmp = memo(function ExNoteModalCmp({ exNote, setExNote, setExerciseComment }) {
  if (!exNote) return null;
  return (
    <div onClick={() => setExNote(null)}
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 20 }}>
      <div onClick={e => e.stopPropagation()}
        style={{ background: "#1C1C1F", borderRadius: 16, padding: 20, width: "100%", maxWidth: 360, border: "1px solid #3A3A40" }}>
        <div style={{ color: "#F2F3F5", fontSize: 15, fontWeight: 700, marginBottom: 14 }}>Commento esercizio</div>
        <textarea autoFocus value={exNote.text} onChange={e => setExNote(p => ({ ...p, text: e.target.value }))}
          placeholder="Es. tecnica, sensazioni, note…" rows={4}
          style={{ width: "100%", background: "#242428", border: "1px solid #3A3A40", borderRadius: 8, color: "#F2F3F5", fontSize: 15, padding: "10px 12px", fontFamily: "inherit", boxSizing: "border-box", resize: "vertical" }} />
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 18, marginTop: 14 }}>
          <span onClick={() => setExNote(null)} style={{ color: "#A3A9B1", fontSize: 15, fontWeight: 700, cursor: "pointer", padding: "8px" }}>ANNULLA</span>
          <span onClick={() => { setExerciseComment(exNote.dkey, exNote.ei, exNote.text.trim()); setExNote(null); }}
            style={{ color: "#3FB950", fontSize: 15, fontWeight: 700, cursor: "pointer", padding: "8px" }}>SALVA</span>
        </div>
      </div>
    </div>
  );
});

// Wrappers che leggono stato dal context — usati nel render di PowerbuildingApp.
export function LastTimeModal() {
  const { lastTimeView, setLastTimeView, sessions } = useAppContext();
  return <LastTimeModalCmp lastTimeView={lastTimeView} setLastTimeView={setLastTimeView} sessions={sessions} />;
}

export function ExNoteModal() {
  const { exNote, setExNote, setExerciseComment } = useAppContext();
  return <ExNoteModalCmp exNote={exNote} setExNote={setExNote} setExerciseComment={setExerciseComment} />;
}
