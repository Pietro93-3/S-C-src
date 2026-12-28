// ─── COPYFROMMODAL ───────────────────────────────────────────────────────────
import { useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { ConfirmDialog } from "./ConfirmDialog.jsx";

  export function CopyFromModal() {
  const {
    copyExercisesFromDay,
    copyFrom,
    sessions,
    setCopyFrom,
  } = useAppContext();
  const [confirmCopy, setConfirmCopy] = useState(null);

 if (!copyFrom) return null;
 const days = Object.keys(sessions).filter(k => k !== copyFrom.toKey && sessions[k] && sessions[k].sessione && sessions[k].sessione.length).sort().reverse();
 const destExistingCount = sessions[copyFrom.toKey]?.sessione?.length || 0;
 const doCopy = (k) => { copyExercisesFromDay(k, copyFrom.toKey); setCopyFrom(null); };
 const handlePick = (k) => {
   if (destExistingCount > 0) { setConfirmCopy(k); return; }
   doCopy(k);
 };
 return (
   <div onClick={() => setCopyFrom(null)}
     style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 20 }}>
     <div onClick={e => e.stopPropagation()}
       style={{ background: "#1C1C1F", borderRadius: 16, padding: 20, width: "100%", maxWidth: 360, border: "1px solid #3A3A40", maxHeight: "80vh", display: "flex", flexDirection: "column" }}>
       <div style={{ color: "#F2F3F5", fontSize: 15, fontWeight: 700, marginBottom: 4 }}>Copia esercizi da…</div>
       <div style={{ color: "#A3A9B1", fontSize: 13, marginBottom: 14 }}>Gli esercizi vengono aggiunti al giorno (i carichi vengono azzerati).</div>
       <div style={{ overflowY: "auto", flex: 1 }}>
         {days.length ? days.map(k => {
           const [y, m, d] = k.split("-");
           const s = sessions[k];
           return (
             <div key={k} onClick={() => handlePick(k)}
               style={{ padding: "11px 10px", borderRadius: 8, cursor: "pointer", borderBottom: "1px solid #222226", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
               <span style={{ color: "#F2F3F5", fontSize: 13, fontWeight: 600 }}>{d}/{m}/{y}</span>
               <span style={{ color: "#A3A9B1", fontSize: 13 }}>{s.sessione.length} esercizi · {s.groups.join(" ")}</span>
             </div>
           );
         }) : <div style={{ color: "#A3A9B1", fontSize: 13 }}>Nessun altro giorno con esercizi registrati.</div>}
       </div>
       <button onClick={() => setCopyFrom(null)}
         style={{ background: "#2A2A2E", color: "#A3A9B1", border: "none", borderRadius: 8, padding: "11px", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit", marginTop: 10 }}>Chiudi</button>
     </div>
     <ConfirmDialog open={!!confirmCopy}
       message={`Il giorno di destinazione ha già ${destExistingCount} esercizi. Aggiungere anche quelli copiati?`}
       confirmLabel="Aggiungi" onConfirm={() => doCopy(confirmCopy)} onClose={() => setConfirmCopy(null)} />
   </div>
 );
  };

  // ── Metodiche di allenamento (AMRAP, EMOM, Tabata, Ladder) ──
