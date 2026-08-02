// ─── CIRCUITI FR SETUP ────────────────────────────────────────────────────────
// I circuiti di forza-resistenza come protocollo ibrido: blocco di 4 settimane,
// 3 sessioni/sett (G1/G3/G5) col cluster scelto + finisher Ab Triad.
// Il protocollo completo è di 7 blocchi: qui si sceglie da quale blocco partire.

import { useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { SospendiRiprendi } from "../components/SospendiRiprendi.jsx";
import { avanzamentoProtocollo, etichettaAvanzamento, TIPI_PROTOCOLLO } from "../lib/progressoProtocollo.js";
import { generaSessioniFr } from "../lib/scheduleKratos.js";
import { SE_BLOCCHI, SE_CLUSTERS } from "../data/se.js";
import { ClusterPicker } from "../components/ClusterPicker.jsx";

const FR = "#C084FC";
const btnPrimary = { width: "100%", background: FR, color: "#1a1024", border: "none", borderRadius: 12, padding: "14px", fontWeight: 800, fontSize: 15, cursor: "pointer", fontFamily: "inherit", marginTop: 4 };
const btnGhost = { background: "transparent", color: "#888", border: "none", padding: "11px 0", cursor: "pointer", fontSize: 13, fontWeight: 600, fontFamily: "inherit" };
const sectionLabel = { fontSize: 12, color: "#A1A1AA", marginBottom: 8, fontWeight: 600 };

// I cluster d'esempio con esercizi reali (il "misto" è solo una linea guida)
const FR_PRESETS = SE_CLUSTERS.filter(c => c.id !== "misto");

function FrGestione({ onClose }) {
  const { frState, setFrState, sessions, setSessions, setView } = useAppContext();
  const [conferma, setConferma] = useState(false);
  const oggi = new Date().toISOString().slice(0, 10);
  const diff = Math.floor((new Date(oggi + "T12:00:00") - new Date(frState.startDate + "T12:00:00")) / 86400000);
  const settimana = Math.min(Math.max(Math.floor(diff / 7) + 1, 1), 4);
  const avanz = avanzamentoProtocollo(sessions, { tipi: TIPI_PROTOCOLLO.fr, startDate: frState.startDate, tot: 4 });
  const pct = diff < 0 ? 0 : avanz.pct;

  const rimuovi = () => {
    setSessions(prev => {
      const next = { ...prev };
      Object.keys(next).forEach(k => {
        if (next[k]?.tipoHybrid === "fr" && k >= oggi) delete next[k];
      });
      return next;
    });
    setFrState(null);
    onClose();
  };

  return (
    <div>
      <div style={{ fontSize: 10, fontWeight: 800, color: "#71717A", textTransform: "uppercase", letterSpacing: 1, marginBottom: 14 }}>Protocollo attivo</div>
      <div style={{ background: "#141416", border: "1px solid #2A2A2E", borderRadius: 14, padding: "18px 18px" }}>
        <div style={{ fontSize: 18, fontWeight: 800, color: "#fff", marginBottom: 3 }}>Circuiti FR — Blocco {frState.blocco}</div>
        {diff < 0
          ? <div style={{ fontSize: 13, color: "#58A6FF" }}>Inizia il {frState.startDate}</div>
          : <div style={{ fontSize: 13, color: "#A1A1AA" }}>Settimana <span style={{ color: FR, fontWeight: 700 }}>{settimana}</span> di 4</div>}
        <div style={{ margin: "14px 0" }}>
          <div style={{ height: 4, background: "#242428", borderRadius: 2, overflow: "hidden" }}>
            <div style={{ width: `${pct}%`, height: "100%", background: FR, borderRadius: 2 }} />
          </div>
          <div style={{ fontSize: 10, color: "#5f5e5a", marginTop: 4 }}>{etichettaAvanzamento(avanz)}</div>
        </div>
        <div style={{ background: "#0d0d0f", borderRadius: 10, padding: "10px 12px", marginBottom: 14 }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: FR, letterSpacing: 0.7, marginBottom: 5 }}>CLUSTER</div>
          {(frState.cluster || []).map(e => <div key={e} style={{ fontSize: 11, color: "#bbb", marginBottom: 2 }}>{e}</div>)}
        </div>
        <button onClick={() => { setView("calendar"); onClose(); }}
          style={{ width: "100%", background: FR, color: "#1a1024", border: "none", borderRadius: 10, padding: "13px", fontWeight: 800, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
          Vai al diario
        </button>
      </div>
      <SospendiRiprendi state={frState} setState={setFrState} tipi={["fr"]} />
      <div style={{ marginTop: 16 }}>
        <button onClick={() => { if (conferma) rimuovi(); else setConferma(true); }}
          style={{ width: "100%", background: conferma ? "rgba(248,81,73,0.12)" : "transparent", border: conferma ? "1px solid rgba(248,81,73,0.4)" : "none", borderRadius: 10, color: conferma ? "#F85149" : "#555", fontSize: 12, fontWeight: conferma ? 700 : 400, cursor: "pointer", fontFamily: "inherit", padding: conferma ? "12px" : "8px" }}>
          {conferma ? "Confermi? Le sessioni future verranno rimosse (i log passati restano)" : "Rimuovi protocollo Circuiti FR"}
        </button>
      </div>
    </div>
  );
}

export function FrSetupView({ onClose }) {
  const { frState, setFrState, setSessions, setView } = useAppContext();
  const [blocco, setBlocco] = useState(1);
  const [clusterIdx, setClusterIdx] = useState(0);
  const [custom, setCustom] = useState([]);
  const [startDow, setStartDow] = useState(0);

  if (frState) return <FrGestione onClose={onClose} />;

  const isCustom = clusterIdx === -1;
  const cluster = isCustom ? custom : FR_PRESETS[clusterIdx].esercizi;
  const canStart = cluster.length >= 3 && cluster.length <= 8;
  const blk = SE_BLOCCHI.find(b => b.num === blocco) || SE_BLOCCHI[0];

  const avvia = () => {
    const today = new Date();
    const todayDow = (today.getDay() + 6) % 7;
    const daysUntil = (startDow - todayDow + 7) % 7;
    const startD = new Date(today);
    startD.setDate(startD.getDate() + daysUntil);
    const state = {
      tipo: "fr", blocco, cluster, startDate: startD.toISOString().slice(0, 10),
      durataSettimane: 4,
    };
    setSessions(prev => ({ ...prev, ...generaSessioniFr(state) }));
    setFrState(state);
    setView("calendar"); onClose();
  };

  return (
    <div>
      <div style={{ fontSize: 11, fontWeight: 700, color: FR, letterSpacing: 1, textTransform: "uppercase", marginBottom: 6 }}>Protocollo</div>
      <div style={{ fontSize: 26, fontWeight: 900, color: "#fff", letterSpacing: -0.5, marginBottom: 2 }}>CIRCUITI FR</div>
      <div style={{ fontSize: 13, color: "#71717A", marginBottom: 14, lineHeight: 1.5 }}>
        Forza-resistenza · 4 settimane · 3 giorni/sett
      </div>
      <div style={{ fontSize: 13, color: "#A1A1AA", marginBottom: 14, lineHeight: 1.6 }}>
        Scegli un cluster di 3-8 esercizi. Esegui tutte le ripetizioni del primo esercizio, passa al prossimo, usa meno riposo possibile tra gli esercizi (0-90 secondi). Dopo un circuito completo, riposa 2-5 minuti e ripeti. Riduci il riposo tra gli esercizi il più possibile — l'obiettivo è arrivare a zero. Se non riesci a completare tutte le ripetizioni, fai brevi pause (rest-pause): 2-3 reps, riposo, ripeti, finché non completi la serie. Usa circa il 15-30% del tuo 1RM per gli esercizi con bilanciere o manubri. Si tratta di un allenamento per la resistenza muscolare, non per la forza massima. Il protocollo completo è di 7 blocchi da 4 settimane — completa un blocco, poi riparti col successivo (più round o più reps).
      </div>

      <div style={sectionLabel}>Settimana tipo</div>
      <div style={{ background: "#0d0d0f", border: "1px solid #2A2A2E", borderRadius: 8, padding: "10px 14px", marginBottom: 14, fontSize: 11, color: "#71717A", lineHeight: 1.7, fontFamily: "monospace" }}>
        G1 circuito · G2 riposo · G3 circuito · G4 riposo · G5 circuito · G6-G7 riposo
      </div>

      <div style={sectionLabel}>Blocco (round × progressione reps)</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6, marginBottom: 8 }}>
        {SE_BLOCCHI.map(b => (
          <button key={b.num} onClick={() => setBlocco(b.num)}
            style={{ padding: "10px 0", borderRadius: 10, border: `1px solid ${blocco === b.num ? FR : "#3A3A40"}`, background: blocco === b.num ? "rgba(192,132,252,0.12)" : "#242428", color: blocco === b.num ? FR : "#aaa", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
            {b.num}
          </button>
        ))}
      </div>
      <div style={{ background: "#141416", borderRadius: 10, padding: "10px 14px", marginBottom: 14, fontSize: 12.5, color: "#ddd" }}>
        Blocco {blk.num}: <span style={{ color: FR, fontWeight: 700 }}>{blk.circuiti} round</span> · reps <span style={{ color: FR, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{blk.reps.join(" → ")}</span> nelle 4 settimane
        {blk.note && <div style={{ fontSize: 11, color: "#71717A", marginTop: 4, lineHeight: 1.5 }}>{blk.note}</div>}
      </div>

      <div style={sectionLabel}>Cluster (3-8 esercizi, stesso per tutto il blocco)</div>
      {FR_PRESETS.map((c, i) => (
        <button key={c.id} onClick={() => setClusterIdx(i)}
          style={{ display: "flex", gap: 12, padding: "11px 14px", marginBottom: 6, background: clusterIdx === i ? "rgba(192,132,252,0.08)" : "#1C1C1F", border: `2px solid ${clusterIdx === i ? FR : "#2A2A2E"}`, borderRadius: 12, cursor: "pointer", textAlign: "left", width: "100%", fontFamily: "inherit", boxSizing: "border-box", alignItems: "center" }}>
          <div style={{ width: 14, height: 14, borderRadius: "50%", flexShrink: 0, border: `2px solid ${clusterIdx === i ? FR : "#444"}`, background: clusterIdx === i ? FR : "transparent" }} />
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#ddd" }}>{c.nome}</div>
            <div style={{ fontSize: 11, color: "#71717A", lineHeight: 1.4, marginTop: 2 }}>{c.esercizi.join(" · ")}</div>
          </div>
        </button>
      ))}
      <button onClick={() => setClusterIdx(-1)}
        style={{ display: "flex", gap: 12, padding: "11px 14px", marginBottom: isCustom ? 6 : 12, background: isCustom ? "rgba(192,132,252,0.08)" : "#1C1C1F", border: `2px ${isCustom ? `solid ${FR}` : "dashed #3A3A40"}`, borderRadius: 12, cursor: "pointer", textAlign: "left", width: "100%", fontFamily: "inherit", boxSizing: "border-box", alignItems: "center" }}>
        <div style={{ width: 14, height: 14, borderRadius: "50%", flexShrink: 0, border: `2px solid ${isCustom ? FR : "#444"}`, background: isCustom ? FR : "transparent" }} />
        <div style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>Personalizzato <span style={{ fontWeight: 400, color: "#666", fontSize: 11 }}>(3-8 esercizi)</span></div>
      </button>

      {isCustom && (
        <ClusterPicker esercizi={custom} onChange={setCustom} maxEx={8} maxH={200} accent={FR} />
      )}

      <div style={{ background: "#0d0d0f", border: "1px solid #2A2A2E", borderRadius: 8, padding: "10px 14px", marginBottom: 14, marginTop: 8, fontSize: 12, color: "#71717A", lineHeight: 1.6 }}>
        <span style={{ color: "#A1A1AA", fontWeight: 600 }}>Esecuzione:</span> pausa 0-90'' tra gli esercizi, 2'-5' tra i circuiti — riduci i riposi verso zero. Finisher Ab Triad a fine sessione.
      </div>

      <div style={sectionLabel}>Inizio settimana (Giorno 1)</div>
      <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
        {[{ val: 0, label: "Lunedì" }, { val: 1, label: "Martedì" }].map(o => (
          <button key={o.val} onClick={() => setStartDow(o.val)}
            style={{ flex: 1, padding: "12px", borderRadius: 10, border: `1px solid ${startDow === o.val ? FR : "#3A3A40"}`, background: startDow === o.val ? "rgba(192,132,252,0.12)" : "#242428", cursor: "pointer", fontFamily: "inherit", textAlign: "center" }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: startDow === o.val ? FR : "#aaa" }}>{o.label}</div>
          </button>
        ))}
      </div>

      <button onClick={avvia} disabled={!canStart}
        style={{ ...btnPrimary, background: canStart ? FR : "#2A2A2E", color: canStart ? "#1a1024" : "#555", cursor: canStart ? "pointer" : "default" }}>
        Avvia Circuiti FR — pianifica nel diario ▶
      </button>
      <button onClick={onClose} style={{ ...btnGhost, display: "block", width: "100%", textAlign: "center", marginTop: 2 }}>← Indietro</button>
    </div>
  );
}
