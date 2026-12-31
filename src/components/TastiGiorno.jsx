// "Aggiungi" e "Copia un giorno": gli stessi due tasti in fondo a ogni giorno, di riposo o no.
import { useAppContext } from "../store/AppContext.jsx";
import { ui } from "../lib/tokens.js";
import { IconCopy, IconPlus } from "./icons.jsx";

const tasto = { display: "inline-flex", alignItems: "center", gap: 6, height: 36, padding: "0 15px", borderRadius: 999, border: "none", background: "#1F2024", color: "#F2F3F5", fontSize: 13, fontWeight: 600, whiteSpace: "nowrap", cursor: "pointer", fontFamily: "inherit" };

export function TastiGiorno({ dkey, style }) {
  const { setExPicker, setCopyFrom } = useAppContext();
  return (
    <div style={{ display: "flex", justifyContent: "center", gap: 8, ...style }}>
      <button className="tocco" onClick={() => setExPicker({ mode: "add", dkey })} style={tasto}>
        <span style={{ display: "inline-flex", color: ui.accent }}><IconPlus size={15} /></span>Aggiungi
      </button>
      <button className="tocco" onClick={() => setCopyFrom({ toKey: dkey })} style={tasto}>
        <span style={{ display: "inline-flex", color: ui.t2 }}><IconCopy size={14} /></span>Copia un giorno
      </button>
    </div>
  );
}
