// ─── STORAGEWARNINGBANNER ───────────────────────────────────────────────────────────
import { useEffect, useState } from "react";
import { isStorageDegraded } from "../lib/storage.js";


  export function StorageWarningBanner() {
 // I salvataggi avvengono dopo il disegno: senza l'evento l'avviso usciva al tocco dopo
 const [, ridisegna] = useState(0);
 useEffect(() => {
   const f = () => ridisegna(n => n + 1);
   window.addEventListener("sc-spazio", f);
   return () => window.removeEventListener("sc-spazio", f);
 }, []);

 if (!isStorageDegraded()) return null;
 return (
   <div style={{ background: "rgba(231,76,60,0.15)", border: "1px solid #F85149", borderRadius: 10, padding: "12px 14px", margin: "0 0 14px" }}>
     <div style={{ color: "#F85149", fontWeight: 700, fontSize: 13, marginBottom: 4 }}>⚠️ Spazio di salvataggio esaurito</div>
     <div style={{ color: "#F2F3F5", fontSize: 13, lineHeight: 1.5 }}>
       I nuovi dati potrebbero non essere salvati alla chiusura dell'app. Vai su Backup ed esporta subito un file, poi libera spazio (es. elimina backup interni vecchi).
     </div>
   </div>
 );
  };

  // Card-serie con inserimento INLINE: kg e reps editabili direttamente (niente popup per il flusso
  // comune). Stato locale durante la digitazione + commit su blur, così il cursore non salta mentre
  // scrivi (problema classico di input controllati in liste che ricalcolano). Il pallino sforzo cicla
  // gli stati con un tap; il popup completo (RIR/note/elimina) resta accessibile col tap sul nome serie.
