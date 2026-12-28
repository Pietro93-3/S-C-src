// ─── PIANO ────────────────────────────────────────────────────────────────────
// Dove voglio arrivare, quanto in fretta, con quante calorie. Il resto sono dati
// che si scrivono una volta: stanno dietro una riga, col valore già in vista.
import { useState } from "react";
import { CampoNumero } from "./CampoNumero.jsx";
import { PaginaInterna, RigaPagina, Segmento, MACRO, card, field, lbl, primario, testo, titolo, virgola } from "./NutriBase.jsx";
import { NutriGrassoCorporeo } from "./NutriGrassoCorporeo.jsx";
import { FaseNutrizionale } from "./NutriFasi.jsx";
import { CardOpzione } from "./NutriPrimitive.jsx";
import { Interruttore } from "./Recupero.jsx";
import { LIVELLI_ATTIVITA, OBIETTIVI_PESO, PASTI_DEFAULT, pastiSoliti, kcalDaMacro } from "../lib/nutrizione.js";
import { direzionePeso } from "../lib/verdettoPeso.js";
import { DIREZIONE_FASE, faseAttiva, getFase } from "../lib/fasiNutrizionali.js";
import { fasciaDi } from "../lib/ritmoGrasso.js";
import { oggiChiave } from "../lib/dateKeys.js";
import { ui } from "../lib/tokens.js";

const ANDATURE = [["conservativo", "Con calma"], ["standard", "Normale"], ["aggressivo", "Veloce"]];

function PesoDaRaggiungere({ target, pesoOra, onCambia }) {
  const [bozza, setBozza] = useState(null);
  const scrivi = v => { if (v >= 35 && v <= 250) onCambia(Math.round(v * 2) / 2); };
  const diff = target - pesoOra;
  const tasto = { width: 56, height: 56, border: "none", borderRadius: 16, background: ui.card2, color: ui.t1, fontSize: 26, cursor: "pointer", fontFamily: "inherit" };
  return (
    <div style={{ marginTop: 12, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <button onClick={() => scrivi(target - 0.5)} aria-label="Mezzo chilo in meno" style={tasto}>−</button>
      <div style={{ textAlign: "center" }}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "center" }}>
          <CampoNumero value={bozza ?? target} aria-label="Peso da raggiungere in chili"
            onFocus={e => e.target.select()} onChange={e => setBozza(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }}
            onBlur={() => { if (bozza != null) scrivi(Number(bozza)); setBozza(null); }}
            style={{ width: 110, background: "transparent", border: "none", textAlign: "right", color: ui.t1, fontSize: 34, lineHeight: 1, fontWeight: 700, letterSpacing: "-0.03em", fontFamily: "inherit", padding: 0 }} />
          <span style={{ fontSize: 20, fontWeight: 500, color: ui.t2, marginLeft: 6, width: 40, textAlign: "left" }}>kg</span>
        </div>
        <div style={{ marginTop: 6, fontSize: 15, color: ui.t2 }}>
          {Math.abs(diff) < 0.5 ? "come adesso" : `${virgola(Math.abs(diff))} kg in ${diff < 0 ? "meno" : "più"} di oggi`}
        </div>
      </div>
      <button onClick={() => scrivi(target + 0.5)} aria-label="Mezzo chilo in più" style={tasto}>+</button>
    </div>
  );
}

const arrivo = (kg, kgSett) => {
  const sett = kgSett ? Math.abs(kg / kgSett) : Infinity;
  if (!(sett < 260)) return null;
  const d = new Date(); d.setDate(d.getDate() + Math.round(sett * 7));
  return d.toLocaleDateString("it-IT", { month: "long", year: "numeric" });
};

