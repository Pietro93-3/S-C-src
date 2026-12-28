// ─── TRAGUARDI IN PROGRESSI ───────────────────────────────────────────────────
// Una scheda per traguardo: a che punto sei e se, col passo di adesso, ci arrivi.
import { useMemo, useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { puntoTraguardo, valoreForza, stimaCorsa } from "../lib/traguardi.js";
import { collectRuns, fmtClock } from "../lib/runningStats.js";
import { nomeEn } from "../lib/nomiEsercizi.js";
import { giorniPrima } from "../lib/dateKeys.js";
import { CalendarioScelta } from "./CalendarioScelta.jsx";
import { CampoNumero } from "./CampoNumero.jsx";
import { Foglio } from "./Foglio.jsx";
import { card, field, lbl, primario, testo, titolo, virgola } from "./NutriBase.jsx";
import { ui, tabularNums, TAP_MIN } from "../lib/tokens.js";

const ARANCIO = "#F0883E";
const DISTANZE = [[5, "5 km"], [10, "10 km"], [21.0975, "Mezza"], [42.195, "Maratona"]];
const nomeKm = km => DISTANZE.find(([k]) => k === km)?.[1] || `${virgola(km, 2)} km`;
const data = k => new Date(k + "T12:00:00").toLocaleDateString("it-IT", { day: "numeric", month: "short", ...(k.slice(0, 4) !== String(new Date().getFullYear()) ? { year: "numeric" } : {}) });
const UNITA = { kg: "kg", rip: "ripetizioni", sec: "secondi" };
const valore = (t, v) => (t.tipo === "corsa" ? fmtClock(v) : `${t.zavorra ? "+" : ""}${virgola(v)} ${UNITA[t.unita] || "kg"}`);

function frase(t, p) {
  if (p.stato === "fatto") return ["Raggiunto!", ui.green];
  if (p.stato === "scaduto") return ["Scaduto. Toccalo per spostare la data.", ARANCIO];
  const cosa = t.tipo === "corsa" ? "una corsa" : "qualche seduta";
  if (!p.ora) return [`Fai ${cosa} e ti dico se ci arrivi.`, ui.t2];
  if (p.stato === "pochi") return [`Servono almeno tre settimane di dati per dirti se ci arrivi.`, ui.t2];
  if (p.stato === "fermo") return ["In questo periodo non stai migliorando.", ARANCIO];
  if (p.stato === "bene") return [`Con questo passo ci arrivi in tempo${p.quando ? `, verso il ${data(p.quando)}` : ""}.`, ui.accent];
  return [`Con questo passo quel giorno sarai a ${valore(t, t.tipo === "corsa" ? p.alla : Math.round(p.alla * 2) / 2)}${p.quando ? `; ci arrivi verso il ${data(p.quando)}` : ""}.`, ARANCIO];
}

function Scheda({ t, p, onClick }) {
  const [testoStato, colore] = frase(t, p);
  return (
    <button onClick={onClick} aria-label={`Modifica traguardo ${t.tipo === "corsa" ? nomeKm(t.km) : nomeEn(t.nome)}`} style={{ ...card, display: "block", width: "100%", padding: 16, marginBottom: 10, border: "none", textAlign: "left", cursor: "pointer", fontFamily: "inherit" }}>
      <span style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
        <span style={{ flex: 1, minWidth: 0, fontSize: 17, fontWeight: 600, color: ui.t1 }}>{t.tipo === "corsa" ? nomeKm(t.km) : nomeEn(t.nome)}</span>
        <span style={{ fontSize: 17, fontWeight: 700, color: ui.t1, ...tabularNums }}>{valore(t, t.tipo === "corsa" ? t.sec : t.valore)}</span>
      </span>
      <span style={{ display: "block", height: 8, borderRadius: 4, background: "#0C0D0F", margin: "12px 0 8px", overflow: "hidden" }}>
        <span style={{ display: "block", height: 8, borderRadius: 4, width: `${p.quota * 100}%`, background: p.stato === "fatto" ? ui.green : ui.accent }} />
      </span>
      <span style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 13, color: ui.t2, ...tabularNums }}>
        <span>{p.ora ? `Adesso ${t.tipo === "corsa" || t.unita === "kg" ? "stimo " : ""}${valore(t, p.ora)}` : "Ancora niente"}</span><span>entro il {data(t.entro)}</span>
      </span>
      <span style={{ display: "block", fontSize: 15, lineHeight: 1.45, color: colore, marginTop: 8 }}>{testoStato}</span>
    </button>
  );
}

