import { useState } from "react";
import { FoglioInvia } from "./Condivisione.jsx";
import { secondario } from "./ProtocolloPezzi.jsx";
import { pacchettoProtocollo } from "../lib/condividi.js";

export function CondividiProtocollo({ p }) {
  const [invia, setInvia] = useState(false);
  return (
    <>
      <button onClick={() => setInvia(true)} style={{ ...secondario, width: "100%", minHeight: 50, marginTop: 8 }}>Condividi</button>
      {invia && <FoglioInvia titolo={p.nome || "Protocollo"} prepara={o => pacchettoProtocollo(p, o)} onClose={() => setInvia(false)}
        haPesi={!!p.piano?.flat(2).some(v => v.metodo === "kg" && v.righe.some(r => Number(r.kg) > 0))} />}
    </>
  );
}
