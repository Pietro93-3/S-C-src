// Correggere un cibo salvato. I pasti già segnati tengono le loro calorie; il nome
// invece si può cambiare ovunque, così nella spesa resta una riga sola.
import { useState } from "react";
import { Foglio } from "./Foglio.jsx";
import { CampoNumero } from "./CampoNumero.jsx";
import { CampiMicro } from "./NutriMicro.jsx";
import { Interruttore } from "./Recupero.jsx";
import { field, lbl, primario, testo } from "./NutriBase.jsx";
import { ui } from "../lib/tokens.js";

export function ModificaCibo({ cibo, volte, onSalva, onElimina, onClose }) {
  const [f, setF] = useState(cibo);
  const [ovunque, setOvunque] = useState(true);
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  const nome = f.nome.trim(), cambiato = nome && nome !== cibo.nome, segnati = volte(cibo.nome);
  const valido = nome && Number(f.kcal) > 0;
  return (
    <Foglio titolo="Modifica cibo" sotto="Vale da adesso: i pasti già segnati tengono le loro calorie" onClose={onClose}>
      <div style={{ display: "flex", gap: 10, margin: "18px 0 14px" }}>
        <label style={{ flex: 2 }}><span style={lbl}>Nome</span><input value={f.nome} onChange={e => set("nome", e.target.value)} style={field} /></label>
        <label style={{ flex: 1 }}><span style={lbl}>Quantità</span><input value={f.qta || ""} onChange={e => set("qta", e.target.value)} placeholder="100 g" style={field} /></label>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10, marginBottom: 16 }}>
        {[["kcal", "Calorie"], ["prot", "Proteine (g)"], ["carb", "Carboidrati (g)"], ["gras", "Grassi (g)"]].map(([k, l]) => (
          <label key={k}><span style={lbl}>{l}</span><CampoNumero value={f[k] ?? ""} onChange={e => set(k, e.target.value)} style={field} /></label>
        ))}
      </div>
      <CampiMicro valori={f} onChange={set} />
      {cambiato && segnati > 0 && <Interruttore nome="Cambia il nome anche nei pasti segnati" sotto={segnati === 1 ? "Compare una volta" : `Compare ${segnati} volte`} on={ovunque} onClick={() => setOvunque(!ovunque)} />}
      <button disabled={!valido} onClick={() => { onSalva({ ...f, nome }, cambiato && segnati > 0 && ovunque); onClose(); }} style={{ ...primario, marginTop: 14, opacity: valido ? 1 : 0.4 }}>Salva</button>
      {!valido && <p style={{ ...testo, fontSize: 13, marginTop: 8 }}>Servono il nome e le calorie.</p>}
      <button onClick={onElimina} style={{ ...primario, marginTop: 8, background: "transparent", color: ui.red, fontSize: 15, fontWeight: 600 }}>Elimina dai tuoi cibi</button>
    </Foglio>
  );
}