function Modulo({ tipo, iniziale, voci, runs, oggi, onSalva, onElimina, onChiudi }) {
  const [chiave, setChiave] = useState(iniziale?.chiave || voci[0]?.chiave);
  const a = voci.find(x => x.chiave === chiave);
  const zav = iniziale ? iniziale.zavorra : a?.zavorra, unita = iniziale?.unita || a?.metrica || "kg";
  const [v, setV] = useState(iniziale?.valore ?? "");
  const [km, setKm] = useState(iniziale?.km ?? 5);
  const [min, setMin] = useState(iniziale?.sec ? Math.floor(iniziale.sec / 60) : "");
  const [sec, setSec] = useState(iniziale?.sec ? iniziale.sec % 60 : "");
  const [entro, setEntro] = useState(iniziale?.entro || giorniPrima(oggi, -90));
  const [cal, setCal] = useState(false);
  const corsa = tipo === "corsa", tot = Math.round((Number(min) || 0) * 60 + (Number(sec) || 0));
  const ora = corsa ? stimaCorsa(runs, Number(km) || 0, oggi) : a ? valoreForza(a) : 0;
  const oltre = corsa ? tot > 0 && Number(km) > 0 : Number(v) > 0;
  const gia = !iniziale && ora > 0 && oltre && (corsa ? tot >= ora : Number(v) <= ora);
  const ok = oltre && entro > oggi && !(gia && !corsa);
  const salva = () => {
    const comuni = { id: iniziale?.id || `tr-${Date.now().toString(36)}`, tipo, entro, dal: iniziale?.dal || oggi };
    const stessa = iniziale && (corsa ? iniziale.km === Number(km) : true);
    const partenza = stessa && iniziale.partenza ? iniziale.partenza : ora || null;
    onSalva(corsa ? { ...comuni, km: Number(km), sec: tot, partenza } : { ...comuni, chiave, nome: iniziale?.nome || a.nome, unita, ...(zav ? { zavorra: true } : {}), valore: Number(v), partenza });
  };
  const chip = on => ({ minHeight: TAP_MIN, padding: "0 15px", borderRadius: 999, border: "none", background: on ? ui.accent : "#26282D", color: on ? "#1A1A00" : ui.t1, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" });
  return (
    <>
      <Foglio titolo={iniziale ? "Modifica traguardo" : "Nuovo traguardo"} onClose={onChiudi}>
        <div style={{ height: 16 }} />
        {corsa ? (
          <>
            <div role="radiogroup" aria-label="Distanza" style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
              {DISTANZE.map(([k, n]) => <button key={k} role="radio" aria-checked={km === k} onClick={() => setKm(k)} style={chip(km === k)}>{n}</button>)}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10 }}>
              <label><span style={lbl}>Km</span><CampoNumero value={km} onChange={e => setKm(e.target.value === "" ? "" : Number(e.target.value))} style={field} /></label>
              <label><span style={lbl}>Minuti</span><CampoNumero value={min} placeholder="50" onChange={e => setMin(e.target.value)} style={field} /></label>
              <label><span style={lbl}>Secondi</span><CampoNumero value={sec} placeholder="0" onChange={e => setSec(e.target.value)} style={field} /></label>
            </div>
          </>
        ) : (
          <>
            {!iniziale && <label style={{ display: "block", marginBottom: 14 }}><span style={lbl}>Esercizio</span>
              <select value={chiave} onChange={e => setChiave(e.target.value)} style={{ ...field, minHeight: 48 }}>{voci.map(x => <option key={x.chiave} value={x.chiave}>{nomeEn(x.nome)}</option>)}</select></label>}
            <label><span style={lbl}>{unita === "kg" ? (zav ? "Zavorra, in kg" : "Massimale, in kg") : `Quante ${UNITA[unita]}`}</span>
              <CampoNumero value={v} placeholder={ora > 0 ? `adesso ${virgola(ora)}` : ""} onChange={e => setV(e.target.value)} style={{ ...field, fontSize: 20, fontWeight: 700 }} /></label>
            {unita === "kg" && <p style={{ ...testo, fontSize: 13, marginTop: 6 }}>È il massimale per una ripetizione, lo stesso numero che vedi in Forza.</p>}
          </>
        )}
        {gia && <p style={{ ...testo, marginTop: 10, color: ARANCIO }}>{corsa ? "Secondo le tue corse questo tempo ce l'hai già: puoi puntare più in alto." : "Ci sei già: scegli un numero più alto."}</p>}
        <button onClick={() => setCal(true)} style={{ display: "flex", alignItems: "center", width: "100%", minHeight: 52, marginTop: 10, padding: 0, background: "transparent", border: "none", fontSize: 15, color: ui.t1, cursor: "pointer", fontFamily: "inherit" }}>
          <span style={{ flex: 1, textAlign: "left" }}>Entro quando</span><span style={{ color: entro > oggi ? ui.accent : ARANCIO, fontWeight: 600 }}>{data(entro)} ›</span>
        </button>
        <button onClick={salva} disabled={!ok} style={{ ...primario, marginTop: 8, opacity: ok ? 1 : 0.4 }}>Salva</button>
        {iniziale && <button onClick={onElimina} style={{ width: "100%", minHeight: TAP_MIN, marginTop: 8, border: "none", background: "transparent", color: ui.red, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>Elimina traguardo</button>}
      </Foglio>
      {cal && <CalendarioScelta dkey={entro} oggiKey={oggi} maxKey={giorniPrima(oggi, -1100)} onScegli={k => { setEntro(k); setCal(false); }} onChiudi={() => setCal(false)} />}
    </>
  );
}

export function Traguardi({ tipo, alzate, oggi }) {
  const { traguardi, setTraguardi, cardioLog, sessions } = useAppContext();
  const [aperto, setAperto] = useState(null);        // "nuovo" | id
  const runs = useMemo(() => (tipo === "corsa" ? collectRuns(cardioLog, sessions) : []), [tipo, cardioLog, sessions]);
  const voci = useMemo(() => (alzate ? [...alzate.principali, ...alzate.altri].filter(a => a.valore > 0) : []), [alzate]);
  const miei = traguardi.filter(t => t.tipo === tipo).sort((a, b) => a.entro.localeCompare(b.entro));
  if (tipo === "forza" && !voci.length && !miei.length) return null;
  const scelto = miei.find(t => t.id === aperto);
  return (
    <section style={{ marginTop: 28 }}>
      <h2 style={{ ...titolo, marginBottom: 12 }}>Traguardi</h2>
      {miei.map(t => <Scheda key={t.id} t={t} p={puntoTraguardo(t, { alzate: voci, runs, oggi })} onClick={() => setAperto(t.id)} />)}
      <button onClick={() => setAperto("nuovo")} style={{ width: "100%", minHeight: 50, borderRadius: 14, border: "1px dashed rgba(255,255,255,0.2)", background: "transparent", color: ui.t1, fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>{tipo === "corsa" ? "+ Un tempo da correre" : "+ Un peso da raggiungere"}</button>
      {aperto && (
        <Modulo key={aperto} tipo={tipo} iniziale={scelto} voci={voci} runs={runs} oggi={oggi} onChiudi={() => setAperto(null)}
          onSalva={t => { setTraguardi(p => (p.some(x => x.id === t.id) ? p.map(x => (x.id === t.id ? t : x)) : [...p, t])); setAperto(null); }}
          onElimina={() => { setTraguardi(p => p.filter(x => x.id !== aperto)); setAperto(null); }} />
      )}
    </section>
  );
}
