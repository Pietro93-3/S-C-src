// ─── CARDIOLIST ───────────────────────────────────────────────────────────
import { useMemo } from "react";
import { recordAttivita } from "../lib/recordCardio.js";
import { RigaRecord } from "./RigaRecord.jsx";
import { useAppContext } from "../store/AppContext.jsx";
import { CARDIO_TYPES, CARDIO_INTENSITIES } from "../data/cardio.js";
import { cardioIconMap } from "./icons.jsx";
import { IconTrash } from "../components/icons.jsx";

const oreMin = m => [m >= 60 && `${Math.floor(m / 60)} h`, m % 60 > 0 && `${m % 60} min`].filter(Boolean).join(" ");

  export function CardioList({ dkey }) {
  const {
    cardioLog,
    sessions,
    removeCardio,
    conAnnulla,
    setCardioDraft,
    setCardioModal,
  } = useAppContext();

 const list = cardioLog[dkey] || [];
 const record = useMemo(() => recordAttivita(cardioLog, sessions, dkey), [cardioLog, sessions, dkey]);
 if (!list.length) return null;

 // Toccare una voce la riapre nel modulo per correggerla: il caso tipico è
 // segnare prima i minuti che si vogliono fare e aggiungere i chilometri al
 // rientro, senza cancellare e reinserire tutto.
 const modifica = (c) => {
   setCardioDraft({
     tipo: c.tipo,
     durataMin: c.durataMin != null ? String(c.durataMin) : "",
     durataSec: c.durataSec ? String(c.durataSec) : "",
     intensita: c.intensita || "facile",
     distanzaKm: c.distanzaKm != null ? String(c.distanzaKm) : "",
     nota: c.nota || "",
     bpm: c.bpm ? String(c.bpm) : "",
     luogo: c.luogo || "",
     dislivello: c.dislivello ? String(c.dislivello) : "",
   });
   setCardioModal({ dkey, id: c.id });
 };
 return (
   <div style={{ marginBottom: 12 }}>
     {list.map(c => {
       const tm = CARDIO_TYPES.find(t => t.id === c.tipo) || { icon: "activity", label: c.tipo };
       const im = CARDIO_INTENSITIES.find(i => i.id === c.intensita) || { label: c.intensita, color: "#A3A9B1" };
       return (
         <div key={c.id} style={{ background: "#141416", borderRadius: 12, border: "1px solid #2A2A2E", marginBottom: 8, display: "flex", alignItems: "center" }}>
           <button onClick={() => modifica(c)} aria-label={`Modifica ${tm.label}`}
             style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 12, padding: "12px 0 12px 14px", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
             {(() => { const Ic = cardioIconMap[tm.icon]; return Ic ? <Ic size={20} color="#A3A9B1" /> : null; })()}
             <div style={{ flex: 1, minWidth: 0 }}>
               <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                 <span style={{ color: "#F2F3F5", fontSize: 15, fontWeight: 700 }}>{tm.label}</span>
                 <span style={{ background: im.color, color: "#242428", borderRadius: 4, padding: "1px 7px", fontSize: 13, fontWeight: 700 }}>{im.label}</span>
               </div>
               <div style={{ color: "#A3A9B1", fontSize: 13, marginTop: 2, overflowWrap: "anywhere" }}>
                 {c.luogo ? `${c.luogo} · ` : ""}{tm.montagna ? oreMin(c.durataMin) : `${c.durataMin}′`}{c.distanzaKm ? ` · ${String(c.distanzaKm).replace(".", ",")} km` : ""}{c.dislivello ? ` · ${c.dislivello.toLocaleString("it-IT")} m di salita` : ""}{c.bpm ? ` · ${c.bpm} battiti` : ""}{c.nota ? ` · ${c.nota}` : ""}
                 {/* Senza distanza il dato è a metà: si dice cosa manca, invece di
                     lasciar credere che la corsa sia registrata per intero. */}
                 {!c.distanzaKm && tm.hasDist && !tm.kmFacoltativi && <span style={{ color: "#8B9199" }}> · tocca per aggiungere i km</span>}
               </div>
               <RigaRecord testo={record[c.id]} />
             </div>
           </button>
           <button onClick={() => conAnnulla(`Tolto: ${tm.label}`, dkey, () => removeCardio(dkey, c.id))} aria-label="Rimuovi attività" className="tocco"
             style={{ background: "transparent", border: "none", color: "#8B9199", cursor: "pointer", padding: "6px 14px 6px 6px" }}>
             <IconTrash size={17} />
           </button>
         </div>
       );
     })}
   </div>
 );
  };



