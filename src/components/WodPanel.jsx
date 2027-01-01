// ─── I WOD, DENTRO CONDIZIONAMENTO ────────────────────────────────────────────
// Righe come gli altri circuiti, col proprio record. Aperta una: cosa si fa, RX o Scaled
// (una scelta sola, vale per il diario, il cronometro e il risultato), e dove scriverlo.
import { useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { CampoNumero } from "./CampoNumero.jsx";
import { Conferma } from "./ProtocolloPezzi.jsx";
import { IconTrash } from "./icons.jsx";
import { FAMOUS_WODS, generateRandomWOD, wodToTimerConfig } from "../data/wods.js";
import { setTimerSession } from "../lib/timerStore.js";
import { deepClone } from "../lib/storage.js";
import { rigaCircuito } from "../lib/rigaCircuito.js";
import { pastiglia } from "../lib/stiliSetup.js";
import { quandoUltima } from "../lib/circuitiSoliti.js";
import { ui, tabularNums } from "../lib/tokens.js";

const aTempo = wod => wod.tipo !== "AMRAP" && wod.tipo !== "EMOM";
const testoRisultato = ({ risultato: r }) => (r.tipo === "time" ? `${r.min}:${String(r.sec).padStart(2, "0")}` : `${r.rounds} giri${r.reps ? ` +${r.reps}` : ""}`);
const generato = id => !!id?.startsWith("random_");

// Il migliore di sempre: nel tempo meno è meglio, nei giri più è meglio
function migliore(wodLog, wodId) {
  const val = e => (e.risultato.tipo === "time" ? -(e.risultato.min * 60 + e.risultato.sec) : e.risultato.rounds * 1000 + (e.risultato.reps || 0));
  return Object.values(wodLog).flat().filter(e => e.wodId === wodId).reduce((m, e) => (!m || val(e) > val(m) ? e : m), null);
}

const riga = { display: "flex", alignItems: "center", gap: 10, width: "100%", minHeight: 50, padding: "6px 0", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" };
function Riga({ nome, sotto, on, onTap, children }) {
  return (
    <div style={{ borderTop: `1px solid ${ui.hairline}` }}>
      <button onClick={onTap} aria-expanded={on} style={riga}>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 15, fontWeight: 600, color: ui.t1 }}>{nome}</span>
          <span style={{ display: "block", fontSize: 13, color: ui.t2, marginTop: 1, ...tabularNums }}>{sotto}</span>
        </span>
        <span aria-hidden="true" style={{ color: ui.t2, fontSize: 17, transform: on ? "rotate(90deg)" : "none", transition: "transform 180ms ease-out" }}>›</span>
      </button>
      {on && <div style={{ paddingBottom: 14 }}>{children}</div>}
    </div>
  );
}

