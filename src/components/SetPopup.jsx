// ─── SETPOPUP ───────────────────────────────────────────────────────────
import { useIndietro } from "./useIndietro.js";
import { CampoNumero } from "./CampoNumero.jsx";
import { nomeEn } from "../lib/nomiEsercizi.js";
import { useAppContext } from "../store/AppContext.jsx";

  export function SetPopup() {
  const {
    SFORZO,
    removeSet,
    conAnnulla,
    sessions,
    setPopup,
    setSetPopup,
    updateSet,
  } = useAppContext();

 useIndietro(() => setSetPopup(null), !!setPopup);
 if (!setPopup) return null;
 const { di, ei, si, kg, reps, sforzo, rir, nota, prevKg, prevReps, record } = setPopup;
 const set = (patch) => setSetPopup(p => ({ ...p, ...patch }));
 const save = () => {
   // Stessa regola di InlineSetCard: kg/reps non positivi non vengono mai persistiti.
   const kgNum = kg === "" ? "" : Number(kg);
   const repsNum = Number(reps);
   updateSet(di, ei, si, {
     kg: kgNum === "" || kgNum > 0 ? kgNum : "",
     reps: repsNum > 0 ? repsNum : "",
     sforzo, rir: rir === "" ? "" : Number(rir), nota: nota || "",
   });
   // Feedback aptico di conferma (Android; su iOS Safari l'API non è disponibile → no-op).
   try { if (navigator.vibrate) navigator.vibrate(12); } catch { /* no-op */ }
   setSetPopup(null);
 };
 return (
   <div onClick={() => setSetPopup(null)}
     style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 1000 }}>
     <div onClick={e => e.stopPropagation()}
       style={{ background: "#1C1C1F", borderRadius: "16px 16px 0 0", padding: "14px 16px calc(14px + env(safe-area-inset-bottom,0px))", width: "100%", maxWidth: 480, border: "1px solid #3A3A40", maxHeight: "85vh", overflowY: "auto" }}>
       {/* Handle */}
       <div style={{ width: 32, height: 4, borderRadius: 2, background: "#3A3A40", margin: "0 auto 12px" }} />
       <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
         <div>
           <div style={{ color: "#F2F3F5", fontSize: 17, fontWeight: 700, marginBottom: 1 }}>Serie {si + 1}</div>
           <div style={{ color: "#A3A9B1", fontSize: 13, marginBottom: prevKg != null ? 8 : 12 }}>{nomeEn(sessions[di]?.sessione[ei]?.nome)}</div>
         </div>
       </div>
       {record && <div style={{ color: "#CFEF32", fontSize: 13, fontWeight: 700, marginBottom: 12 }}>★ Record: {record}</div>}
       {prevKg != null && (
         <div onClick={() => set({ kg: String(prevKg), reps: String(prevReps ?? reps) })}
           style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "rgba(207,240,50,0.08)", border: "1px solid rgba(207,240,50,0.3)", borderRadius: 8, padding: "6px 10px", marginBottom: 12, cursor: "pointer" }}>
           <span style={{ color: "#A3A9B1", fontSize: 13 }}>Ultima volta: <b style={{ color: "#CFEF32" }}>{String(prevKg).replace(/\.0+$/, "").replace(".", ",")} kg × {prevReps ?? "?"}</b></span>
           <span style={{ color: "#CFEF32", fontSize: 13, fontWeight: 700 }}>Usa →</span>
         </div>
       )}

       {/* Kg / Rip. / RIR — label a sinistra, − input + a destra */}
       {[
         { lbl: "Kg", val: kg, key: "kg", step: 2.5, extra: null },
         { lbl: "Rip.", val: reps, key: "reps", step: 1, extra: null },
         { lbl: "RIR", val: rir, key: "rir", step: 1, extra: "ripetizioni in riserva", ph: "—", max: 10 },
       ].map(f => (
         <div key={f.key} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12, width: "100%", boxSizing: "border-box" }}>
           <span style={{ color: "#A3A9B1", fontSize: 13, width: 38, flexShrink: 0 }}>{f.lbl}</span>
           <CampoNumero value={f.val} placeholder={f.ph}
             onChange={e => set({ [f.key]: e.target.value })}
             style={{ flex: 1, minWidth: 0, background: "#242428", border: "none", borderBottom: `2px solid #A3A9B1`, color: "#F2F3F5", fontSize: 17, fontWeight: 700, padding: "8px 10px", fontFamily: "inherit", boxSizing: "border-box", fontVariantNumeric: "tabular-nums" }} />
           <span onClick={() => set({ [f.key]: Math.max(0, (Number(f.val) || 0) - f.step) })}
             style={{ background: "#2A2A2E", color: "#F2F3F5", width: 44, height: 44, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, cursor: "pointer", flexShrink: 0 }}>−</span>
           <span onClick={() => set({ [f.key]: f.max ? Math.min(f.max, (Number(f.val) || 0) + f.step) : (Number(f.val) || 0) + f.step })}
             style={{ background: "#2A2A2E", color: "#F2F3F5", width: 44, height: 44, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, cursor: "pointer", flexShrink: 0 }}>+</span>
         </div>
       ))}

       {/* Selettore sforzo */}
       <div style={{ display: "flex", gap: 5, marginBottom: 10 }}>
         {["warmup", "easy", "normal", "hard"].map(k => (
           <button key={k} onClick={() => set({ sforzo: k })} aria-pressed={sforzo === k}
             style={{
               flex: 1, minHeight: 44, padding: "8px 2px", borderRadius: 8, border: "none", cursor: "pointer", fontFamily: "inherit",
               fontWeight: 700, fontSize: 13,
               background: sforzo === k ? SFORZO[k].color : "#2A2A2E",
               // In hsl perché i temi non lo traducano: su questi colori il bianco non si legge
               color: sforzo === k ? "hsl(0 0% 7%)" : "#A3A9B1",
             }}>{SFORZO[k].label}</button>
         ))}
       </div>

       {/* Commento */}
       <input value={nota || ""} placeholder="Commento (opzionale)…"
         onChange={e => set({ nota: e.target.value })}
         style={{ width: "100%", background: "#242428", border: "1px solid #3A3A40", borderRadius: 8, color: "#F2F3F5", fontSize: 15, padding: "8px 10px", fontFamily: "inherit", boxSizing: "border-box", marginBottom: 4 }} />

       <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10, gap: 12 }}>
         <span onClick={() => { conAnnulla(`Tolta la serie ${si + 1}`, di, () => removeSet(di, ei, si)); setSetPopup(null); }}
           style={{ color: "#F0625A", fontSize: 13, fontWeight: 600, cursor: "pointer", padding: "10px 4px", flexShrink: 0 }}>Elimina</span>
         <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, justifyContent: "flex-end" }}>
           <span onClick={() => setSetPopup(null)}
             style={{ color: "#8B9199", fontSize: 15, fontWeight: 500, cursor: "pointer", padding: "10px 14px" }}>Annulla</span>
           <button onClick={save}
             style={{ background: "#CFEF32", color: "#1A1A00", fontSize: 15, fontWeight: 700, cursor: "pointer", padding: "11px 28px", borderRadius: 10, border: "none", fontFamily: "inherit", letterSpacing: 0.2 }}>Salva</button>
         </div>
       </div>
     </div>
   </div>
 );
  };

  // ── Selettore esercizio (libreria per categorie, senza foto) + testo libero ──
