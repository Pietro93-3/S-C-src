import { useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { FoglioInvia } from "./Condivisione.jsx";
import { secondario, uid } from "./ProtocolloPezzi.jsx";
import { pacchettoProtocollo } from "../lib/condividi.js";
import { nomeCopia } from "../lib/metodi.js";

// Farne una copia da cambiare, o mandarlo a qualcuno
export function AzioniProtocollo({ p, vai }) {
  const { mieiProtocolli, salvaProtocollo } = useAppContext();
  const [invia, setInvia] = useState(false);
  const duplica = () => {
    const copia = { ...JSON.parse(JSON.stringify(p)), id: uid(), nome: nomeCopia(p.nome, mieiProtocolli.map(x => x.nome)) };
    salvaProtocollo(copia);
    vai({ id: "modifica", pid: copia.id });
    try { window.scrollTo(0, 0); } catch { /* jsdom */ }
  };
  return (
    <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
      <button onClick={duplica} style={{ ...secondario, flex: 1, minHeight: 50 }}>Fanne una copia</button>
      <button onClick={() => setInvia(true)} style={{ ...secondario, flex: 1, minHeight: 50 }}>Condividi</button>
      {invia && <FoglioInvia titolo={p.nome || "Protocollo"} prepara={o => pacchettoProtocollo(p, o)} onClose={() => setInvia(false)}
        haPesi={!!p.piano?.flat(2).some(v => v.metodo === "kg" && v.righe.some(r => Number(r.kg) > 0))} />}
    </div>
  );
}
