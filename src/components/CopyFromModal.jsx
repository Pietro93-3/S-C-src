// ─── COPYFROMMODAL ───────────────────────────────────────────────────────────
import { useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { Foglio } from "./Foglio.jsx";
import { giorniDaCopiare } from "../lib/copiaGiorno.js";
import { GROUP_COLORS, groupLabel } from "../data/exercises.jsx";
import { testoEn } from "../lib/nomiEsercizi.js";
import { ui } from "../lib/tokens.js";
import { ConfirmDialog } from "./ConfirmDialog.jsx";

const data = k => new Date(`${k}T12:00`).toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "short" });

  export function CopyFromModal() {
  const {
    copyExercisesFromDay,
    copyFrom,
    sessions,
    setCopyFrom,
  } = useAppContext();
  const [tutti, setTutti] = useState(false);
  const [confirmCopy, setConfirmCopy] = useState(null);

 if (!copyFrom) return null;
 const { fatti, altri } = giorniDaCopiare(sessions, copyFrom.toKey);
 const destExistingCount = sessions[copyFrom.toKey]?.sessione?.length || 0;
 const doCopy = (k) => { copyExercisesFromDay(k, copyFrom.toKey); setCopyFrom(null); };
 const handlePick = (k) => {
   if (destExistingCount > 0) { setConfirmCopy(k); return; }
   doCopy(k);
 };
 const riga = ({ chiave, volte }) => {
   const sess = sessions[chiave];
   return (
     <button key={chiave} onClick={() => handlePick(chiave)}
       style={{ display: "block", width: "100%", padding: "11px 14px", marginBottom: 8, borderRadius: 14, border: "none", background: ui.inset, textAlign: "left", cursor: "pointer", fontFamily: "inherit" }}>
       <span style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 13, color: ui.t2 }}>
         <span style={{ display: "flex", flexWrap: "wrap", gap: "0 9px", fontWeight: 600 }}>{(sess.groups || []).map(g => <span key={g} style={{ color: GROUP_COLORS[g] || ui.t2 }}>{groupLabel(g)}</span>)}</span>
         <span style={{ whiteSpace: "nowrap" }}>{data(chiave)}</span>
       </span>
       <span style={{ display: "block", fontSize: 15, lineHeight: 1.4, color: ui.t1, marginTop: 3 }}>{sess.sessione.map(ex => testoEn(ex.nome.replace(/^Finisher — /, ""))).join(", ")}</span>
       {volte > 1 && <span style={{ display: "block", fontSize: 13, color: ui.t2, marginTop: 2 }}>Fatto {volte} volte</span>}
     </button>
   );
 };
 const sezione = { fontSize: 13, fontWeight: 600, color: ui.t2, margin: "16px 2px 8px" };
 return (
   <>
     <Foglio titolo="Copia un giorno" sotto="Serie e ripetizioni sono già scritte, i kg li metti tu." onClose={() => setCopyFrom(null)}>
       {fatti.length > 0 && <><div style={sezione}>Già fatti</div>{(tutti ? fatti : fatti.slice(0, 8)).map(riga)}{!tutti && fatti.length > 8 && <button onClick={() => setTutti(true)} style={{ width: "100%", minHeight: 44, background: "transparent", border: "none", color: ui.accent, fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Mostra gli altri {fatti.length - 8}</button>}</>}
       {altri.length > 0 && <><div style={sezione}>Non ancora fatti</div>{altri.map(riga)}</>}
       {!fatti.length && !altri.length && <div style={{ ...sezione, fontWeight: 400 }}>Nessun altro giorno con esercizi.</div>}
     </Foglio>
     <ConfirmDialog open={!!confirmCopy}
       message={`Il giorno di destinazione ha già ${destExistingCount} esercizi. Aggiungere anche quelli copiati?`}
       confirmLabel="Aggiungi" onConfirm={() => doCopy(confirmCopy)} onClose={() => setConfirmCopy(null)} />
   </>
 );
  };

  // ── Metodiche di allenamento (AMRAP, EMOM, Tabata, Ladder) ──
