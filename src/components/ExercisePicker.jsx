// ─── EXERCISEPICKER ───────────────────────────────────────────────────────────
import { useAppContext } from "../store/AppContext.jsx";
import { EXERCISE_CATEGORIES, EXERCISE_LIBRARY, GROUP_COLORS } from "../data/exercises.jsx";
import { loadLS } from "../lib/storage.js";

  export function ExercisePicker() {
  const {
    addExerciseToDay,
    exPicker,
    replaceDayExercise,
    setExPicker,
  } = useAppContext();
  const customExercises = loadLS("pb_custom_exercises", []);

 if (!exPicker) return null;
 const q = exPicker.q || "";
 const setQ = (v) => setExPicker(p => ({ ...p, q: v }));
 const choose = (name) => {
   if (exPicker.mode === "replace") replaceDayExercise(exPicker.dkey, exPicker.ei, name);
   else addExerciseToDay(exPicker.dkey, name);
   setExPicker(null);
 };
 const ql = q.trim().toLowerCase();
 const allNames = [...EXERCISE_LIBRARY, ...(customExercises || []).map(e => e.name)];
 return (
   <div onClick={() => setExPicker(null)}
     style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 1000 }}>
     <div onClick={e => e.stopPropagation()}
       style={{ background: "#141416", borderRadius: "16px 16px 0 0", padding: 18, width: "100%", maxWidth: 480, border: "1px solid #3A3A40", maxHeight: "85vh", display: "flex", flexDirection: "column" }}>
       <div style={{ color: "#fff", fontSize: 16, fontWeight: 800, marginBottom: 12 }}>
         {exPicker.mode === "replace" ? "Sostituisci esercizio" : "Aggiungi esercizio"}
       </div>
       <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Cerca o scrivi un nome…"
         style={{ width: "100%", background: "#242428", border: "1px solid #3A3A40", borderRadius: 8, color: "#fff", fontSize: 14, padding: "10px 12px", fontFamily: "inherit", boxSizing: "border-box", marginBottom: 12 }} />
       {ql && !allNames.some(n => n.toLowerCase() === ql) && (
         <button onClick={() => choose(q.trim())}
           style={{ background: "#CFEF32", color: "#242428", border: "none", borderRadius: 8, padding: "10px", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit", marginBottom: 12 }}>
           Usa "{q.trim()}"
         </button>
       )}
       <div style={{ overflowY: "auto", flex: 1 }}>
         {/* Esercizi personalizzati dell'utente — in cima al picker */}
         {(customExercises || []).length > 0 && (() => {
           const items = customExercises.filter(e => !ql || e.name.toLowerCase().includes(ql));
           if (!items.length) return null;
           return (
             <div style={{ marginBottom: 12 }}>
               <div style={{ fontSize: 12, color: "#CFEF32", fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 4 }}>I tuoi esercizi</div>
               {items.map(e => (
                 <div key={e.name} onClick={() => choose(e.name)}
                   style={{ padding: "10px 8px", borderRadius: 8, cursor: "pointer", color: "#ddd", fontSize: 13, borderBottom: "1px solid #1C1C1F" }}>
                   {e.name}
                 </div>
               ))}
             </div>
           );
         })()}
         {Object.entries(EXERCISE_CATEGORIES).map(([cat, exs]) => {
           const items = exs.filter(n => !ql || n.toLowerCase().includes(ql));
           if (!items.length) return null;
           return (
             <div key={cat} style={{ marginBottom: 12 }}>
               <div style={{ fontSize: 12, color: GROUP_COLORS[cat] || "#888", fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 4 }}>{cat}</div>
               {items.map(n => (
                 <div key={n} onClick={() => choose(n)}
                   style={{ padding: "10px 8px", borderRadius: 8, cursor: "pointer", color: "#ddd", fontSize: 13, borderBottom: "1px solid #1C1C1F" }}>
                   {n}
                 </div>
               ))}
             </div>
           );
         })}
       </div>
       <button onClick={() => setExPicker(null)}
         style={{ background: "#2A2A2E", color: "#aaa", border: "none", borderRadius: 8, padding: "11px", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit", marginTop: 8 }}>Chiudi</button>
     </div>
   </div>
 );
  };

  // ── Sostituzione guidata per dolore/fastidio: scegli la zona, poi un'alternativa sicura ──