export function NutriPiano({ stima, direzione, ritmo, kgSettPiano, pesoOra, g, setG, consigliate, onUsaConsigliate, tdee, auto, fase, mantenimento, consiglio, onApplica, oggiKey, ctx }) {
  const { profile, setProfile, pesoAMano, bwLog, foodLog } = ctx;
  const [pagina, setPagina] = useState(null);
  const prof = patch => setProfile(p => ({ ...p, ...patch }));
  const interna = (nome, contenuto) => <PaginaInterna indietro="Piano" nome={nome} onIndietro={() => setPagina(null)}>{contenuto}</PaginaInterna>;

  if (pagina === "calorie") {
    const somma = Math.round(kcalDaMacro(g));
    return interna("Calorie e macro", (
      <>
        <label><span style={lbl}>Calorie al giorno</span>
          <CampoNumero value={g.kcal || ""} onChange={e => setG({ kcal: Number(e.target.value) || 0 })} style={{ ...field, fontSize: 26, fontWeight: 700 }} /></label>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10, marginTop: 16 }}>
          {MACRO.map(([k, nome]) => (
            <label key={k}><span style={lbl}>{nome}</span>
              <CampoNumero value={g[k] || ""} onChange={e => setG({ [k]: Number(e.target.value) || 0 })} style={field} /></label>
          ))}
        </div>
        <p style={{ ...testo, marginTop: 12, color: Math.abs(somma - (g.kcal || 0)) > 30 ? "#E98B5B" : ui.t2 }}>
          {Math.abs(somma - (g.kcal || 0)) > 30 ? `I macro sommano ${somma} kcal, non ${g.kcal || 0}.` : "Macro e calorie tornano."}
        </p>
        {tdee > 0 && (
          <>
            <button onClick={() => setG({ kcal: tdee, ...auto })} style={{ ...primario, marginTop: 18, background: ui.card2, color: ui.t1 }}>Ricalcola dai tuoi dati</button>
            <p style={{ ...testo, marginTop: 8 }}>{tdee} kcal: {auto.prot} g di proteine, {auto.carb} di carboidrati, {auto.gras} di grassi.</p>
          </>
        )}
      </>
    ));
  }
  if (pagina === "dati") return interna("I tuoi dati", (
    <>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10 }}>
        <label><span style={lbl}>Altezza (cm)</span><CampoNumero value={profile?.heightCm || ""} placeholder="175" onChange={e => prof({ heightCm: Number(e.target.value) || 0 })} style={field} /></label>
        <label><span style={lbl}>Peso (kg)</span><CampoNumero value={profile?.weight || ""} placeholder="75" onChange={e => prof({ weight: Number(e.target.value) || 0 })} onBlur={() => pesoAMano(profile?.weight)} style={field} /></label>
        <label><span style={lbl}>Età</span><CampoNumero value={profile?.age || ""} placeholder="30" onChange={e => prof({ age: Math.round(Number(e.target.value)) || 0 })} style={field} /></label>
      </div>
      <h2 style={{ ...titolo, margin: "26px 0 12px" }}>Quanto ti muovi</h2>
      {LIVELLI_ATTIVITA.map(l => (
        <CardOpzione key={l.id} titolo={l.label} descrizione={l.desc} selezionata={(profile?.attivita || "moderato") === l.id} onClick={() => prof({ attivita: l.id })} />
      ))}
    </>
  ));
  if (pagina === "grasso") return interna("Massa grassa", <NutriGrassoCorporeo profile={profile} direzione={direzione} andatura={g.andatura || "standard"} onScegli={pct => prof({ bodyFat: pct })} />);
  if (pagina === "allenamento") return interna("Giorni di allenamento", (
    <>
      <label><span style={lbl}>Calorie in più</span>
        <CampoNumero value={g.bonusAllenamento || ""} placeholder="0" onChange={e => setG({ bonusAllenamento: Number(e.target.value) || 0 })} style={{ ...field, fontSize: 26, fontWeight: 700 }} /></label>
      <p style={{ ...testo, marginTop: 12 }}>Si aggiungono solo nei giorni con un allenamento in diario. Anche i macro salgono in proporzione.</p>
    </>
  ));
  const soliti = pastiSoliti(profile);
  if (pagina === "pasti") return interna("Pasti e digiuni", (
    <>
      <p style={{ ...testo, margin: "0 0 14px" }}>Le calorie che restano si dividono solo fra questi. Se salti sempre la colazione, spegnila: la puoi comunque segnare il giorno che la fai.</p>
      {["Colazione", "Pranzo", "Spuntino", "Cena"].map(p => {
        const on = soliti.includes(p), ultimo = on && soliti.length === 1;
        return <Interruttore key={p} nome={p} sotto={ultimo ? "Almeno uno resta acceso" : null} on={on}
          onClick={() => !ultimo && prof({ pastiSaltati: PASTI_DEFAULT.filter(x => (x === p ? on : !soliti.includes(x))) })} />;
      })}
      <Interruttore nome="Dividi un digiuno sugli altri giorni" sotto="Le sue calorie vanno nei sei giorni dopo, così dimagrisci al ritmo del piano" on={profile?.digiunoDaSolo !== true}
        onClick={() => prof({ digiunoDaSolo: profile?.digiunoDaSolo !== true })} />
    </>
  ));
  if (pagina === "fase") return interna("Fase", (
    <FaseNutrizionale profile={profile} foodLog={foodLog} bwLog={bwLog} oggiKey={oggiKey} nutriGoals={{ ...g, fase: fase?.id || null }}
      stima={stima} mantenimento={mantenimento} consiglio={fase ? consiglio : null} onConsiglio={onApplica}
      onApplica={v => {
        // Cambiando fase si registra il giorno di partenza: da lì si misura il peso
        const faseDal = v.fase !== (fase?.id || null) ? oggiKey : (g.faseDal || oggiKey);
        if (v.soloSelezione) return setG({ fase: v.fase, faseDal });
        // Un peso da raggiungere dalla parte opposta la spegnerebbe subito
        const scritta = Number(profile?.pesoObiettivo) > 0 ? direzionePeso(profile, pesoOra) : null;
        if (!faseAttiva({ faseId: v.fase, direzioneScritta: scritta })) prof({ pesoObiettivo: 0, obiettivoPeso: DIREZIONE_FASE[getFase(v.fase).tipo] });
        setG({ fase: v.fase, livello: v.livello, faseDal, kcal: v.kcal, carb: v.carb, prot: v.prot, gras: v.gras });
      }}
      onCambiaPartenza={faseDal => setG({ faseDal })} />
  ));

  const target = Number(profile?.pesoObiettivo) || Math.round(pesoOra * 2) / 2;
  const quando = (target - pesoOra) * kgSettPiano > 0 ? arrivo(target - pesoOra, kgSettPiano) : null;
  const fascia = fasciaDi(profile?.bodyFat, profile?.sex === "F" ? "F" : "M");
  const dati = [profile?.heightCm && `${profile.heightCm} cm`, profile?.age && `${profile.age} anni`].filter(Boolean).join(", ");

  return (
    <>
      <h2 style={{ ...titolo, marginTop: 10 }}>Peso da raggiungere</h2>
      {pesoOra > 0 ? (
        <PesoDaRaggiungere target={target} pesoOra={pesoOra}
          onCambia={v => { if (fase) setG({ fase: null }); prof({ pesoObiettivo: v, pesoObiettivoDa: profile?.pesoObiettivoDa || oggiChiave(), obiettivoPeso: direzionePeso({ pesoObiettivo: v }, pesoOra) }); }} />
      ) : <p style={{ ...testo, marginTop: 8 }}>Scrivi prima il tuo peso in "I tuoi dati", qui sotto.</p>}

      {!(Number(profile?.pesoObiettivo) > 0) && direzione !== "mantenere" && (
        <p style={{ ...testo, marginTop: 10, textAlign: "center" }}>Finora: {OBIETTIVI_PESO.find(o => o.id === direzione)?.label.toLowerCase()}. Scegli un peso per sapere quando ci arrivi.</p>
      )}
      {direzione === "perdere" && (
        <>
          <h2 style={{ ...titolo, margin: "26px 0 12px" }}>Quanto in fretta</h2>
          <Segmento valore={fase ? null : g.andatura || "standard"} onChange={a => setG({ andatura: a, fase: null })} opzioni={ANDATURE} etichetta="Quanto in fretta" />
        </>
      )}
      {direzione !== "mantenere" && kgSettPiano !== 0 && (
        <p style={{ ...testo, marginTop: 10 }}>
          Circa {virgola(Math.abs(kgSettPiano), 2)} kg a settimana{Number(profile?.pesoObiettivo) > 0 && quando ? `: ci arrivi a ${quando}` : ""}.
        </p>
      )}
      {ritmo.avviso && direzione !== "mantenere" && <p style={{ ...testo, marginTop: 6, color: "#E98B5B" }}>{ritmo.avviso}</p>}

      <div style={{ ...card, borderRadius: 20, marginTop: 24, padding: "16px 20px" }}>
        {g.kcal > 0 ? (
          <>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: 34, lineHeight: 1, fontWeight: 700, letterSpacing: "-0.02em", color: ui.t1 }}>{g.kcal} <span style={{ fontSize: 15, fontWeight: 500, letterSpacing: 0, color: ui.t2 }}>kcal al giorno</span></span>
              <button onClick={() => setPagina("calorie")} style={{ minWidth: 44, height: 44, border: "none", background: "transparent", color: ui.accent, fontSize: 15, fontWeight: 600, padding: 0, textAlign: "right", cursor: "pointer", fontFamily: "inherit" }}>Cambia</button>
            </div>
            <div style={{ marginTop: 12, display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10, fontSize: 15, color: ui.t2 }}>
              {MACRO.map(([k, nome]) => <div key={k}><span style={{ display: "block", fontSize: 17, fontWeight: 600, color: ui.t1 }}>{Math.round(g[k] || 0)} g</span>{nome}</div>)}
            </div>
          </>
        ) : <p style={testo}>Completa "I tuoi dati": calcolo io le calorie.</p>}
        {consigliate > 0 && (
          <div style={{ display: "flex", alignItems: "center", marginTop: 12, borderTop: `1px solid ${ui.hairline}`, paddingTop: 6, fontSize: 15, color: ui.t1 }}>
            <span style={{ flex: 1 }}>Per questo obiettivo: <b>{consigliate} kcal</b></span>
            <button onClick={onUsaConsigliate} style={{ minWidth: 44, height: 44, border: "none", background: "transparent", color: ui.accent, fontSize: 15, fontWeight: 600, padding: 0, textAlign: "right", cursor: "pointer", fontFamily: "inherit" }}>Usa</button>
          </div>
        )}
      </div>

      <div style={{ marginTop: 14 }}>
        <RigaPagina label="I tuoi dati" valore={dati || "da completare"} onClick={() => setPagina("dati")} />
        <RigaPagina label="Massa grassa" valore={fascia?.label || "da scegliere"} onClick={() => setPagina("grasso")} />
        <RigaPagina label="Giorni di allenamento" valore={`+${g.bonusAllenamento || 0} kcal`} onClick={() => setPagina("allenamento")} />
        <RigaPagina label="Pasti e digiuni" valore={soliti.length === PASTI_DEFAULT.length ? "tutti" : `${soliti.length} al giorno`} onClick={() => setPagina("pasti")} />
        <RigaPagina label="Fase" valore={fase?.nome || "nessuna"} onClick={() => setPagina("fase")} ultima />
      </div>
    </>
  );
}
