// ─── BLOCCO IPERTROFIA (MASS) SETUP ───────────────────────────────────────────
import { useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { SospendiRiprendi } from "../components/SospendiRiprendi.jsx";
import { avanzamentoProtocollo, etichettaAvanzamento, TIPI_PROTOCOLLO } from "../lib/progressoProtocollo.js";
import { generaSessioniIpertrofia, MASS_CLUSTERS, MASS_ACCESSORI_CONSIGLIATI } from "../lib/scheduleIpertrofia.js";

const card = { background: "#1C1C1F", borderRadius: 14, padding: 14, border: "1px solid #2A2A2E", marginBottom: 12 };
const btnPrimary = { width: "100%", background: "#CFEF32", color: "#242428", border: "none", borderRadius: 12, padding: "14px", fontWeight: 800, fontSize: 15, cursor: "pointer", fontFamily: "inherit", marginTop: 4 };
const btnGhost = { background: "transparent", color: "#888", border: "none", padding: "11px 0", cursor: "pointer", fontSize: 13, fontWeight: 600, fontFamily: "inherit" };
const inputStyle = { background: "#141416", border: "1px solid #3A3A40", borderRadius: 8, padding: "9px 11px", color: "#fff", fontSize: 14, fontFamily: "inherit", outline: "none" };
const sectionLabel = { fontSize: 12, color: "#A1A1AA", marginBottom: 8, fontWeight: 600 };

function IpeGestione({ onClose }) {
  const { ipertrofiaState, setIpertrofiaState, sessions, setSessions, setView } = useAppContext();
  const [conferma, setConferma] = useState(false);
  const oggi = new Date().toISOString().slice(0, 10);
  const diff = Math.floor((new Date(oggi + "T12:00:00") - new Date(ipertrofiaState.startDate + "T12:00:00")) / 86400000);
  const tot = ipertrofiaState.durataSettimane || 6;
  const settimana = Math.min(Math.max(Math.floor(diff / 7) + 1, 1), tot);
  const avanz = avanzamentoProtocollo(sessions, { tipi: TIPI_PROTOCOLLO.ipertrofia, startDate: ipertrofiaState.startDate, tot });
  const pct = diff < 0 ? 0 : avanz.pct;
  const rimuovi = () => {
    setSessions(prev => { const n = { ...prev }; Object.keys(n).forEach(k => { if (n[k]?.tipoHybrid === "ipertrofia" && k >= oggi) delete n[k]; }); return n; });
    setIpertrofiaState(null); onClose();
  };
  return (
    <div>
      <div style={{ fontSize: 10, fontWeight: 800, color: "#71717A", textTransform: "uppercase", letterSpacing: 1, marginBottom: 14 }}>Protocollo attivo</div>
      <div style={{ background: "#141416", border: "1px solid #2A2A2E", borderRadius: 14, padding: "18px 18px" }}>
        <div style={{ fontSize: 18, fontWeight: 800, color: "#fff", marginBottom: 3 }}>Blocco Ipertrofia</div>
        {diff < 0 ? <div style={{ fontSize: 13, color: "#58A6FF" }}>Inizia il {ipertrofiaState.startDate}</div>
          : <div style={{ fontSize: 13, color: "#A1A1AA" }}>Settimana <span style={{ color: "#CFEF32", fontWeight: 700 }}>{settimana}</span> di {tot}</div>}
        <div style={{ margin: "14px 0" }}>
          <div style={{ height: 4, background: "#242428", borderRadius: 2, overflow: "hidden" }}><div style={{ width: `${pct}%`, height: "100%", background: "#CFEF32", borderRadius: 2 }} /></div>
          <div style={{ fontSize: 10, color: "#5f5e5a", marginTop: 4 }}>{etichettaAvanzamento(avanz)}</div>
        </div>
        <div style={{ background: "#0d0d0f", borderRadius: 10, padding: "10px 12px", marginBottom: 14 }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: "#CFEF32", letterSpacing: 0.7, marginBottom: 5 }}>CLUSTER</div>
          {(ipertrofiaState.cluster || []).map(e => <div key={e} style={{ fontSize: 11, color: "#bbb", marginBottom: 2 }}>{e}</div>)}
        </div>
        <button onClick={() => { setView("calendar"); onClose(); }} style={{ width: "100%", background: "#CFEF32", color: "#1a1a00", border: "none", borderRadius: 10, padding: "13px", fontWeight: 800, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>Vai al diario</button>
      </div>
      <SospendiRiprendi state={ipertrofiaState} setState={setIpertrofiaState} tipi={["ipertrofia"]} />
      <div style={{ marginTop: 16 }}>
        <button onClick={() => { if (conferma) rimuovi(); else setConferma(true); }}
          style={{ width: "100%", background: conferma ? "rgba(248,81,73,0.12)" : "transparent", border: conferma ? "1px solid rgba(248,81,73,0.4)" : "none", borderRadius: 10, color: conferma ? "#F85149" : "#555", fontSize: 12, fontWeight: conferma ? 700 : 400, cursor: "pointer", fontFamily: "inherit", padding: conferma ? "12px" : "8px" }}>
          {conferma ? "Confermi? Le sessioni future verranno rimosse (i log passati restano)" : "Rimuovi Blocco Ipertrofia"}
        </button>
      </div>
    </div>
  );
}

export function IpertrofiaSetupView({ onClose }) {
  const { ipertrofiaState, setIpertrofiaState, setSessions, setView } = useAppContext();
  const [clusterIdx, setClusterIdx] = useState(0);
  const [accessori, setAccessori] = useState([]);
  const [accInput, setAccInput] = useState("");
  const [riferimenti, setRiferimenti] = useState({});
  const [startDow, setStartDow] = useState(0);

  if (ipertrofiaState) return <IpeGestione onClose={onClose} />;

  const cluster = MASS_CLUSTERS[clusterIdx];
  const allEx = [...cluster, ...accessori];

  const addAcc = (n) => { const x = n.trim(); if (!x || accessori.includes(x)) return; setAccessori(p => [...p, x]); setAccInput(""); };

  const avvia = () => {
    const refs = {};
    allEx.forEach(nome => { const v = Number(riferimenti[nome]); if (v > 0) refs[nome] = v; });
    const today = new Date();
    const todayDow = (today.getDay() + 6) % 7;
    const daysUntil = (startDow - todayDow + 7) % 7;
    const startD = new Date(today); startD.setDate(startD.getDate() + daysUntil);
    const state = { tipo: "ipertrofia", cluster, accessori, riferimenti: refs, startDate: startD.toISOString().slice(0, 10), durataSettimane: 6 };
    setSessions(prev => ({ ...prev, ...generaSessioniIpertrofia(state) }));
    setIpertrofiaState(state); setView("calendar"); onClose();
  };

  return (
    <div>
      <div style={{ fontSize: 11, fontWeight: 700, color: "#CFEF32", letterSpacing: 1, textTransform: "uppercase", marginBottom: 6 }}>Protocollo</div>
      <div style={{ fontSize: 26, fontWeight: 900, color: "#fff", letterSpacing: -0.5, marginBottom: 2 }}>BLOCCO IPERTROFIA</div>
      <div style={{ fontSize: 13, color: "#71717A", marginBottom: 14, lineHeight: 1.5 }}>Mass · 6 settimane · 3 allenamenti forza/sett</div>
      <div style={{ fontSize: 13, color: "#A1A1AA", marginBottom: 14, lineHeight: 1.6 }}>
        Cluster Mass su G1/G3/G5, LSS 30' su G2/G4, lavoro accessorio su G6, riposo G7.
      </div>

      <div style={sectionLabel}>Progressione (ciclo 3 sett, ripetuto)</div>
      <div style={{ background: "#141416", borderRadius: 10, overflow: "hidden", marginBottom: 14 }}>
        {[["1 · 4", "4×8 @65%"], ["2 · 5", "4×6 @75%"], ["3 · 6", "4×3-2-1 @80%"]].map(([w, s], i) => (
          <div key={i} style={{ display: "grid", gridTemplateColumns: "70px 1fr", borderBottom: i < 2 ? "1px solid #1e1e22" : "none" }}>
            <div style={{ fontSize: 12, color: "#ddd", padding: "8px 12px" }}>Sett. {w}</div>
            <div style={{ fontSize: 13, color: "#CFEF32", fontWeight: 700, padding: "8px 12px", fontVariantNumeric: "tabular-nums" }}>{s}</div>
          </div>
        ))}
      </div>
      <div style={{ fontSize: 11.5, color: "#71717A", marginBottom: 14, lineHeight: 1.5 }}>
        4×3-2-1: 4×3 @80%, poi +2,5-5 kg → 2×2, +2,5-5 kg → 1×1 (senza cedimento). Accessori: 3-5×8-10 @65→70→75%.
      </div>

      <div style={sectionLabel}>Cluster Mass</div>
      {MASS_CLUSTERS.map((c, i) => (
        <button key={i} onClick={() => setClusterIdx(i)}
          style={{ display: "flex", gap: 12, padding: "11px 14px", marginBottom: 6, background: clusterIdx === i ? "rgba(207,240,50,0.08)" : "#1C1C1F", border: `2px solid ${clusterIdx === i ? "#CFEF32" : "#2A2A2E"}`, borderRadius: 12, cursor: "pointer", textAlign: "left", width: "100%", fontFamily: "inherit", boxSizing: "border-box", alignItems: "center" }}>
          <div style={{ width: 14, height: 14, borderRadius: "50%", flexShrink: 0, border: `2px solid ${clusterIdx === i ? "#CFEF32" : "#444"}`, background: clusterIdx === i ? "#CFEF32" : "transparent" }} />
          <div style={{ fontSize: 12.5, fontWeight: 700, color: "#ddd" }}>{c.join(" / ")}</div>
        </button>
      ))}

      <div style={{ ...sectionLabel, marginTop: 14 }}>Lavoro accessorio (facoltativo, G6)</div>
      <div style={{ ...card }}>
        <div style={{ display: "flex", gap: 8, marginBottom: accessori.length ? 8 : 8 }}>
          <input value={accInput} onChange={e => setAccInput(e.target.value)} onKeyDown={e => e.key === "Enter" && addAcc(accInput)} placeholder="Aggiungi accessorio..." style={{ ...inputStyle, flex: 1 }} />
          <button onClick={() => addAcc(accInput)} style={{ background: "#3FB950", color: "#fff", border: "none", borderRadius: 8, padding: "0 16px", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>+</button>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: accessori.length ? 8 : 0 }}>
          {MASS_ACCESSORI_CONSIGLIATI.filter(a => !accessori.includes(a)).map(a => (
            <button key={a} onClick={() => addAcc(a)} style={{ background: "#141416", border: "1px solid #3A3A40", borderRadius: 6, color: "#999", fontSize: 11, padding: "4px 8px", cursor: "pointer", fontFamily: "inherit" }}>+ {a}</button>
          ))}
        </div>
        {accessori.map(e => (
          <div key={e} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: "1px solid #2A2A2E" }}>
            <span style={{ fontSize: 13, color: "#ddd" }}>{e}</span>
            <button onClick={() => setAccessori(p => p.filter(x => x !== e))} style={{ background: "transparent", border: "none", color: "#F85149", cursor: "pointer", fontSize: 18, lineHeight: 1, padding: "0 4px", fontFamily: "inherit" }}>×</button>
          </div>
        ))}
      </div>

      <div style={sectionLabel}>Massimali (1RM) · facoltativi</div>
      <div style={card}>
        {allEx.map(nome => (
          <div key={nome} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderBottom: "1px solid #1e1e22" }}>
            <span style={{ flex: 1, fontSize: 13, color: "#ddd" }}>{nome}</span>
            <input type="number" inputMode="decimal" value={riferimenti[nome] || ""} onChange={e => setRiferimenti(p => ({ ...p, [nome]: e.target.value }))} placeholder="—" style={{ ...inputStyle, width: 64, textAlign: "right" }} />
            <span style={{ fontSize: 12, color: "#555", width: 20 }}>kg</span>
          </div>
        ))}
      </div>

      <div style={sectionLabel}>Inizio settimana (Giorno 1)</div>
      <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
        {[{ val: 0, label: "Lunedì" }, { val: 1, label: "Martedì" }].map(o => (
          <button key={o.val} onClick={() => setStartDow(o.val)} style={{ flex: 1, padding: "12px", borderRadius: 10, border: `1px solid ${startDow === o.val ? "#CFEF32" : "#3A3A40"}`, background: startDow === o.val ? "rgba(207,240,50,0.12)" : "#242428", cursor: "pointer", fontFamily: "inherit", textAlign: "center" }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: startDow === o.val ? "#CFEF32" : "#aaa" }}>{o.label}</div>
          </button>
        ))}
      </div>

      <button onClick={avvia} style={btnPrimary}>Avvia Blocco Ipertrofia — pianifica nel diario ▶</button>
      <button onClick={onClose} style={{ ...btnGhost, display: "block", width: "100%", textAlign: "center", marginTop: 2 }}>← Indietro</button>
    </div>
  );
}
