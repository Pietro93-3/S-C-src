// ─── BATTITI MEDI ─────────────────────────────────────────────────────────────
// La casella a fine cronometro e la pagina dei Progressi. Sempre facoltativi.
import { useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { CampoNumero } from "./CampoNumero.jsx";
import { GraficoLinea } from "./NutriGrafici.jsx";
import { testo, titolo } from "./NutriBase.jsx";
import { confrontoBattiti } from "../lib/battiti.js";
import { bpmValido, AVVISO_BPM } from "../lib/misureCorpo.js";
import { ui, tabularNums } from "../lib/tokens.js";

export function RigaBattiti({ valore, onChange, nome = "Battiti medi" }) {
  // Mentre si scrive "138" si passa da "1" e "13": l'avviso aspetta che si sia finito
  const [finito, setFinito] = useState(false);
  const sbagliato = Number(valore) > 0 && !bpmValido(valore) && (finito || String(valore).length > 2);
  return (
    <label style={{ display: "flex", flexWrap: "wrap", alignItems: "center", minHeight: 60, borderTop: `1px solid ${ui.hairline}`, fontSize: 15, color: ui.t1, textAlign: "left" }}>
      <span style={{ flex: 1 }}>{nome}</span>
      <CampoNumero intero placeholder="facoltativi" value={valore ?? ""} onChange={e => { setFinito(false); onChange(e.target.value); }} onBlur={() => setFinito(true)}
        style={{ width: 120, height: 44, boxSizing: "border-box", background: "#242428", border: "1px solid #3A3A40", borderRadius: 10, color: ui.t1, fontSize: 15, padding: "0 12px", fontFamily: "inherit", textAlign: "right" }} />
      {sbagliato && <span role="alert" style={{ width: "100%", paddingBottom: 10, fontSize: 13, color: ui.orange }}>{AVVISO_BPM}</span>}
    </label>
  );
}

// A lavoro appena registrato: si salva scrivendo, senza un altro tasto
export function BattitiAFine({ dkey, ei, nome }) {
  const { sessions, segnaBattiti } = useAppContext();
  const [v, setV] = useState(() => sessions?.[dkey]?.sessione?.[ei]?.runData?.bpm ?? "");
  if (!sessions?.[dkey]?.sessione?.[ei]?.runData) return null;
  return <div style={{ marginBottom: 16 }}><RigaBattiti nome={nome} valore={v} onChange={x => { setV(x); segnaBattiti(dkey, ei, bpmValido(x) ? x : null); }} /></div>;
}

const giorno = k => new Date(`${k}T00:00:00`).toLocaleDateString("it-IT", { day: "numeric", month: "short" });
const FRASI = {
  meno: c => `Da ${c.prima} a ${c.ora}: il cuore batte meno. Se lo sforzo è lo stesso, sei più resistente.`,
  piu: c => `Da ${c.prima} a ${c.ora}: il cuore batte di più. Può essere stanchezza, caldo o che hai spinto più forte.`,
  uguale: c => `Più o meno uguali: da ${c.prima} a ${c.ora}.`,
};

export function PaginaBattiti({ gruppi }) {
  const [i, setI] = useState(0);
  const g = gruppi[i] || gruppi[0], c = confrontoBattiti(g.prove);
  return (
    <>
      {gruppi.length > 1 && (
        <div role="group" aria-label="Allenamento" style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 18 }}>
          {gruppi.slice(0, 6).map((x, n) => <button key={x.chiave} onClick={() => setI(n)} aria-pressed={x === g} style={{ minHeight: 44, padding: "0 14px", border: "none", borderRadius: 12, background: x === g ? "#1F2126" : "transparent", color: x === g ? ui.t1 : ui.t2, fontSize: 15, fontWeight: x === g ? 600 : 500, textAlign: "left", cursor: "pointer", fontFamily: "inherit" }}>{x.nome}</button>)}
        </div>
      )}
      {gruppi.length === 1 && <h2 style={{ ...titolo, marginBottom: 6 }}>{g.nome}</h2>}
      <p style={{ ...testo, fontSize: 15, marginBottom: 16 }}>{c ? FRASI[c.esito](c) : "La prossima volta che lo rifai, più o meno lungo uguale, qui vedi il confronto."}</p>
      <GraficoLinea punti={g.prove.map(p => ({ key: p.data, v: p.bpm, grezzo: p.bpm }))} respiro={5} formato={v => Math.round(v)} etichetta={`${g.nome}: battiti da ${g.prove[0].bpm} a ${g.prove.at(-1).bpm}`} />
      <div style={{ marginTop: 10 }}>
        {g.prove.slice(-6).reverse().map((p, n) => (
          <div key={n} style={{ minHeight: 50, display: "flex", alignItems: "center", gap: 10, borderTop: `1px solid ${ui.hairline}`, fontSize: 15, ...tabularNums }}>
            <span style={{ flex: 1, color: ui.t1 }}>{giorno(p.data)}</span>
            <span style={{ color: ui.t2 }}>{Math.round(p.sec / 60)} min{p.km > 0 ? `, ${String(p.km).replace(".", ",")} km` : ""}</span>
            <span style={{ minWidth: 44, textAlign: "right", fontWeight: 600, color: ui.t1 }}>{p.bpm}</span>
          </div>
        ))}
      </div>
      <p style={{ ...testo, marginTop: 14 }}>Il confronto vale se resistenza e ritmo sono gli stessi: l'app non li conosce. Contano solo le prove di durata simile all'ultima.</p>
    </>
  );
}
