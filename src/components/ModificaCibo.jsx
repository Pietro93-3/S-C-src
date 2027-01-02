// Correggere un cibo salvato. I pasti già segnati tengono le loro calorie; il nome
// invece si può cambiare ovunque, così nella spesa resta una riga sola.
import { useState } from "react";
import { Foglio } from "./Foglio.jsx";
import { CampiCibo } from "./CampiCibo.jsx";
import { CampiMicro } from "./NutriMicro.jsx";
import { Interruttore } from "./Recupero.jsx";
import { primario } from "./NutriBase.jsx";
import { ui } from "../lib/tokens.js";

export function ModificaCibo({ cibo, volte, onSalva, onElimina, onClose }) {
  const [f, setF] = useState(cibo);
  const [ovunque, setOvunque] = useState(true);
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  const nome = f.nome.trim(), cambiato = nome && nome !== cibo.nome, segnati = volte(cibo.nome);
  const valido = nome && Number(f.kcal) > 0;
  return (
    <Foglio titolo="Modifica cibo" onClose={onClose}>
      <div style={{ height: 14 }} />
      <CampiCibo valori={f} onChange={set} />
      <CampiMicro valori={f} onChange={set} />
      {cambiato && segnati > 0 && <Interruttore nome="Cambia il nome anche nei pasti segnati" sotto={segnati === 1 ? "Compare una volta" : `Compare ${segnati} volte`} on={ovunque} onClick={() => setOvunque(!ovunque)} />}
      <button disabled={!valido} onClick={() => { onSalva({ ...f, nome }, cambiato && segnati > 0 && ovunque); onClose(); }} style={{ ...primario, minHeight: 48, marginTop: 8, fontSize: 15, opacity: valido ? 1 : 0.4 }}>Salva</button>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6 }}>
        <span style={{ flex: 1, fontSize: 13, color: valido ? ui.t2 : ui.orange, lineHeight: 1.4 }}>{valido ? "I pasti già segnati non cambiano." : "Servono il nome e le calorie."}</span>
        <button onClick={onElimina} aria-label="Elimina dai tuoi cibi" style={{ minHeight: 44, padding: "0 4px", border: "none", background: "transparent", color: ui.red, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Elimina</button>
      </div>
    </Foglio>
  );
}