function SchedaWod({ wod, onSalva }) {
  const { addWodToDay, selectedDay, todayKeyNow, setView, setTimerDkey, wodLog } = useAppContext();
  const [scaling, setScaling] = useState("rx");
  const [a, setA] = useState(""), [b, setB] = useState("");
  const oggi = todayKeyNow(), tempo = aTempo(wod), caso = generato(wod.id);
  const intero = v => Math.max(0, Math.floor(Number(v) || 0));
  const sec = intero(a) * 60 + intero(b); // 0:00 sarebbe il miglior tempo di sempre
  const ok = tempo ? sec > 0 : intero(a) + intero(b) > 0;
  const fatto = (wodLog[oggi] || []).find(e => e.wodId === wod.id);
  const cosa = caso ? (scaling === "rx" ? wod.movimenti : wod.scaled.split(" — ")[0].split(", ")) : [wod[scaling].split(" — ripeti per")[0]]; // i minuti sono già nella riga

  const avvia = () => {
    const { mode, cfg, esercizi } = wodToTimerConfig(wod, scaling);
    setTimerDkey?.(oggi);
    setTimerSession({
      mode, cfg: { prepSec: 10, ...cfg }, esercizi: esercizi.length ? esercizi : null, dkey: oggi,
      startTs: null, pausedAt: null, marks: [], fermato: null,
      wod: { id: wod.id, nome: wod.nome, tipo: wod.tipo, scaling },
    });
    setView("timer");
  };
  const salva = () => {
    onSalva(wod, scaling, tempo ? { tipo: "time", min: Math.floor(sec / 60), sec: sec % 60 } : { tipo: "rounds", rounds: intero(a), reps: intero(b) });
    setA(""); setB("");
  };
  const campo = { width: 52, minHeight: 44, boxSizing: "border-box", background: ui.inset, border: "none", borderRadius: 10, color: ui.t1, fontSize: 15, fontWeight: 650, textAlign: "center", fontFamily: "inherit", ...tabularNums };
  const unita = { fontSize: 13, color: ui.t2 };
  return (
    <>
      <div style={{ background: ui.inset, borderRadius: 12, padding: "12px 14px", fontSize: 13, lineHeight: 1.7, color: ui.t1 }}>{cosa.map((m, i) => <div key={i}>{rigaCircuito(m)}</div>)}</div>
      <p style={{ fontSize: 13, lineHeight: 1.55, color: ui.t2, margin: "10px 0" }}>{wod.note}</p>
      <div role="radiogroup" aria-label="Versione" style={{ display: "flex", gap: 8 }}>
        {[["rx", "RX"], ["scaled", "Scaled"]].map(([id, l]) => (
          <button key={id} className="tocco" role="radio" aria-checked={scaling === id} onClick={() => setScaling(id)}
            style={{ ...pastiglia, background: scaling === id ? "rgba(207,239,50,0.14)" : ui.card2, color: scaling === id ? ui.accent : ui.t2 }}>{l}</button>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
        <button onClick={() => { addWodToDay(selectedDay || oggi, wod, scaling); setView("calendar"); }}
          style={{ flex: 2, minHeight: 46, border: "none", borderRadius: 12, background: ui.accent, color: "#1A1A00", fontSize: 15, fontWeight: 650, cursor: "pointer", fontFamily: "inherit" }}>+ Aggiungi al diario</button>
        <button onClick={avvia} aria-label="Avvia col timer"
          style={{ flex: 1, minHeight: 46, border: "none", borderRadius: 12, background: ui.card2, color: ui.t1, fontSize: 15, fontWeight: 650, cursor: "pointer", fontFamily: "inherit" }}>▶ Avvia</button>
      </div>
      <div style={{ fontSize: 13, color: fatto ? ui.green : ui.t2, margin: "14px 0 6px" }}>{fatto ? `Oggi ${testoRisultato(fatto)}` : "Già fatto? Segna il risultato"}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <CampoNumero intero min={0} placeholder="0" aria-label={tempo ? "Minuti" : "Giri"} value={a} onChange={e => setA(e.target.value)} style={campo} />
        <span style={unita}>{tempo ? "min" : "giri +"}</span>
        <CampoNumero intero min={0} placeholder={tempo ? "00" : "0"} aria-label={tempo ? "Secondi" : "Ripetizioni"} value={b} onChange={e => setB(e.target.value)} style={campo} />
        <span style={unita}>{tempo ? "sec" : "rep"}</span>
        <button className="tocco" onClick={salva} disabled={!ok} style={{ ...pastiglia, marginLeft: "auto", color: ok ? ui.accent : ui.t4 }}>Salva</button>
      </div>
    </>
  );
}

function Risultati({ wodLog, onTogli }) {
  const perNome = {};
  for (const [data, lista] of Object.entries(wodLog)) for (const e of lista) (perNome[e.nome] ||= []).push({ ...e, data });
  const gruppi = Object.values(perNome).map(l => l.sort((x, y) => y.ts - x.ts)).sort((x, y) => y[0].ts - x[0].ts);
  return gruppi.map(l => {
    // Quelli a caso sono lavori diversi con lo stesso nome: niente record in comune
    const pr = generato(l[0].wodId) ? null : migliore(wodLog, l[0].wodId);
    return (
      <div key={l[0].nome} style={{ marginTop: 8 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: ui.t2 }}>{l[0].nome}</div>
        {l.map(e => (
          <div key={`${e.data}${e.ts}`} style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 44, fontSize: 15, ...tabularNums }}>
            <span style={{ flex: 1, fontSize: 13, whiteSpace: "nowrap", color: ui.t2 }}>{quandoUltima(e.data)}</span>
            <span style={{ fontWeight: 650, whiteSpace: "nowrap", color: pr?.ts === e.ts ? ui.accent : ui.t1 }}>{pr?.ts === e.ts ? "★ " : ""}{testoRisultato(e)}</span>
            <span style={{ fontSize: 13, color: ui.t2, width: 48 }}>{e.scaling === "rx" ? "RX" : "Scaled"}</span>
            <Conferma conferma="Tolgo?" onConferma={() => onTogli(e.data, e.wodId)} stile={{ minWidth: 44, minHeight: 44, padding: 0, background: "transparent", border: "none", color: ui.red, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}><span aria-label="Togli risultato" style={{ display: "inline-flex" }}><IconTrash size={16} /></span></Conferma>
          </div>
        ))}
      </div>
    );
  });
}

export function WodPanel() {
  const { setWodLog, removeWod, wodLog, todayKeyNow, setSessions } = useAppContext();
  const [su, setSu] = useState(null); // l'id aperto, "caso" o "risultati"
  const [caso, setCaso] = useState(null);
  const apri = k => () => { if (k === "caso" && !caso) setCaso(generateRandomWOD(Date.now())); setSu(su === k ? null : k); };

  const salva = (wod, scaling, risultato) => {
    const oggi = todayKeyNow(), e = { wodId: wod.id, nome: wod.nome, tipo: wod.tipo, scaling, risultato, ts: Date.now() };
    setWodLog(prev => {
      const l = prev[oggi] || [];
      return { ...prev, [oggi]: l.some(x => x.wodId === wod.id) ? l.map(x => (x.wodId === wod.id ? e : x)) : [...l, e] };
    });
    setSessions(prev => {
      const i = prev[oggi]?.sessione.findIndex(ex => ex.wodData?.wodId === wod.id) ?? -1;
      if (i < 0) return prev;
      const s = deepClone(prev[oggi]);
      Object.assign(s.sessione[i].wodData, { risultato, scaling });
      return { ...prev, [oggi]: s };
    });
  };

  const n = Object.values(wodLog).flat().length;
  return (
    <>
      {FAMOUS_WODS.map(w => {
        const pr = migliore(wodLog, w.id);
        return (
          <Riga key={w.id} nome={w.nome} on={su === w.id} onTap={apri(w.id)}
            sotto={<>{pr && <span style={{ color: ui.accent, fontWeight: 600 }}>★ {testoRisultato(pr)} · </span>}{aTempo(w) ? "A tempo, circa" : "AMRAP"} {w.durataMin} min</>}>
            <SchedaWod wod={w} onSalva={salva} />
          </Riga>
        );
      })}
      <Riga nome="Uno a caso" sotto="A corpo libero, ogni volta diverso" on={su === "caso"} onTap={apri("caso")}>
        {caso && (
          <>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", margin: "2px 0 10px" }}>
              <span style={{ fontSize: 15, fontWeight: 600, color: ui.t1 }}>{caso.tipo === "AMRAP" ? `AMRAP ${caso.durataMin} min` : `Un giro a tempo, al massimo ${caso.durataMin} min`}</span>
              <button className="tocco" onClick={() => setCaso(generateRandomWOD(Date.now()))} style={{ ...pastiglia, color: ui.accent }}>Un altro</button>
            </div>
            <SchedaWod key={caso.id} wod={caso} onSalva={salva} />
          </>
        )}
      </Riga>
      {n > 0 && <Riga nome="Tutti i risultati" sotto={`${n} ${n === 1 ? "segnato" : "segnati"}`} on={su === "risultati"} onTap={apri("risultati")}><Risultati wodLog={wodLog} onTogli={removeWod} /></Riga>}
    </>
  );
}
