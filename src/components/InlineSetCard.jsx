// ─── INLINESETCARD ───────────────────────────────────────────────────────────
import { CampoNumero } from "./CampoNumero.jsx";
import { useState, useRef, useEffect } from "react";
import { useAppContext } from "../store/AppContext.jsx";

  export function InlineSetCard({ s, si, dkey, ei, isAmrap, prev, timed }) {
  const {
    SFORZO,
    setSetPopup,
    updateSet,
  } = useAppContext();

 const prevValid = prev && prev.kg !== "" && prev.kg != null;
 const isEmpty = (s.kg === "" || s.kg == null);
 const isRepsRange = typeof s.reps === "string" && s.reps.includes("-");
 const repsInitial = (s.reps == null || isRepsRange) ? "" : String(s.reps);
 const [kgL, setKgL] = useState(isEmpty ? "" : String(s.kg));
 const [repsL, setRepsL] = useState(repsInitial);
 const [secL, setSecL] = useState(s.sec == null ? "" : String(s.sec)); // durata isometrica in secondi
 // Risincronizza se il dato cambia da fuori (es. "usa ultima volta" dal popup, copia giorno)
 const sig = `${s.kg}|${s.reps}|${s.sec}`;
 const lastSig = useRef(sig);
 const [pulse, setPulse] = useState(false);
 const pulseTimer = useRef(null);
 // Entrare in un campo e uscirne senza scrivere non è aver svolto la serie
 const toccato = useRef(false);
 if (lastSig.current !== sig) {
   toccato.current = false;
   lastSig.current = sig;
   setKgL(isEmpty ? "" : String(s.kg));
   setRepsL((s.reps == null || isRepsRange) ? "" : String(s.reps));
   setSecL(s.sec == null ? "" : String(s.sec));
   // Pulse di conferma solo quando la card diventa/aggiorna un valore reale.
   if (!(s.kg === "" || s.kg == null) || (s.sec != null && s.sec !== "")) {
     setPulse(true);
     clearTimeout(pulseTimer.current);
     pulseTimer.current = setTimeout(() => setPulse(false), 280);
   }
 }
 useEffect(() => () => clearTimeout(pulseTimer.current), []);
 // Parsing robusto: accetta la virgola decimale (tastiera mobile IT) e scarta input non numerici
 // invece di salvare NaN (che sporcherebbe il dato anche se i totali sono protetti a valle).
 const parseNum = (raw) => {
   const v = String(raw).trim().replace(",", ".");
   if (v === "") return "";
   const n = Number(v);
   return Number.isFinite(n) ? n : null; // null = input non valido, da ignorare
 };
 const commitKg = () => { if (!toccato.current) return; const n = parseNum(kgL); if (n !== null && n > 0) updateSet(dkey, ei, si, { kg: n }); else if (n !== null && n <= 0) setKgL(""); else if (kgL.trim() === "") updateSet(dkey, ei, si, { kg: "" }); };
 const commitReps = () => { if (!toccato.current) return; const n = parseNum(repsL); if (n !== null && n > 0) updateSet(dkey, ei, si, { reps: Math.round(n) }); else if (n !== null && n <= 0) setRepsL(""); };
 const commitSec = () => { if (!toccato.current) return; const n = parseNum(secL); if (n !== null && n > 0) updateSet(dkey, ei, si, { sec: Math.round(n) }); else if (n !== null && n <= 0) setSecL(""); else if (secL.trim() === "") updateSet(dkey, ei, si, { sec: "" }); };
 // Prima di azioni che toccano il diario (e quindi forzano la risincronizzazione del componente),
 // committo i valori inline ancora in stato locale, altrimenti la digitazione non salvata va persa.
 const flushPending = () => {
   const nk = parseNum(kgL); const nr = parseNum(repsL); const ns = parseNum(secL);
   const patch = {};
   // I protocolli salvano "80" come testo e il campo lo rilegge come numero: col
   // confronto stretto risultava sempre "cambiato", e bastava aprire un giorno e
   // uscirne perché le serie precompilate prendessero il timbro di svolte.
   const diverso = (n, salvato) => salvato === "" || salvato == null || n !== Number(salvato);
   // Stesso filtro di commitKg/commitReps/commitSec: valori <= 0 vengono scartati, mai persistiti.
   if (nk !== null && nk > 0 && diverso(nk, s.kg)) patch.kg = nk; else if (kgL.trim() === "" && s.kg !== "" && s.kg != null) patch.kg = "";
   if (nr !== null && nr > 0 && diverso(nr, s.reps)) patch.reps = Math.round(nr);
   if (ns !== null && ns > 0 && diverso(ns, s.sec)) patch.sec = Math.round(ns); else if (secL.trim() === "" && s.sec !== "" && s.sec != null) patch.sec = "";
   if (Object.keys(patch).length) updateSet(dkey, ei, si, patch, s._id);
 };
 // Allo smontaggio serve la funzione dell'ultimo render: quella del primo vedeva i
 // campi com'erano all'apertura, e ciò che si stava scrivendo andava perso.
 const flushRef = useRef(flushPending);
 flushRef.current = flushPending;
 // Commetti i valori locali allo smontaggio (navigazione via prima del blur).
 useEffect(() => () => { if (toccato.current) flushRef.current(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

 const cycleSforzo = () => {
   flushPending();
   const order = [null, "warmup", "easy", "normal", "hard"];
   const idx = order.indexOf(s.sforzo || null);
   updateSet(dkey, ei, si, { sforzo: order[(idx + 1) % order.length] });
 };
 const openPopup = () => {
   flushPending();
   setSetPopup({ di: dkey, ei, si, kg: s.kg, reps: s.reps, sforzo: s.sforzo || "normal", rir: s.rir ?? "", nota: s.nota || "", prevKg: prevValid ? prev.kg : null, prevReps: prevValid ? prev.reps : null });
 };
 const sf = s.sforzo ? SFORZO[s.sforzo] : null;
 const inputStyle = (filled) => ({
   width: "100%", background: "transparent", border: "none", textAlign: "center",
   color: filled ? "#fff" : "#555", fontSize: 21, fontWeight: 800, fontFamily: "inherit",
   padding: 0, outline: "none", boxSizing: "border-box", letterSpacing: -0.5,
   fontVariantNumeric: "tabular-nums",
 });
 const done = (!isEmpty && !timed) || (timed && secL !== "");
 return (
   <div className={pulse ? "set-saved-pulse" : undefined} style={{ minWidth: 78, padding: "6px", paddingTop: 24, borderRadius: 8, background: isAmrap ? "rgba(207,240,50,0.12)" : done ? "rgba(63,185,80,0.10)" : "#242428", border: isAmrap ? "1px solid rgba(207,240,50,0.5)" : done ? "1px solid rgba(63,185,80,0.45)" : "1px solid #222226", textAlign: "center", position: "relative", transition: "background 140ms ease, border-color 140ms ease" }}>
     {/* pallino sforzo: tap per ciclare */}
     <span onClick={cycleSforzo} title="Tocca per cambiare lo sforzo"
       role="button" tabIndex={0} aria-label="Cambia livello di sforzo"
       onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); cycleSforzo(); } }}
       style={{ position: "absolute", top: 6, left: 6, width: 13, height: 13, borderRadius: "50%", background: sf ? sf.color : "#444", cursor: "pointer", border: "2px solid #242428", boxSizing: "content-box", padding: 2 }} />
     {/* menu serie completo (RIR/note/elimina) */}
     <span onClick={openPopup}
       style={{ position: "absolute", top: 3, right: 5, color: "#71717A", fontSize: 14, cursor: "pointer", lineHeight: 1, padding: 2 }}>⋯</span>
     {isAmrap ? (
       // Il carico va visto prima di sollevarlo: con la sola scritta AMRAP
       // bisognava aprire il menu per sapere quanto mettere sul bilanciere.
       <button onClick={openPopup} style={{ display: "block", width: "100%", background: "transparent", border: "none", padding: "1px 0 2px", cursor: "pointer", fontFamily: "inherit", fontVariantNumeric: "tabular-nums" }}>
         <span style={{ display: "block", color: "#fff", fontSize: 18, fontWeight: 800 }}>{isEmpty ? "AMRAP" : `${s.kg} kg`}</span>
         <span style={{ display: "block", color: "#CFEF32", fontSize: 13, fontWeight: 700, marginTop: 2 }}>{repsL !== "" ? `${repsL} rep` : isEmpty ? "scrivi" : "AMRAP"}</span>
       </button>
     ) : timed ? (
       /* Esercizio a tempo (plank ecc.): un solo campo, i secondi di tenuta */
       <div style={{ display: "flex", alignItems: "baseline", justifyContent: "center", gap: 3, marginBottom: 6 }}>
         <input type="number" inputMode="numeric" step="5" min={0} value={secL} placeholder={prev && prev.sec != null && prev.sec !== "" ? String(prev.sec) : "–"}
           onChange={e => { toccato.current = true; setSecL(e.target.value); }} onBlur={commitSec}
           onFocus={e => e.target.select()} style={{ ...inputStyle(secL !== ""), width: 44 }} />
         <span style={{ fontSize: 12, color: "#A1A1AA" }}>sec</span>
       </div>
     ) : (
       <div style={{ display: "flex", alignItems: "baseline", justifyContent: "center", gap: 3 }}>
         <CampoNumero step="2.5" min={0} value={kgL} placeholder={prevValid ? String(prev.kg) : "–"}
           onChange={e => { toccato.current = true; setKgL(e.target.value); }} onBlur={commitKg}
           onFocus={e => e.target.select()} className="senza-frecce" style={{ ...inputStyle(kgL !== ""),
             // "100.5" non ci stava: si leggeva 100, cioè un altro carico
             width: kgL.length > 4 ? 60 : kgL.length > 2 ? 52 : 46, fontSize: kgL.length > 4 ? 19 : 21 }} />
         <span style={{ fontSize: 12, color: "#A1A1AA" }}>kg</span>
       </div>
     )}
     {!isAmrap && !timed && (
       <div style={{ display: "flex", alignItems: "baseline", justifyContent: "center", gap: 3, marginTop: 2 }}>
         <input type="number" inputMode="numeric" step="1" min={0} value={repsL} placeholder={isRepsRange ? s.reps : (prevValid ? String(prev.reps) : "?")}
           onChange={e => { toccato.current = true; setRepsL(e.target.value); }} onBlur={commitReps}
           onFocus={e => e.target.select()} className="senza-frecce" style={{ ...inputStyle(repsL !== ""), width: 40, fontSize: 16, fontWeight: 600, color: repsL !== "" ? "#B4B4BC" : "#555", letterSpacing: 0 }} />
         <span style={{ fontSize: 12, color: "#A1A1AA" }}>rep</span>
       </div>
     )}
     {(s.rir !== "" && s.rir != null) && <div style={{ color: "#777", fontSize: 12, marginTop: 1 }}>RIR {s.rir}</div>}
     {isEmpty && prevValid && <span style={{ position: "absolute", bottom: 2, left: 7, fontSize: 8, color: "#71717A" }}>prec.</span>}
     {s.nota ? <span title="Nota presente" style={{ position: "absolute", bottom: 4, right: 6, width: 5, height: 5, borderRadius: "50%", background: "#58A6FF" }} /> : null}
   </div>
 );
  };

  // ── Dettaglio/log di una giornata ──
