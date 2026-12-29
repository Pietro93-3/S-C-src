// ─── CARDIOMODAL ───────────────────────────────────────────────────────────
import { bpmValido, AVVISO_BPM } from "../lib/misureCorpo.js";
import { CARDIO_MAX } from "../lib/schedule.js";
import { CampoNumero } from "./CampoNumero.jsx";
import { useAppContext } from "../store/AppContext.jsx";
import { testoEn } from "../lib/nomiEsercizi.js";
import { CARDIO_TYPES, CARDIO_INTENSITIES, BOZZA_CARDIO, MEZZI_CIRCUITO, bozzaDi } from "../data/cardio.js";
import { cardioIconMap } from "./icons.jsx";
import { AfterburnerFoglio } from "./Afterburner.jsx";
import { RunningAnalysis } from "./RunningAnalysis.jsx";

  export function CardioModal() {
  const {
    cardioDraft,
    cardioLog,
    cardioModal,
    logCardio,
    salvaCardioEsercizio,
    sessions,
    updateCardio,
    setCardioDraft,
    setCardioModal,
  } = useAppContext();

 if (!cardioModal) return null;
 // Chiudendo si svuota anche il modulo: i valori lasciati a metà ricomparivano
 // alla prossima attività.
 const close = () => { setCardioDraft(BOZZA_CARDIO); setCardioModal(null); };
 if (cardioModal.aft) return <AfterburnerFoglio richiesta={cardioModal} onChiudi={close} />;
 // Con `ei` si registra il lavoro di un circuito già in diario
 const circuito = cardioModal.ei != null ? sessions?.[cardioModal.dkey]?.sessione?.[cardioModal.ei] : null;
 const d = cardioDraft;
 // Con `id` nella richiesta si sta correggendo una voce già registrata, non
 // aggiungendone una nuova: succede sempre quando si segna prima il tempo che si
 // vuole fare e al rientro si aggiungono i chilometri.
 const modifica = !!cardioModal.id;
 // Un cardio programmato è un'attività come le altre, non un circuito
 const previsto = !!circuito?.previsto;
 const typeMeta = CARDIO_TYPES.find(t => t.id === d.tipo) || CARDIO_TYPES[0];
 const montagna = !!typeMeta.montagna, conSalita = !!typeMeta.salita && (!circuito || previsto);
 // In montagna si ragiona in ore: "4" e "30" sono sempre i 270 minuti di durataMin
 const min = Number(d.durataMin) || 0, ore = Math.floor(min / 60);
 const durata = m => setCardioDraft(p => ({ ...p, durataMin: m > 0 ? String(m) : "" }));
 const luoghi = conSalita ? [...new Set(Object.keys(cardioLog || {}).sort().reverse().flatMap(k => cardioLog[k].map(e => e.luogo)).filter(Boolean))].slice(0, 20) : [];
 const totalSec = (Number(d.durataMin) || 0) * 60 + (Number(d.durataSec) || 0);
 const kmN = Number(String(d.distanzaKm).replace(",", "."));
 const mostraAnalisi = d.tipo === "corsa" && kmN > 0 && totalSec > 0;
 const troppo = (Number(d.durataMin) || 0) > CARDIO_MAX.min ? "I minuti sono troppi: ricontrolla la durata." : typeMeta.hasDist && kmN > CARDIO_MAX.km ? "I chilometri sono troppi: ricontrolla la distanza." : conSalita && Number(d.dislivello) > CARDIO_MAX.dislivello ? "Il dislivello è troppo: ricontrolla i metri." : Number(d.bpm) && !bpmValido(d.bpm) ? AVVISO_BPM : null;
 const canSave = d.tipo && totalSec > 0 && !troppo;
 const save = () => {
   const fatto = circuito ? salvaCardioEsercizio(cardioModal.dkey, cardioModal.ei, { ...d, distanzaKm: typeMeta.hasDist ? d.distanzaKm : "" })
     : modifica
     ? updateCardio(cardioModal.dkey, cardioModal.id, d)
     : logCardio(d, cardioModal.dkey);
   if (fatto) close();
 };
 const field = { background: "#242428", border: "1px solid #3A3A40", borderRadius: 8, color: "#F2F3F5", fontSize: 15, padding: "9px 11px", fontFamily: "inherit", boxSizing: "border-box", width: "100%" };
 return (
   <div onClick={close}
     style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 1000 }}>
     <div onClick={e => e.stopPropagation()}
       style={{ background: "#141416", borderRadius: "16px 16px 0 0", padding: 18, width: "100%", maxWidth: 480, border: "1px solid #3A3A40", maxHeight: "88vh", overflowY: "auto" }}>
       <div style={{ color: "#F2F3F5", fontSize: 15, fontWeight: 700, marginBottom: circuito ? 4 : 14 }}>
         {previsto ? "Com'è andata?" : circuito ? `${testoEn(circuito.nome)} come cardio` : modifica ? "Modifica attività aerobica" : "Aggiungi attività aerobica"}
       </div>

       {circuito && !previsto && (
         <div style={{ fontSize: 13, color: "#A3A9B1", lineHeight: 1.5, marginBottom: 14 }}>
           Scegli con cosa l'hai fatto e quanti minuti. Finisce nel cardio dei Progressi.
         </div>
       )}
       <div style={{ fontSize: 13, color: "#A3A9B1", marginBottom: 6 }}>{circuito && !previsto ? "Con cosa" : "Tipo"}</div>
       <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 14 }}>
         {(circuito && !previsto ? MEZZI_CIRCUITO : CARDIO_TYPES).map(t => {
           const on = d.tipo === t.id;
           return (
             <div key={t.id} onClick={() => setCardioDraft(p => ({ ...p, tipo: t.id, ...(modifica || t.id === p.tipo || p.intensita !== bozzaDi(p.tipo).intensita ? {} : { intensita: bozzaDi(t.id).intensita }), ...(t.montagna ? { durataSec: "" } : {}) }))}
               style={{ display: "flex", alignItems: "center", gap: 5, padding: "8px 12px", borderRadius: 20, cursor: "pointer", fontSize: 13, fontWeight: 700, background: on ? "#CFEF32" : "#1C1C1F", color: on ? "#242428" : "#A3A9B1", border: on ? "none" : "1px solid #3A3A40" }}>
               {(() => { const Ic = cardioIconMap[t.icon]; return Ic ? <Ic size={16} color="currentColor" /> : null; })()} {t.label}
             </div>
           );
         })}
       </div>

       <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
         {montagna ? <>
           <label style={{ flex: 1, minWidth: 0 }}>
             <span style={{ display: "block", fontSize: 13, color: "#A3A9B1", marginBottom: 6 }}>Ore</span>
             <CampoNumero intero placeholder="es. 4" value={ore || ""} onChange={e => durata((Number(e.target.value) || 0) * 60 + min % 60)} style={field} />
           </label>
           <label style={{ flex: 1, minWidth: 0 }}>
             <span style={{ display: "block", fontSize: 13, color: "#A3A9B1", marginBottom: 6 }}>Minuti</span>
             <CampoNumero intero placeholder="es. 30" value={min % 60 || ""} onChange={e => durata(ore * 60 + (Number(e.target.value) || 0))} style={field} />
           </label>
         </> : <>
         <div style={{ flex: 1 }}>
           <div style={{ fontSize: 13, color: "#A3A9B1", marginBottom: 6 }}>Minuti</div>
           <CampoNumero intero min={0} max={600} placeholder="es. 45"
             value={d.durataMin} onChange={e => setCardioDraft(p => ({ ...p, durataMin: e.target.value }))} style={field} />
         </div>
         <div style={{ flex: 1 }}>
           <div style={{ fontSize: 13, color: "#A3A9B1", marginBottom: 6 }}>Secondi</div>
           <CampoNumero intero min={0} max={59} placeholder="es. 12"
             value={d.durataSec} onChange={e => setCardioDraft(p => ({ ...p, durataSec: e.target.value }))} style={field} />
         </div>
         </>}
         {typeMeta.hasDist && (
           <div style={{ flex: 1.1 }}>
             <div style={{ fontSize: 13, color: "#A3A9B1", marginBottom: 6 }}>Distanza (km)</div>
             <CampoNumero min={0} step={0.1} placeholder="es. 8"
               value={d.distanzaKm} onChange={e => setCardioDraft(p => ({ ...p, distanzaKm: e.target.value }))} style={field} />
           </div>
         )}
       </div>

       {conSalita && (
         <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
           <label style={{ flex: 2.1, minWidth: 0 }}>
             <span style={{ display: "block", fontSize: 13, color: "#A3A9B1", marginBottom: 6 }}>Dove — opzionale</span>
             <input type="text" list="luoghi-cardio" maxLength={60} placeholder="es. Monte Grappa" value={d.luogo ?? ""}
               onChange={e => setCardioDraft(p => ({ ...p, luogo: e.target.value }))} style={field} />
             <datalist id="luoghi-cardio">{luoghi.map(l => <option key={l} value={l} />)}</datalist>
           </label>
           <label style={{ flex: 1.1, minWidth: 0 }}>
             <span style={{ display: "block", fontSize: 13, color: "#A3A9B1", marginBottom: 6 }}>Dislivello (m)</span>
             <CampoNumero intero placeholder="es. 800" value={d.dislivello ?? ""} onChange={e => setCardioDraft(p => ({ ...p, dislivello: e.target.value }))} style={field} />
           </label>
         </div>
       )}

       {/* Analisi corsa: passo, velocità, livello, proiezioni */}
       {mostraAnalisi && <div style={{ marginBottom: 14 }}><RunningAnalysis km={kmN} totalSec={totalSec} /></div>}

       <div style={{ fontSize: 13, color: "#A3A9B1", marginBottom: 6 }}>Intensità</div>
       <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 14 }}>
         {CARDIO_INTENSITIES.map(it => {
           const on = d.intensita === it.id;
           return (
             <div key={it.id} onClick={() => setCardioDraft(p => ({ ...p, intensita: it.id }))}
               style={{ padding: "8px 12px", borderRadius: 20, cursor: "pointer", fontSize: 13, fontWeight: 700, background: on ? it.color : "#1C1C1F", color: on ? "#242428" : "#A3A9B1", border: on ? "none" : "1px solid #3A3A40" }}>
               {it.label}
             </div>
           );
         })}
       </div>

       <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
         <span style={{ flex: 1, fontSize: 13, color: "#A3A9B1" }}>Battiti medi — opzionali</span>
         <CampoNumero intero aria-label="Battiti medi" placeholder="es. 138"
           value={d.bpm ?? ""} onChange={e => setCardioDraft(p => ({ ...p, bpm: e.target.value }))} style={{ ...field, width: 120 }} />
       </div>

       <div style={{ fontSize: 13, color: "#A3A9B1", marginBottom: 6 }}>Nota — opzionale</div>
       <input type="text" placeholder="es. defaticamento, recupero attivo…"
         value={d.nota} onChange={e => setCardioDraft(p => ({ ...p, nota: e.target.value }))} style={{ ...field, marginBottom: 18 }} />

       {troppo && <p role="alert" style={{ margin: "0 0 12px", fontSize: 15, color: "#D9713C" }}>{troppo}</p>}
       <div style={{ display: "flex", gap: 10 }}>
         <button onClick={close}
           style={{ flex: 1, background: "#222226", color: "#A3A9B1", border: "none", borderRadius: 10, padding: "12px", fontWeight: 700, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>{cardioModal.appenaAggiunto ? "Non ora" : "Annulla"}</button>
         <button onClick={save} disabled={!canSave}
           style={{ flex: 2, background: canSave ? "#CFEF32" : "#222226", color: canSave ? "#242428" : "#6B7178", border: "none", borderRadius: 10, padding: "12px", fontWeight: 700, fontSize: 15, cursor: canSave ? "pointer" : "default", fontFamily: "inherit" }}>{modifica ? "Salva modifiche" : "Salva attività"}</button>
       </div>
     </div>
   </div>
 );
  };



  // ── Copia esercizi da un altro giorno ──
