// Nome, quantità, calorie e macro di un cibo: gli stessi campi per crearlo e correggerlo
import { CampoNumero } from "./CampoNumero.jsx";
import { C_CARB, C_PROT, C_GRAS } from "./NutriBase.jsx";
import { ui } from "../lib/tokens.js";

const casella = { minWidth: 0, background: ui.inset, borderRadius: 14, boxSizing: "border-box", cursor: "text" };
const nudo = { width: "100%", minWidth: 0, boxSizing: "border-box", padding: 0, border: "none", background: "transparent", fontFamily: "inherit" };
const nomino = { display: "block", fontSize: 13, color: ui.t2 };
const NUMERI = [["kcal", "Calorie", "Calorie", ui.t1], ["prot", "Prot.", "Proteine (g)", C_PROT], ["carb", "Carb.", "Carboidrati (g)", C_CARB], ["gras", "Grassi", "Grassi (g)", C_GRAS]];

export function CampiCibo({ valori, onChange, esempio = false }) {
  return (
    <>
      <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
        {[["nome", 2, "Nome", "es. petto di pollo"], ["qta", 1, "Quantità", "150 g"]].map(([k, flex, l, es]) => (
          <label key={k} className="casella" style={{ ...casella, flex, padding: "8px 12px 9px" }}>
            <span style={nomino}>{l}</span>
            <input value={valori[k] || ""} onChange={e => onChange(k, e.target.value)} placeholder={esempio || k === "qta" ? es : ""} style={{ ...nudo, color: ui.t1, fontSize: 15, fontWeight: 600, height: 24 }} />
          </label>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 8, marginBottom: 12 }}>
        {NUMERI.map(([k, corto, l, colore]) => (
          <label key={k} className="casella" style={{ ...casella, padding: "8px 2px 9px", textAlign: "center" }}>
            <CampoNumero aria-label={l} value={valori[k] ?? ""} onChange={e => onChange(k, e.target.value)} placeholder="0" style={{ ...nudo, color: colore, fontSize: 20, fontWeight: 700, textAlign: "center", height: 26 }} />
            <span aria-hidden="true" style={nomino}>{corto}</span>
          </label>
        ))}
      </div>
    </>
  );
}
