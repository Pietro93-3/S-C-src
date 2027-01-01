// ─── INLINESETCARD ───────────────────────────────────────────────────────────
import { assurdo } from "../lib/serieSvolta.js";
import { CampoNumero } from "./CampoNumero.jsx";
import { useState, useRef, useEffect } from "react";
import { useAppContext } from "../store/AppContext.jsx";

  // Quattro serie per fila. In flex e non in griglia: fra le serie passano anche i riquadri dei metodi, larghi tutto.
  export const QUARTO = { flex: "0 0 calc((100% - 18.5px) / 4)", minWidth: 0, boxSizing: "border-box" };

  export function InlineSetCard({ s, si, dkey, ei, isAmrap, prev, timed, fatta = false, futuro = false, record = null }) {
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
 // Verde solo se la serie è fatta: i numeri li scrive anche il protocollo.
 const done = fatta && !futuro;
 // Entrare in un campo e uscirne senza scrivere non è aver svolto la serie
 const toccato = useRef(false);
 // Scrivere il peso e toccare subito la spunta: uscire dal campo l'ha già segnata
 // fatta, e lo stesso tocco la toglierebbe.
 const appenaScritta = useRef(0);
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
 const commitKg = () => { if (!toccato.current) return; if (!done) appenaScritta.current = Date.now(); const n = parseNum(kgL); if (assurdo("kg", n)) setKgL(s.kg == null ? "" : String(s.kg)); else if (n !== null && n > 0) updateSet(dkey, ei, si, { kg: n }); else if (n !== null && n <= 0) setKgL(""); else if (kgL.trim() === "") updateSet(dkey, ei, si, { kg: "" }); };
 const commitReps = () => { if (!toccato.current) return; if (!done) appenaScritta.current = Date.now(); const n = parseNum(repsL); if (assurdo("reps", n)) setRepsL(s.reps == null ? "" : String(s.reps)); else if (n !== null && n > 0) updateSet(dkey, ei, si, { reps: Math.round(n) }); else if (n !== null && n <= 0) setRepsL(""); };
 const commitSec = () => { if (!toccato.current) return; if (!done) appenaScritta.current = Date.now(); const n = parseNum(secL); if (assurdo("sec", n)) setSecL(s.sec == null ? "" : String(s.sec)); else if (n !== null && n > 0) updateSet(dkey, ei, si, { sec: Math.round(n) }); else if (n !== null && n <= 0) setSecL(""); else if (secL.trim() === "") updateSet(dkey, ei, si, { sec: "" }); };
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
   if (nk !== null && nk > 0 && !assurdo("kg", nk) && diverso(nk, s.kg)) patch.kg = nk; else if (kgL.trim() === "" && s.kg !== "" && s.kg != null) patch.kg = "";
   if (nr !== null && nr > 0 && !assurdo("reps", nr) && diverso(nr, s.reps)) patch.reps = Math.round(nr);
   if (ns !== null && ns > 0 && !assurdo("sec", ns) && diverso(ns, s.sec)) patch.sec = Math.round(ns); else if (secL.trim() === "" && s.sec !== "" && s.sec != null) patch.sec = "";
   if (Object.keys(patch).length) updateSet(dkey, ei, si, patch, s._id);
 };
 // Allo smontaggio serve la funzione dell'ultimo render: quella del primo vedeva i
 // campi com'erano all'apertura, e ciò che si stava scrivendo andava perso.
 const flushRef = useRef(flushPending);
 flushRef.current = flushPending;
 // Commetti i valori locali allo smontaggio (navigazione via prima del blur).
 useEffect(() => () => { if (toccato.current) flushRef.current(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

 // Quello che si legge in grigio è l'ultima volta: dire com'è andata o spuntare la serie
 // vuol dire "come quella", e da suggerimento diventa scritto
 const comeIlGrigio = () => {
   if (timed) return secL === "" && Number(prev?.sec) > 0 ? { sec: Number(prev.sec) } : {};
   return {
     ...(kgL === "" && prevValid && Number(prev.kg) > 0 ? { kg: Number(prev.kg) } : null),
     // Un intervallo (8-10) o un AMRAP: quante ne hai fatte lo sai solo tu
     ...(!(parseNum(repsL) > 0) && !isAmrap && !isRepsRange && Number(prev?.reps) > 0 ? { reps: Number(prev.reps) } : null),
   };
 };
 const cycleSforzo = () => {
   flushPending();
   const order = [null, "warmup", "easy", "normal", "hard"];
   const idx = order.indexOf(s.sforzo || null);
   const sforzo = order[(idx + 1) % order.length];
   updateSet(dkey, ei, si, { ...(sforzo && !futuro ? comeIlGrigio() : null), sforzo });
 };
 const openPopup = kg => {
   flushPending();
   setSetPopup({ di: dkey, ei, si, kg: typeof kg === "number" ? kg : s.kg, reps: s.reps, sforzo: s.sforzo || "normal", rir: s.rir ?? "", nota: s.nota || "", prevKg: prevValid ? prev.kg : null, prevReps: prevValid ? prev.reps : null, record: done ? record : null });
 };
 // "8-10 rep" in un quarto di riga non ci sta: resta l'intervallo
 const grigio = prevValid ? String(prev.kg).replace(/\.0+$/, "").replace(".", ",") : "–";
 const soloNumero = repsL === "" && isRepsRange;
 const sf = s.sforzo ? SFORZO[s.sforzo] : null;
 const inputStyle = (filled) => ({
   width: "100%", background: "transparent", border: "none", textAlign: "center",
   color: filled ? "#F2F3F5" : "#8B9199", fontSize: 17, fontWeight: 700, fontFamily: "inherit",
   padding: 0, outline: "none", boxSizing: "border-box", letterSpacing: -0.5,
   fontVariantNumeric: "tabular-nums",
 });
 const spunta = () => {
   if (done && Date.now() - appenaScritta.current < 700) { appenaScritta.current = 0; return; }
   if (done) { updateSet(dkey, ei, si, { eseguita: false, daFare: true, ts: undefined }); return; }
   flushPending();
   const patch = { eseguita: true, ...comeIlGrigio() };
   const manca = timed ? secL === "" && !patch.sec : !(parseNum(repsL) > 0) && !patch.reps;
   if (manca) { openPopup(patch.kg); return; }
   updateSet(dkey, ei, si, patch);
   try { if (navigator.vibrate) navigator.vibrate(12); } catch { /* no-op */ }
 };
 const angolo = { position: "absolute", top: -11, width: "calc(50% + 4px)", height: 36, padding: 0, background: "transparent", border: "none", cursor: "pointer", zIndex: 1 };
 return (
   <div className={pulse ? "set-saved-pulse" : undefined} style={{ ...QUARTO, padding: futuro ? "18px 2px 7px" : "18px 2px 0", borderRadius: 8, background: isAmrap ? "rgba(207,240,50,0.12)" : done ? "rgba(63,185,80,0.10)" : "#242428", border: isAmrap ? "1px solid rgba(207,240,50,0.5)" : done ? "1px solid rgba(63,185,80,0.45)" : "1px solid #222226", textAlign: "center", position: "relative", transition: "background 140ms ease, border-color 140ms ease" }}>
     {/* pallino sforzo: tap per ciclare */}
     {/* Il cerchio è piccolo, l'area da toccare no: su iPhone il dito deve cadere
         proprio dentro, Chrome su Android invece aggancia il bersaglio più vicino. */}
     <button type="button" onClick={cycleSforzo} aria-label="Cambia livello di sforzo" style={{ ...angolo, left: -4 }}>
       <span style={{ position: "absolute", top: 13, left: 10, width: 13, height: 13, borderRadius: "50%", background: sf ? sf.color : "#4A4A50" }} />
     </button>
     {done && record && (
       <span role="img" aria-label={`Nuovo record: ${record}`} title={`Nuovo record: ${record}`}
         style={{ position: "absolute", bottom: 10, left: "calc(50% + 13px)", width: 13, height: 13, pointerEvents: "none" }}>
         <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true" style={{ display: "block" }}><path fill="#CFEF32" d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.2L12 18l-6.3 3.5L7 14.3l-5.2-5 7.1-.9z" /></svg>
       </span>
     )}
     {/* menu serie completo (RIR/note/elimina) */}
     <button type="button" onClick={openPopup} aria-label="Apri la serie" style={{ ...angolo, right: -4 }}>
       <span style={{ position: "absolute", top: 13, right: 10, color: "#8B9199", fontSize: 15, lineHeight: 1 }}>⋯</span>
     </button>
     {isAmrap ? (
       // Il carico va visto prima di sollevarlo: con la sola scritta AMRAP
       // bisognava aprire il menu per sapere quanto mettere sul bilanciere.
       <button onClick={openPopup} style={{ display: "block", width: "100%", background: "transparent", border: "none", padding: "1px 0 2px", cursor: "pointer", fontFamily: "inherit", fontVariantNumeric: "tabular-nums" }}>
         <span style={{ display: "block", color: "#F2F3F5", fontSize: isEmpty ? 13 : 17, fontWeight: 700 }}>{isEmpty ? "AMRAP" : String(s.kg).replace(".", ",")}</span>
         <span style={{ display: "block", color: "#CFEF32", fontSize: 13, fontWeight: 700, marginTop: 2 }}>{repsL !== "" ? `${repsL} rep` : isEmpty ? "scrivi" : "AMRAP"}</span>
       </button>
     ) : timed ? (
       /* Esercizio a tempo (plank ecc.): un solo campo, i secondi di tenuta */
       <label style={{ display: "flex", alignItems: "baseline", justifyContent: "center", gap: 3, marginBottom: 6 }}>
         <CampoNumero intero step="5" min={0} value={secL} placeholder={prev && prev.sec != null && prev.sec !== "" ? String(prev.sec) : "–"}
           onChange={e => { toccato.current = true; setSecL(e.target.value); }} onBlur={commitSec} style={{ ...inputStyle(secL !== ""), width: `${Math.max(1, (secL || String(prev?.sec ?? "")).length) + 0.2}ch`, textAlign: "right" }} aria-label={`Secondi, serie ${si + 1}`} />
         <span style={{ fontSize: 13, color: "#A3A9B1" }}>sec</span>
       </label>
     ) : (
       <div style={{ display: "flex", alignItems: "baseline", justifyContent: "center", gap: 3 }}>
         <CampoNumero step="2.5" min={0} value={kgL} placeholder={grigio}
           onChange={e => { toccato.current = true; setKgL(e.target.value); }} onBlur={commitKg} className="senza-frecce" style={{ ...inputStyle(kgL !== ""),
             // "102,5" deve starci intero: tagliato si legge 102, cioè un altro carico
             width: "100%" }} aria-label={`Kg, serie ${si + 1}`} />
       </div>
     )}
     {!isAmrap && !timed && (
       <label style={{ display: "flex", alignItems: "baseline", justifyContent: "center", gap: 3, marginTop: -1 }}>
         <CampoNumero intero step="1" min={0} value={repsL} placeholder={isRepsRange ? s.reps : (prevValid ? String(prev.reps) : "?")}
           onChange={e => { toccato.current = true; setRepsL(e.target.value); }} onBlur={commitReps} className="senza-frecce" style={{ ...inputStyle(repsL !== ""), width: soloNumero ? "100%" : `${Math.max(1, (repsL || (prevValid ? String(prev.reps) : "")).length) + 0.2}ch`, fontSize: 13, fontWeight: 600, color: repsL !== "" ? "#A3A9B1" : "#8B9199", letterSpacing: 0, textAlign: soloNumero ? "center" : "right" }} aria-label={`Ripetizioni, serie ${si + 1}`} />
         {!soloNumero && <span style={{ fontSize: 13, color: "#A3A9B1" }}>rep</span>}
       </label>
     )}
     {(s.rir !== "" && s.rir != null) && <div style={{ color: "#8B9199", fontSize: 13, marginTop: 1 }}>RIR {s.rir}</div>}
     {!futuro && (
       <button type="button" onClick={spunta} aria-pressed={done} aria-label={done ? `Serie ${si + 1} fatta: tocca per togliere la spunta` : `Segna fatta la serie ${si + 1}`}
         style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "calc(100% + 4px)", height: 32, margin: "0 -2px", padding: 0, background: "transparent", border: "none", cursor: "pointer" }}>
         <svg width="19" height="19" viewBox="0 0 22 22" aria-hidden="true">
           <circle cx="11" cy="11" r="9.5" fill={done ? "#3FB950" : "none"} stroke={done ? "#3FB950" : "#8B9199"} strokeWidth="1.6" />
           <path d="M6.8 11.4l2.9 2.9 5.6-6.2" fill="none" stroke={done ? "#08200E" : "#8B9199"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
         </svg>
       </button>
     )}
     {s.nota ? <span title="Nota presente" style={{ position: "absolute", bottom: 4, right: 6, width: 5, height: 5, borderRadius: "50%", background: "#A3A9B1" }} /> : null}
   </div>
 );
  };

  // ── Dettaglio/log di una giornata ──
