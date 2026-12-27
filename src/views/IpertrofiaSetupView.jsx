// ─── BLOCCO IPERTROFIA (MASS) SETUP ───────────────────────────────────────────
import { EXERCISE_LIBRARY } from "../data/exercises.jsx";
import { nomeEn, chiaveNome } from "../lib/nomiEsercizi.js";
import { useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { SospendiRiprendi } from "../components/SospendiRiprendi.jsx";
import { avanzamentoProtocollo, etichettaAvanzamento, TIPI_PROTOCOLLO } from "../lib/progressoProtocollo.js";
import { generaSessioniIpertrofia, MASS_CLUSTERS, MASS_ACCESSORI_CONSIGLIATI } from "../lib/scheduleIpertrofia.js";
import { btnGhost, btnPrimary, card, inputStyle, sectionLabel } from "../lib/stiliSetup.js";
import { ui } from "../lib/tokens.js";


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
      <div style={{ fontSize: 13.5, fontWeight: 600, color: ui.t2, letterSpacing: "-0.01em", marginBottom: 12 }}>Protocollo attivo</div>
      <div style={{ background: ui.card, border: "none", borderRadius: 20, padding: 20 }}>
        <div style={{ fontSize: 18, fontWeight: 800, color: "#fff", marginBottom: 3 }}>Blocco Ipertrofia</div>
        {diff < 0 ? <div style={{ fontSize: 13, color: "#58A6FF" }}>Inizia il {ipertrofiaState.startDate}</div>
          : <div style={{ fontSize: 13, color: "#A1A1AA" }}>Settimana <span style={{ color: "#CFEF32", fontWeight: 700 }}>{settimana}</span> di {tot}</div>}
        <div style={{ margin: "14px 0" }}>
          <div style={{ height: 5, background: "rgba(255,255,255,0.07)", borderRadius: 3, overflow: "hidden" }}><div style={{ width: `${pct}%`, height: "100%", background: "#CFEF32", borderRadius: 2 }} /></div>
          <div style={{ fontSize: 12.5, color: ui.t3, marginTop: 4 }}>{etichettaAvanzamento(avanz)}</div>
        </div>
        <div style={{ background: ui.inset, borderRadius: 12, padding: "12px 14px", marginBottom: 14 }}>
          <div style={{ fontSize: 12.5, fontWeight: 600, color: "#CFEF32", letterSpacing: 0, marginBottom: 7 }}>CLUSTER</div>
          {(ipertrofiaState.cluster || []).map(e => <div key={e} style={{ fontSize: 13, color: ui.t2, marginBottom: 2 }}>{nomeEn(e)}</div>)}
        </div>
        <button onClick={() => { setView("calendar"); onClose(); }} style={{ width: "100%", background: ui.accent, color: "#1a1a00", border: "none", borderRadius: 14, padding: "15px", fontWeight: 700, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>Vai al diario</button>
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

  const addAcc = (n) => { const x = chiaveNome(n, EXERCISE_LIBRARY); if (!x || accessori.includes(x)) return; setAccessori(p => [...p, x]); setAccInput(""); };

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
      <div style={{ fontSize: 12.5, fontWeight: 600, color: "#CFEF32", marginBottom: 9 }}>Protocollo</div>
      <div style={{ fontSize: 28, fontWeight: 800, color: ui.t1, letterSpacing: "-0.02em", lineHeight: 1.05, textTransform: "uppercase", marginBottom: 9 }}>BLOCCO IPERTROFIA</div>
      <div style={{ fontSize: 14, color: ui.t2, marginBottom: 22, lineHeight: 1.55 }}>Mass · 6 settimane · 3 allenamenti forza/sett</div>
      <div style={{ fontSize: 14, color: ui.t2, marginBottom: 24, lineHeight: 1.6 }}>
        Cluster Mass su G1/G3/G5, LSS 30' su G2/G4, lavoro accessorio su G6, riposo G7.
      </div>

      <div style={sectionLabel}>Progressione (ciclo 3 sett, ripetuto)</div>
      <div style={{ background: ui.inset, borderRadius: 14, overflow: "hidden", marginBottom: 14 }}>
        {[["1 · 4", "4×8 @65%"], ["2 · 5", "4×6 @75%"], ["3 · 6", "4×3-2-1 @80%"]].map(([w, s], i) => (
          <div key={i} style={{ display: "grid", gridTemplateColumns: "70px 1fr", borderBottom: i < 2 ? "1px solid #1e1e22" : "none" }}>
            <div style={{ fontSize: 12, color: "#ddd", padding: "8px 12px" }}>Sett. {w}</div>
            <div style={{ fontSize: 13, color: "#CFEF32", fontWeight: 700, padding: "8px 12px", fontVariantNumeric: "tabular-nums" }}>{s}</div>
          </div>
        ))}
      </div>
      <div style={{ fontSize: 13, color: ui.t2, marginBottom: 14, lineHeight: 1.5 }}>
        4×3-2-1: 4×3 @80%, poi +2,5-5 kg → 2×2, +2,5-5 kg → 1×1 (senza cedimento). Accessori: 3-5×8-10 @65→70→75%.
      </div>

      <div style={sectionLabel}>Cluster Mass</div>
      {MASS_CLUSTERS.map((c, i) => (
        <button key={i} onClick={() => setClusterIdx(i)}
          style={{ display: "flex", gap: 12, padding: "11px 14px", marginBottom: 6, background: clusterIdx === i ? "rgba(255,255,255,0.05)" : ui.card, border: `1.5px solid ${clusterIdx === i ? "#CFEF32" : "transparent"}`, borderRadius: 14, cursor: "pointer", textAlign: "left", width: "100%", fontFamily: "inherit", boxSizing: "border-box", alignItems: "center" }}>
          <div style={{ width: 18, height: 18, borderRadius: "50%", flexShrink: 0, border: `2px solid ${clusterIdx === i ? "#CFEF32" : ui.t4}`, background: clusterIdx === i ? "#CFEF32" : "transparent" }} />
          <div style={{ fontSize: 13.5, fontWeight: 600, color: ui.t1 }}>{c.map(nomeEn).join(" / ")}</div>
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
            <button key={a} onClick={() => addAcc(a)} style={{ background: ui.inset, border: "none", borderRadius: 10, color: ui.t2, fontSize: 12.5, padding: "6px 10px", cursor: "pointer", fontFamily: "inherit" }}>+ {nomeEn(a)}</button>
          ))}
        </div>
        {accessori.map(e => (
          <div key={e} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: `1px solid ${ui.hairline}` }}>
            <span style={{ fontSize: 14, color: ui.t1 }}>{nomeEn(e)}</span>
            <button onClick={() => setAccessori(p => p.filter(x => x !== e))} style={{ background: "transparent", border: "none", color: "#F85149", cursor: "pointer", fontSize: 18, lineHeight: 1, padding: "0 4px", fontFamily: "inherit" }}>×</button>
          </div>
        ))}
      </div>

      <div style={sectionLabel}>Massimali (1RM) · facoltativi</div>
      <div style={card}>
        {allEx.map(nome => (
          <div key={nome} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderBottom: `1px solid ${ui.hairline}` }}>
            <span style={{ flex: 1, fontSize: 14, color: ui.t1 }}>{nomeEn(nome)}</span>
            <input type="number" inputMode="decimal" value={riferimenti[nome] || ""} onChange={e => setRiferimenti(p => ({ ...p, [nome]: e.target.value }))} placeholder="—" style={{ ...inputStyle, width: 64, textAlign: "right" }} />
            <span style={{ fontSize: 12, color: "#555", width: 20 }}>kg</span>
          </div>
        ))}
      </div>

      <div style={sectionLabel}>Inizio settimana (Giorno 1)</div>
      <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
        {[{ val: 0, label: "Lunedì" }, { val: 1, label: "Martedì" }].map(o => (
          <button key={o.val} onClick={() => setStartDow(o.val)} style={{ flex: 1, padding: "12px", borderRadius: 14, border: `1.5px solid ${startDow === o.val ? "#CFEF32" : "transparent"}`, background: startDow === o.val ? "rgba(255,255,255,0.05)" : ui.card, cursor: "pointer", fontFamily: "inherit", textAlign: "center" }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: startDow === o.val ? "#CFEF32" : "#aaa" }}>{o.label}</div>
          </button>
        ))}
      </div>

      <button onClick={avvia} style={btnPrimary}>Avvia Blocco Ipertrofia — pianifica nel diario ▶</button>
      <button onClick={onClose} style={{ ...btnGhost, display: "block", width: "100%", textAlign: "center", marginTop: 2 }}>← Indietro</button>
    </div>
  );
}
