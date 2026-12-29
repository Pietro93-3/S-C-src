// ─── I TUOI DATI ──────────────────────────────────────────────────────────────
// In un posto solo: prima si cambiavano sia in Nutrizione sia in Progressi.
import { useAppContext } from "../store/AppContext.jsx";
import { CampoNumero } from "./CampoNumero.jsx";
import { CardOpzione } from "./NutriPrimitive.jsx";
import { field, lbl, testo, titolo } from "./NutriBase.jsx";
import { LIVELLI_ATTIVITA } from "../lib/nutrizione.js";

export function DatiPersonali() {
  const { profile, setProfile, pesoAMano } = useAppContext();
  const prof = patch => setProfile(p => ({ ...p, ...patch }));
  const numero = (k, e, tondo) => { const n = Number(e.target.value) || 0; prof({ [k]: tondo ? Math.round(n) : n }); };
  return (
    <>
      <label><span style={lbl}>Nome</span><input type="text" maxLength={30} value={profile?.name || ""} placeholder="Il tuo nome" onChange={e => prof({ name: e.target.value })} style={field} /></label>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12, marginTop: 14 }}>
        <label><span style={lbl}>Sesso</span><select value={profile?.sex === "F" ? "F" : "M"} onChange={e => prof({ sex: e.target.value })} style={field}><option value="M">Uomo</option><option value="F">Donna</option></select></label>
        <label><span style={lbl}>Età</span><CampoNumero intero value={profile?.age || ""} placeholder="30" onChange={e => numero("age", e, true)} style={field} /></label>
        <label><span style={lbl}>Altezza (cm)</span><CampoNumero value={profile?.heightCm || ""} placeholder="175" onChange={e => numero("heightCm", e)} style={field} /></label>
        <label><span style={lbl}>Peso (kg)</span><CampoNumero value={profile?.weight || ""} placeholder="75" onChange={e => numero("weight", e)} onBlur={() => pesoAMano(profile?.weight)} style={field} /></label>
      </div>
      <p style={{ ...testo, marginTop: 12 }}>Servono per calcolare le calorie e il tuo livello di forza.</p>
      <h2 style={{ ...titolo, margin: "26px 0 12px" }}>Quanto ti muovi</h2>
      {LIVELLI_ATTIVITA.map(l => (
        <CardOpzione key={l.id} titolo={l.label} descrizione={l.desc} selezionata={(profile?.attivita || "moderato") === l.id} onClick={() => prof({ attivita: l.id })} />
      ))}
    </>
  );
}
