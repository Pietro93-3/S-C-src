// ─── BLOCCO WORK CAPACITY SETUP ───────────────────────────────────────────────
// 3 settimane · modi WC / WC+PO / WC+FR. WC scelti dalla libreria (ruotati sui
// giorni), PO via schema Zeus, FR via circuito corpo libero.

import { useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { SospendiRiprendi } from "../components/SospendiRiprendi.jsx";
import { avanzamentoProtocollo, etichettaAvanzamento, TIPI_PROTOCOLLO } from "../lib/progressoProtocollo.js";
import { generaSessioniWorkCapacity } from "../lib/scheduleWorkCapacity.js";
import { PO_EXERCISES } from "../lib/scheduleSchema.js";
import { FIGHTER_PO_SESSIONI, FIGHTER_PO_SCHEMA } from "../data/fighter.js";
import { COND_WORKOUTS } from "../data/conditioning.js";
import { ClusterPicker } from "../components/ClusterPicker.jsx";

const card = { background: "#1C1C1F", borderRadius: 14, padding: 14, border: "1px solid #2A2A2E", marginBottom: 12 };
const btnPrimary = { width: "100%", background: "#CFEF32", color: "#242428", border: "none", borderRadius: 12, padding: "14px", fontWeight: 800, fontSize: 15, cursor: "pointer", fontFamily: "inherit", marginTop: 4 };
const btnGhost = { background: "transparent", color: "#888", border: "none", padding: "11px 0", cursor: "pointer", fontSize: 13, fontWeight: 600, fontFamily: "inherit" };
const inputStyle = { background: "#141416", border: "1px solid #3A3A40", borderRadius: 8, padding: "9px 11px", color: "#fff", fontSize: 14, fontFamily: "inherit", outline: "none" };
const sectionLabel = { fontSize: 12, color: "#A1A1AA", marginBottom: 8, fontWeight: 600 };

const CAT_LABEL = { wc: "Work Capacity (GC)", cai: "CAI — Alta intensità", cbi: "CBI — Bassa intensità" };
const byId = (id) => COND_WORKOUTS.find(w => w.id === id);

// Prefill esempi per modo (dagli esempi della specifica)
const PREFILL = {
  wc:    ["cai-19", "wc-2", "cai-4", "wc-4", "wc-6", "cai-19", "cai-22", "cai-27", "wc-11"],
  wc_po: ["cai-19", "cai-26", "cai-4", "cai-20", "cai-5", "wc-6", "cai-19", "cai-4"],
  wc_fr: ["cai-26", "cai-22"],
};

const MODI = [
  { id: "wc",    nome: "WC",       desc: "3 sessioni Work Capacity a settimana (G1/G3/G5)." },
  { id: "wc_po", nome: "WC + PO",  desc: "2 giorni Potenza (schema Zeus, G1/G4) + 3 giorni WC (G2/G5/G6)." },
  { id: "wc_fr", nome: "WC + FR",  desc: "2 giorni Forza Resistente (circuito, G1/G4) + 3 giorni WC (G2/G5/G6)." },
];

// Picker multiplo categorizzato dei workout di condizionamento
function CondPicker({ selected, onChange }) {
  const cats = ["wc", "cai", "cbi"];
  const toggle = (id) => onChange(selected.includes(id) ? selected.filter(x => x !== id) : [...selected, id]);
  return (
    <div style={{ ...card, marginBottom: 10 }}>
      <div style={{ fontSize: 10, fontWeight: 700, color: "#2DD4BF", textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 8 }}>
        Workout selezionati ({selected.length}) · ruotati sui giorni WC
      </div>
      <div style={{ maxHeight: 300, overflowY: "auto" }}>
        {cats.map(cat => {
          const list = COND_WORKOUTS.filter(w => w.categoria === cat);
          if (!list.length) return null;
          return (
            <div key={cat} style={{ marginBottom: 6 }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.5, padding: "4px 0", position: "sticky", top: 0, background: "#1C1C1F", zIndex: 1 }}>{CAT_LABEL[cat]}</div>
              {list.map(w => {
                const sel = selected.includes(w.id);
                return (
                  <button key={w.id} onClick={() => toggle(w.id)}
                    style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "7px 6px", background: sel ? "rgba(45,212,191,0.08)" : "transparent", border: "none", borderBottom: "1px solid #242428", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
                    <span style={{ width: 14, height: 14, borderRadius: 3, flexShrink: 0, border: `1.5px solid ${sel ? "#2DD4BF" : "#3A3A40"}`, background: sel ? "#2DD4BF" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, color: "#000", fontWeight: 900 }}>{sel ? "✓" : ""}</span>
                    <span style={{ fontSize: 12.5, color: sel ? "#2DD4BF" : "#ccc" }}>{w.nome}</span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function WCGestione({ onClose }) {
  const { wcBlockState, setWcBlockState, sessions, setSessions, setView } = useAppContext();
  const [conferma, setConferma] = useState(false);
  const modo = MODI.find(m => m.id === wcBlockState.mode);
  const oggi = new Date().toISOString().slice(0, 10);
  const diff = Math.floor((new Date(oggi + "T12:00:00") - new Date(wcBlockState.startDate + "T12:00:00")) / 86400000);
  const settimana = Math.min(Math.max(Math.floor(diff / 7) + 1, 1), 3);
  const avanz = avanzamentoProtocollo(sessions, { tipi: TIPI_PROTOCOLLO.wcblock, startDate: wcBlockState.startDate, tot: 3 });
  const pct = diff < 0 ? 0 : avanz.pct;

  const rimuovi = () => {
    setSessions(prev => {
      const next = { ...prev };
      Object.keys(next).forEach(k => { if (next[k]?.tipoHybrid === "wc_block" && k >= oggi) delete next[k]; });
      return next;
    });
    setWcBlockState(null);
    onClose();
  };

  return (
    <div>
      <div style={{ fontSize: 10, fontWeight: 800, color: "#71717A", textTransform: "uppercase", letterSpacing: 1, marginBottom: 14 }}>Protocollo attivo</div>
      <div style={{ background: "#141416", border: "1px solid #2A2A2E", borderRadius: 14, padding: "18px 18px" }}>
        <div style={{ fontSize: 18, fontWeight: 800, color: "#fff", marginBottom: 3 }}>Work Capacity · {modo?.nome}</div>
        {diff < 0
          ? <div style={{ fontSize: 13, color: "#58A6FF" }}>Inizia il {wcBlockState.startDate}</div>
          : <div style={{ fontSize: 13, color: "#A1A1AA" }}>Settimana <span style={{ color: "#CFEF32", fontWeight: 700 }}>{settimana}</span> di 3</div>}
        <div style={{ margin: "14px 0" }}>
          <div style={{ height: 4, background: "#242428", borderRadius: 2, overflow: "hidden" }}>
            <div style={{ width: `${pct}%`, height: "100%", background: "#CFEF32", borderRadius: 2 }} />
          </div>
          <div style={{ fontSize: 10, color: "#5f5e5a", marginTop: 4 }}>{etichettaAvanzamento(avanz)}</div>
        </div>
        <button onClick={() => { setView("calendar"); onClose(); }} style={{ width: "100%", background: "#CFEF32", color: "#1a1a00", border: "none", borderRadius: 10, padding: "13px", fontWeight: 800, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
          Vai al diario
        </button>
      </div>
      <SospendiRiprendi state={wcBlockState} setState={setWcBlockState} tipi={["wc_block"]} />
      <div style={{ marginTop: 16 }}>
        <button onClick={() => { if (conferma) rimuovi(); else setConferma(true); }}
          style={{ width: "100%", background: conferma ? "rgba(248,81,73,0.12)" : "transparent", border: conferma ? "1px solid rgba(248,81,73,0.4)" : "none", borderRadius: 10, color: conferma ? "#F85149" : "#555", fontSize: 12, fontWeight: conferma ? 700 : 400, cursor: "pointer", fontFamily: "inherit", padding: conferma ? "12px" : "8px" }}>
          {conferma ? "Confermi? Le sessioni future verranno rimosse (i log passati restano)" : "Rimuovi Blocco Work Capacity"}
        </button>
      </div>
    </div>
  );
}

export function WorkCapacitySetupView({ onClose }) {
  const { wcBlockState, setWcBlockState, setSessions, setView } = useAppContext();
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState("wc");
  const [wcIds, setWcIds] = useState(PREFILL.wc);
  const [frCluster, setFrCluster] = useState([]);
  const [riferimenti, setRiferimenti] = useState({});
  const [startDow, setStartDow] = useState(0);

  if (wcBlockState) return <WCGestione onClose={onClose} />;

  const setModo = (m) => { setMode(m); setWcIds(PREFILL[m]); };
  const isPO = mode === "wc_po";
  const isFR = mode === "wc_fr";

  const canProceed = wcIds.length >= 1 && (!isFR || frCluster.length >= 2);

  const avvia = () => {
    const refs = {};
    if (isPO) PO_EXERCISES.forEach(nome => { const v = Number(riferimenti[nome]); if (v > 0) refs[nome] = v; });

    const today = new Date();
    const todayDow = (today.getDay() + 6) % 7;
    const daysUntil = (startDow - todayDow + 7) % 7;
    const startD = new Date(today);
    startD.setDate(startD.getDate() + daysUntil);

    const state = {
      tipo: "wc_block", mode, wcIds, frCluster,
      riferimenti: refs, startDate: startD.toISOString().slice(0, 10), startDow,
      durataSettimane: 3,
    };
    setSessions(prev => ({ ...prev, ...generaSessioniWorkCapacity(state) }));
    setWcBlockState(state);
    setView("calendar"); onClose();
  };

  // ── Step 1: massimali PO ──
  if (step === 1) return (
    <div>
      <div style={{ fontSize: 20, fontWeight: 900, color: "#fff", marginBottom: 4 }}>Massimali PO</div>
      <div style={{ fontSize: 13, color: "#71717A", marginBottom: 4, lineHeight: 1.5 }}>1RM per calcolare i carichi delle sessioni di potenza.</div>
      <div style={{ fontSize: 12, color: "#555", marginBottom: 18 }}>Puoi lasciare vuoti: nel diario inserirai i kg a mano.</div>
      <div style={card}>
        {PO_EXERCISES.map(nome => (
          <div key={nome} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderBottom: "1px solid #1e1e22" }}>
            <span style={{ flex: 1, fontSize: 13, color: "#ddd" }}>{nome}</span>
            <input type="number" inputMode="decimal" value={riferimenti[nome] || ""}
              onChange={e => setRiferimenti(p => ({ ...p, [nome]: e.target.value }))}
              placeholder="—" style={{ ...inputStyle, width: 64, textAlign: "right" }} />
            <span style={{ fontSize: 12, color: "#555", width: 20 }}>kg</span>
          </div>
        ))}
      </div>
      <button onClick={avvia} style={btnPrimary}>Avvia Blocco WC — pianifica nel diario ▶</button>
      <button onClick={() => setStep(0)} style={{ ...btnGhost, display: "block", width: "100%", textAlign: "center", marginTop: 2 }}>← Indietro</button>
    </div>
  );

  // ── Step 0 ──
  return (
    <div>
      <div style={{ fontSize: 11, fontWeight: 700, color: "#CFEF32", letterSpacing: 1, textTransform: "uppercase", marginBottom: 6 }}>Protocollo</div>
      <div style={{ fontSize: 26, fontWeight: 900, color: "#fff", letterSpacing: -0.5, marginBottom: 2 }}>BLOCCO WORK CAPACITY</div>
      <div style={{ fontSize: 13, color: "#71717A", marginBottom: 16, lineHeight: 1.5 }}>Capacità di lavoro · 3 settimane · WC / WC+PO / WC+FR</div>

      <div style={sectionLabel}>Modo</div>
      {MODI.map(m => (
        <button key={m.id} onClick={() => setModo(m.id)}
          style={{ display: "flex", gap: 12, padding: "12px 14px", marginBottom: 8, background: mode === m.id ? "rgba(207,240,50,0.08)" : "#1C1C1F", border: `2px solid ${mode === m.id ? "#CFEF32" : "#2A2A2E"}`, borderRadius: 12, cursor: "pointer", textAlign: "left", width: "100%", fontFamily: "inherit", boxSizing: "border-box", alignItems: "flex-start" }}>
          <div style={{ width: 16, height: 16, borderRadius: "50%", marginTop: 2, flexShrink: 0, border: `2px solid ${mode === m.id ? "#CFEF32" : "#444"}`, background: mode === m.id ? "#CFEF32" : "transparent" }} />
          <div>
            <div style={{ fontSize: 14, fontWeight: 800, color: "#fff", marginBottom: 2 }}>{m.nome}</div>
            <div style={{ fontSize: 12, color: "#888", lineHeight: 1.4 }}>{m.desc}</div>
          </div>
        </button>
      ))}

      {isPO && (
        <div style={{ background: "#0d0d0f", border: "1px solid #2A2A2E", borderRadius: 8, padding: "10px 14px", margin: "6px 0 14px", fontSize: 11.5, color: "#71717A", lineHeight: 1.6 }}>
          Potenza (Zeus): {FIGHTER_PO_SESSIONI[0].label} G1 · {FIGHTER_PO_SESSIONI[1].label} G4 · progressione {FIGHTER_PO_SCHEMA.map(w => `${w.solo.serie}×${w.solo.reps}@${w.solo.perc}%`).join(" → ")}.
        </div>
      )}

      {isFR && (
        <div style={{ marginTop: 6, marginBottom: 8 }}>
          <div style={sectionLabel}>Circuito FR — esercizi corpo libero (2-5) · progressione 15→20→25 reps</div>
          <ClusterPicker esercizi={frCluster} onChange={setFrCluster} maxEx={5} maxH={180} />
        </div>
      )}

      <div style={{ ...sectionLabel, marginTop: 8 }}>Workout WC {isPO || isFR ? "(3/sett)" : "(3/sett)"} · scegli dalla libreria</div>
      <CondPicker selected={wcIds} onChange={setWcIds} />

      <div style={{ ...sectionLabel, marginTop: 8 }}>Inizio settimana (Giorno 1)</div>
      <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
        {[{ val: 0, label: "Lunedì" }, { val: 1, label: "Martedì" }].map(o => (
          <button key={o.val} onClick={() => setStartDow(o.val)}
            style={{ flex: 1, padding: "12px", borderRadius: 10, border: `1px solid ${startDow === o.val ? "#CFEF32" : "#3A3A40"}`, background: startDow === o.val ? "rgba(207,240,50,0.12)" : "#242428", cursor: "pointer", fontFamily: "inherit", textAlign: "center" }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: startDow === o.val ? "#CFEF32" : "#aaa" }}>{o.label}</div>
          </button>
        ))}
      </div>

      <button onClick={() => isPO ? setStep(1) : avvia()} disabled={!canProceed}
        style={{ ...btnPrimary, background: canProceed ? "#CFEF32" : "#2A2A2E", color: canProceed ? "#242428" : "#555", cursor: canProceed ? "pointer" : "default" }}>
        {isPO ? "Continua →" : "Avvia Blocco WC — pianifica nel diario ▶"}
      </button>
      <button onClick={onClose} style={{ ...btnGhost, display: "block", width: "100%", textAlign: "center", marginTop: 2 }}>← Indietro</button>
    </div>
  );
}
