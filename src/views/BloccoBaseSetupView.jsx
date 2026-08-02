// ─── BLOCCO BASE SETUP ────────────────────────────────────────────────────────
// 4 settimane fisse: circuito FR G1/G3/G5 + LSS 30-120' G2/G4/G6, riposo G7.
// Serve a costruire capacità di lavoro (CBI) e prepara ai CAI; utile anche
// come reset mentale/fisico o scarico dopo periodi ad alta intensità.

import { useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { SospendiRiprendi } from "../components/SospendiRiprendi.jsx";
import { avanzamentoProtocollo, etichettaAvanzamento, TIPI_PROTOCOLLO } from "../lib/progressoProtocollo.js";
import { generaSessioniBloccoBase, BB_CLUSTER_PREDEFINITI } from "../lib/scheduleKratos.js";
import { CondSlotPicker } from "../components/CondSlotPicker.jsx";
import { ClusterPicker } from "../components/ClusterPicker.jsx";

const card = { background: "#1C1C1F", borderRadius: 14, padding: 14, border: "1px solid #2A2A2E", marginBottom: 12 };
const btnPrimary = { width: "100%", background: "#CFEF32", color: "#242428", border: "none", borderRadius: 12, padding: "14px", fontWeight: 800, fontSize: 15, cursor: "pointer", fontFamily: "inherit", marginTop: 4 };
const btnGhost = { background: "transparent", color: "#888", border: "none", padding: "11px 0", cursor: "pointer", fontSize: 13, fontWeight: 600, fontFamily: "inherit" };
const inputStyle = { background: "#141416", border: "1px solid #3A3A40", borderRadius: 8, padding: "9px 11px", color: "#fff", fontSize: 14, fontFamily: "inherit", outline: "none" };
const sectionLabel = { fontSize: 12, color: "#A1A1AA", marginBottom: 8, fontWeight: 600 };

function BBGestione({ onClose }) {
  const { bbState, setBbState, sessions, setSessions, setView } = useAppContext();
  const [conferma, setConferma] = useState(false);
  const oggi = new Date().toISOString().slice(0, 10);
  const diff = Math.floor((new Date(oggi + "T12:00:00") - new Date(bbState.startDate + "T12:00:00")) / 86400000);
  const settimana = Math.min(Math.max(Math.floor(diff / 7) + 1, 1), 4);
  const avanz = avanzamentoProtocollo(sessions, { tipi: TIPI_PROTOCOLLO.bloccobase, startDate: bbState.startDate, tot: 4 });
  const pct = diff < 0 ? 0 : avanz.pct;

  const rimuovi = () => {
    setSessions(prev => {
      const next = { ...prev };
      Object.keys(next).forEach(k => {
        if (next[k]?.tipoHybrid === "blocco_base" && k >= oggi) delete next[k];
      });
      return next;
    });
    setBbState(null);
    onClose();
  };

  return (
    <div>
      <div style={{ fontSize: 10, fontWeight: 800, color: "#71717A", textTransform: "uppercase", letterSpacing: 1, marginBottom: 14 }}>Protocollo attivo</div>
      <div style={{ background: "#141416", border: "1px solid #2A2A2E", borderRadius: 14, padding: "18px 18px" }}>
        <div style={{ fontSize: 18, fontWeight: 800, color: "#fff", marginBottom: 3 }}>Blocco Base</div>
        {diff < 0
          ? <div style={{ fontSize: 13, color: "#58A6FF" }}>Inizia il {bbState.startDate}</div>
          : <div style={{ fontSize: 13, color: "#A1A1AA" }}>Settimana <span style={{ color: "#CFEF32", fontWeight: 700 }}>{settimana}</span> di 4</div>}
        <div style={{ margin: "14px 0" }}>
          <div style={{ height: 4, background: "#242428", borderRadius: 2, overflow: "hidden" }}>
            <div style={{ width: `${pct}%`, height: "100%", background: "#CFEF32", borderRadius: 2 }} />
          </div>
          <div style={{ fontSize: 10, color: "#5f5e5a", marginTop: 4 }}>{etichettaAvanzamento(avanz)}</div>
        </div>
        <div style={{ background: "#0d0d0f", borderRadius: 10, padding: "10px 12px", marginBottom: 14 }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: "#CFEF32", letterSpacing: 0.7, marginBottom: 5 }}>CLUSTER FR</div>
          {(bbState.cluster || []).map(e => <div key={e} style={{ fontSize: 11, color: "#bbb", marginBottom: 2 }}>{e}</div>)}
        </div>
        <button onClick={() => { setView("calendar"); onClose(); }}
          style={{ width: "100%", background: "#CFEF32", color: "#1a1a00", border: "none", borderRadius: 10, padding: "13px", fontWeight: 800, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
          Vai al diario
        </button>
      </div>
      <SospendiRiprendi state={bbState} setState={setBbState} tipi={["blocco_base"]} />
      <div style={{ marginTop: 16 }}>
        <button onClick={() => { if (conferma) rimuovi(); else setConferma(true); }}
          style={{ width: "100%", background: conferma ? "rgba(248,81,73,0.12)" : "transparent", border: conferma ? "1px solid rgba(248,81,73,0.4)" : "none", borderRadius: 10, color: conferma ? "#F85149" : "#555", fontSize: 12, fontWeight: conferma ? 700 : 400, cursor: "pointer", fontFamily: "inherit", padding: conferma ? "12px" : "8px" }}>
          {conferma ? "Confermi? Le sessioni future verranno rimosse (i log passati restano)" : "Rimuovi protocollo Blocco Base"}
        </button>
      </div>
    </div>
  );
}

export function BloccoBaseSetupView({ onClose }) {
  const { bbState, setBbState, setSessions, setView } = useAppContext();
  const [clusterIdx, setClusterIdx] = useState(0);
  const [custom, setCustom] = useState([]);
  const [startDow, setStartDow] = useState(0);
  // Scelta CBI per giorno (off 1/3/5 = G2/G4/G6); null = consigliato
  const [cbiIds, setCbiIds] = useState({ 1: null, 3: null, 5: null });

  if (bbState) return <BBGestione onClose={onClose} />;

  const isCustom = clusterIdx === -1;
  const cluster = isCustom ? custom : BB_CLUSTER_PREDEFINITI[clusterIdx];
  const canStart = cluster.length >= 3 && cluster.length <= 5;

  const avvia = () => {
    const today = new Date();
    const todayDow = (today.getDay() + 6) % 7;
    const daysUntil = (startDow - todayDow + 7) % 7;
    const startD = new Date(today);
    startD.setDate(startD.getDate() + daysUntil);
    const state = {
      tipo: "blocco_base", cluster, startDate: startD.toISOString().slice(0, 10),
      durataSettimane: 4, cbiId: "cbi-1",
      cbiIds: Object.fromEntries(Object.entries(cbiIds).filter(([, v]) => v)),
    };
    setSessions(prev => ({ ...prev, ...generaSessioniBloccoBase(state) }));
    setBbState(state);
    setView("calendar"); onClose();
  };

  return (
    <div>
      <div style={{ fontSize: 11, fontWeight: 700, color: "#CFEF32", letterSpacing: 1, textTransform: "uppercase", marginBottom: 6 }}>Protocollo</div>
      <div style={{ fontSize: 26, fontWeight: 900, color: "#fff", letterSpacing: -0.5, marginBottom: 2 }}>BLOCCO BASE</div>
      <div style={{ fontSize: 13, color: "#71717A", marginBottom: 14, lineHeight: 1.5 }}>
        Capacità di lavoro · 4 settimane · FR + LSS
      </div>
      <div style={{ fontSize: 13, color: "#A1A1AA", marginBottom: 14, lineHeight: 1.6 }}>
        Il blocco base serve come inizio per costruire capacità di lavoro e la parte aerobica (CBI), e ti prepara all'uso dei CAI. Funge anche da reset mentale e fisico dopo periodi di sollevamento pesi ad alta intensità: può essere usato come scarico.
      </div>

      <div style={sectionLabel}>Settimana tipo</div>
      <div style={{ background: "#0d0d0f", border: "1px solid #2A2A2E", borderRadius: 8, padding: "10px 14px", marginBottom: 14, fontSize: 11, color: "#71717A", lineHeight: 1.7, fontFamily: "monospace" }}>
        G1 FR · G2 LSS 30-120' · G3 FR · G4 LSS 30-120' · G5 FR · G6 LSS 30-120' · G7 riposo
      </div>

      <div style={sectionLabel}>Progressione circuito FR (3-5 round)</div>
      <div style={{ background: "#141416", borderRadius: 10, overflow: "hidden", marginBottom: 14 }}>
        {[15, 20, 25, 30].map((r, i) => (
          <div key={i} style={{ display: "grid", gridTemplateColumns: "56px 1fr", borderBottom: i < 3 ? "1px solid #1e1e22" : "none" }}>
            <div style={{ fontSize: 13, color: "#ddd", padding: "8px 12px" }}>{i + 1}</div>
            <div style={{ fontSize: 13, color: "#CFEF32", fontWeight: 700, padding: "8px 12px", fontVariantNumeric: "tabular-nums" }}>3–5×{r}</div>
          </div>
        ))}
      </div>

      <div style={sectionLabel}>Cluster FR (3-5 esercizi total body, stesso per tutto il blocco)</div>
      {BB_CLUSTER_PREDEFINITI.map((c, i) => (
        <button key={i} onClick={() => setClusterIdx(i)}
          style={{ display: "flex", gap: 12, padding: "11px 14px", marginBottom: 6, background: clusterIdx === i ? "rgba(207,240,50,0.08)" : "#1C1C1F", border: `2px solid ${clusterIdx === i ? "#CFEF32" : "#2A2A2E"}`, borderRadius: 12, cursor: "pointer", textAlign: "left", width: "100%", fontFamily: "inherit", boxSizing: "border-box", alignItems: "center" }}>
          <div style={{ width: 14, height: 14, borderRadius: "50%", flexShrink: 0, border: `2px solid ${clusterIdx === i ? "#CFEF32" : "#444"}`, background: clusterIdx === i ? "#CFEF32" : "transparent" }} />
          <div style={{ fontSize: 12.5, fontWeight: 700, color: "#ddd", lineHeight: 1.4 }}>{c.join(" / ")}</div>
        </button>
      ))}
      <button onClick={() => setClusterIdx(-1)}
        style={{ display: "flex", gap: 12, padding: "11px 14px", marginBottom: isCustom ? 6 : 12, background: isCustom ? "rgba(207,240,50,0.08)" : "#1C1C1F", border: `2px ${isCustom ? "solid #CFEF32" : "dashed #3A3A40"}`, borderRadius: 12, cursor: "pointer", textAlign: "left", width: "100%", fontFamily: "inherit", boxSizing: "border-box", alignItems: "center" }}>
        <div style={{ width: 14, height: 14, borderRadius: "50%", flexShrink: 0, border: `2px solid ${isCustom ? "#CFEF32" : "#444"}`, background: isCustom ? "#CFEF32" : "transparent" }} />
        <div style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>Personalizzato <span style={{ fontWeight: 400, color: "#666", fontSize: 11 }}>(3-5 esercizi)</span></div>
      </button>

      {isCustom && (
        <ClusterPicker esercizi={custom} onChange={setCustom} maxEx={5} maxH={200} />
      )}

      <div style={{ ...sectionLabel, marginTop: 14 }}>Sessioni CBI — scegli per ogni giorno (consigliato: LSS)</div>
      {[{ off: 1, lbl: "Giorno 2" }, { off: 3, lbl: "Giorno 4" }, { off: 5, lbl: "Giorno 6" }].map(({ off, lbl }) => (
        <CondSlotPicker key={off}
          label={`${lbl} · CBI 30-120'`}
          cats={["cbi", "cai"]}
          suggested="cbi-1"
          value={cbiIds[off]}
          onChange={v => setCbiIds(p => ({ ...p, [off]: v }))}
        />
      ))}

      <div style={{ background: "#0d0d0f", border: "1px solid #2A2A2E", borderRadius: 8, padding: "10px 14px", marginBottom: 14, marginTop: 8, fontSize: 12, color: "#71717A", lineHeight: 1.6 }}>
        <span style={{ color: "#A1A1AA", fontWeight: 600 }}>Esecuzione:</span> pesi leggeri, pausa 0-90'' tra serie ed esercizi, 2'-5' tra i circuiti. Finisher Ab Triad a fine sessione.
        <br /><span style={{ color: "#A1A1AA", fontWeight: 600 }}>CBI:</span> regola i minuti sul blocco successivo — Kratos 180-240'/sett · Atlante 240-360'/sett · Ares 90-180'/sett.
      </div>

      <div style={sectionLabel}>Inizio settimana (Giorno 1)</div>
      <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
        {[{ val: 0, label: "Lunedì" }, { val: 1, label: "Martedì" }].map(o => (
          <button key={o.val} onClick={() => setStartDow(o.val)}
            style={{ flex: 1, padding: "12px", borderRadius: 10, border: `1px solid ${startDow === o.val ? "#CFEF32" : "#3A3A40"}`, background: startDow === o.val ? "rgba(207,240,50,0.12)" : "#242428", cursor: "pointer", fontFamily: "inherit", textAlign: "center" }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: startDow === o.val ? "#CFEF32" : "#aaa" }}>{o.label}</div>
          </button>
        ))}
      </div>

      <button onClick={avvia} disabled={!canStart}
        style={{ ...btnPrimary, background: canStart ? "#CFEF32" : "#2A2A2E", color: canStart ? "#242428" : "#555", cursor: canStart ? "pointer" : "default" }}>
        Avvia Blocco Base — pianifica nel diario ▶
      </button>
      <button onClick={onClose} style={{ ...btnGhost, display: "block", width: "100%", textAlign: "center", marginTop: 2 }}>← Indietro</button>
    </div>
  );
}
