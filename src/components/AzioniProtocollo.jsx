import { useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { FoglioInvia } from "./Condivisione.jsx";
import { pastiglia, uid, Conferma } from "./ProtocolloPezzi.jsx";
import { pacchettoProtocollo } from "../lib/condividi.js";
import { ui } from "../lib/tokens.js";
import { nomeCopia } from "../lib/metodi.js";

// Farne una copia da cambiare, mandarlo a qualcuno, eliminarlo
export function AzioniProtocollo({ p, vai, pronto }) {
  const { mieiProtocolli, salvaProtocollo, eliminaProtocollo, protocolState, aggiornaProtocollo, modificheInSospeso } = useAppContext();
  const [rifatti, setRifatti] = useState(false);
  const inCorso = protocolState?.protocolloId === p.id && !protocolState.sospeso;
  const [invia, setInvia] = useState(false);
  const duplica = () => {
    const copia = { ...JSON.parse(JSON.stringify(p)), id: uid(), nome: nomeCopia(p.nome, mieiProtocolli.map(x => x.nome)) };
    salvaProtocollo(copia);
    vai({ id: "modifica", pid: copia.id });
    try { window.scrollTo(0, 0); } catch { /* jsdom */ }
  };
  return (
    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8, marginTop: 14 }}>
      {pronto && <button className="tocco" aria-label="Fanne una copia" onClick={duplica} style={pastiglia}>Duplica</button>}
      {pronto && <button className="tocco" onClick={() => setInvia(true)} style={pastiglia}>Condividi</button>}
      {/* Senza modifiche: coi massimali saliti, riscrive i kg delle sedute che restano */}
      {inCorso && !modificheInSospeso && <button className="tocco" onClick={() => { aggiornaProtocollo(p); setRifatti(true); }} style={pastiglia}>{rifatti ? "✓ Kg ricalcolati" : "Ricalcola i kg"}</button>}
      <Conferma conferma={protocolState?.protocolloId === p.id ? "Elimino anche le sedute future?" : "Elimino il protocollo?"} stile={{ ...pastiglia, color: ui.red }}
        onConferma={() => { vai({ id: "elenco" }); eliminaProtocollo(p.id); }}>Elimina</Conferma>
      {invia && <FoglioInvia titolo={p.nome || "Protocollo"} prepara={o => pacchettoProtocollo(p, o)} onClose={() => setInvia(false)}
        haPesi={!!p.piano?.flat(2).some(v => v.metodo === "kg" && v.righe.some(r => Number(r.kg) > 0))} />}
    </div>
  );
}
