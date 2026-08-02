// ─── KRATOS SETUP — Forza e condizionamento ──────────────────────────────────
// Wizard: template (base Titano + layout settimanale) → durata → giorno di
// partenza → pesi di riferimento (facoltativi). Genera forza + condizionamento.

import { useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { SospendiRiprendi } from "../components/SospendiRiprendi.jsx";
import { avanzamentoProtocollo, etichettaAvanzamento } from "../lib/progressoProtocollo.js";
import { generaSessioniKratos, KRATOS_TEMPLATES, ATLANTE_TEMPLATES, ARES_TEMPLATES, KRATOS_STRENGTH_EX } from "../lib/scheduleKratos.js";
import { CondSlotPicker } from "../components/CondSlotPicker.jsx";
import { COND_WORKOUTS } from "../data/conditioning.js";

const GIORNO_LBL = ["Giorno 1", "Giorno 2", "Giorno 3", "Giorno 4", "Giorno 5", "Giorno 6", "Giorno 7"];

const ALL_TPL = [...KRATOS_TEMPLATES, ...ATLANTE_TEMPLATES, ...ARES_TEMPLATES];

const PROTO_CFG = {
  kratos: {
    label: "KRATOS", nome: "Kratos",
    sub: "Forza e condizionamento · 6-12 settimane",
    intro: "Combina un blocco Titano con il condizionamento (CBI/CAI) distribuito nella settimana, anche come seconda sessione pomeridiana.",
    templates: KRATOS_TEMPLATES, defaultTpl: "t3_base",
  },
  ares: {
    label: "ARES", nome: "Ares",
    sub: "Forza · 6-12 settimane",
    intro: "Si utilizza con Titano 3 o 4 Standard. CBI per 90-150' a settimana (consigliati: LSS, Afterburner, VIR) e 1 CAI a settimana (consigliati: Hill Sprints, 4×8 Interval Run, 600M Resets, 400M Repeats).",
    templates: ARES_TEMPLATES, defaultTpl: "ares_t4",
  },
  atlante: {
    label: "ATLANTE", nome: "Atlante",
    sub: "Resistenza · 6-12 settimane",
    intro: "Si utilizza con Titano 2 Standard. CBI per 180-240'+ a settimana (ritmo conversazionale) e 1-2 CAI a settimana — suggeriti: Hill Sprints, 4×8 Interval Run, 400m Repeats, Norwegian 4×4, Peggy, Sildi.",
    templates: ATLANTE_TEMPLATES, defaultTpl: "atl_1",
  },
};

const card = { background: "#1C1C1F", borderRadius: 14, padding: 14, border: "1px solid #2A2A2E", marginBottom: 12 };
const btnPrimary = { width: "100%", background: "#CFEF32", color: "#242428", border: "none", borderRadius: 12, padding: "14px", fontWeight: 800, fontSize: 15, cursor: "pointer", fontFamily: "inherit", marginTop: 4 };
const btnGhost = { background: "transparent", color: "#888", border: "none", padding: "11px 0", cursor: "pointer", fontSize: 13, fontWeight: 600, fontFamily: "inherit" };
const inputStyle = { background: "#141416", border: "1px solid #3A3A40", borderRadius: 8, padding: "9px 11px", color: "#fff", fontSize: 14, fontFamily: "inherit", outline: "none" };
const sectionLabel = { fontSize: 12, color: "#A1A1AA", marginBottom: 8, fontWeight: 600 };

// tipoHybrid generati per ciascuna base (per la rimozione)
const BASE_TIPI = {
  t2: ["schema_fighter", "kratos_cond"],
  t3: ["operator", "operator_peak", "kratos_cond"],
  t4: ["zulu", "kratos_cond"],
};

function KratosGestione({ onClose, cfg, kratosState, setKratosState }) {
  const { sessions, setSessions, setView } = useAppContext();
  const [conferma, setConferma] = useState(false);
  const tpl = ALL_TPL.find(t => t.id === kratosState.templateId);
  const totSett = kratosState.durataSettimane || 6;
  const oggi = new Date().toISOString().slice(0, 10);
  const diff = Math.floor((new Date(oggi + "T12:00:00") - new Date(kratosState.startDate + "T12:00:00")) / 86400000);
  const settimana = Math.min(Math.max(Math.floor(diff / 7) + 1, 1), totSett);
  const avanz = avanzamentoProtocollo(sessions, {
    tipi: BASE_TIPI[tpl?.base] || ["kratos_cond"], startDate: kratosState.startDate, tot: totSett,
  });
  const pct = diff < 0 ? 0 : avanz.pct;

  const rimuovi = () => {
    const tipi = BASE_TIPI[tpl?.base] || ["kratos_cond"];
    setSessions(prev => {
      const next = { ...prev };
      Object.keys(next).forEach(k => {
        if (tipi.includes(next[k]?.tipoHybrid) && k >= oggi) delete next[k];
      });
      return next;
    });
    setKratosState(null);
    onClose();
  };

  return (
    <div>
      <div style={{ fontSize: 10, fontWeight: 800, color: "#71717A", textTransform: "uppercase", letterSpacing: 1, marginBottom: 14 }}>Protocollo attivo</div>
      <div style={{ background: "#141416", border: "1px solid #2A2A2E", borderRadius: 14, padding: "18px 18px" }}>
        <div style={{ fontSize: 18, fontWeight: 800, color: "#fff", marginBottom: 3 }}>{tpl?.nome || cfg.nome}</div>
        {diff < 0
          ? <div style={{ fontSize: 13, color: "#58A6FF" }}>Inizia il {kratosState.startDate}</div>
          : <div style={{ fontSize: 13, color: "#A1A1AA" }}>Settimana <span style={{ color: "#CFEF32", fontWeight: 700 }}>{settimana}</span> di {totSett}</div>}
        <div style={{ margin: "14px 0" }}>
          <div style={{ height: 4, background: "#242428", borderRadius: 2, overflow: "hidden" }}>
            <div style={{ width: `${pct}%`, height: "100%", background: "#CFEF32", borderRadius: 2 }} />
          </div>
          <div style={{ fontSize: 10, color: "#5f5e5a", marginTop: 4 }}>{etichettaAvanzamento(avanz)}</div>
        </div>
        {tpl && <div style={{ fontSize: 11.5, color: "#71717A", lineHeight: 1.7, marginBottom: 14 }}>{tpl.layout}</div>}
        <button onClick={() => { setView("calendar"); onClose(); }}
          style={{ width: "100%", background: "#CFEF32", color: "#1a1a00", border: "none", borderRadius: 10, padding: "13px", fontWeight: 800, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
          Vai al diario
        </button>
      </div>
      <SospendiRiprendi state={kratosState} setState={setKratosState} tipi={BASE_TIPI[tpl?.base] || ["kratos_cond"]} />
      <div style={{ marginTop: 16 }}>
        <button onClick={() => { if (conferma) rimuovi(); else setConferma(true); }}
          style={{ width: "100%", background: conferma ? "rgba(248,81,73,0.12)" : "transparent", border: conferma ? "1px solid rgba(248,81,73,0.4)" : "none", borderRadius: 10, color: conferma ? "#F85149" : "#555", fontSize: 12, fontWeight: conferma ? 700 : 400, cursor: "pointer", fontFamily: "inherit", padding: conferma ? "12px" : "8px" }}>
          {conferma ? "Confermi? Le sessioni future verranno rimosse (i log passati restano)" : `Rimuovi protocollo ${cfg.nome}`}
        </button>
      </div>
    </div>
  );
}

export function KratosSetupView({ onClose, proto = "kratos" }) {
  const ctx = useAppContext();
  const { setSessions, profile, setView } = ctx;
  const cfg = PROTO_CFG[proto];
  const protoState = proto === "atlante" ? ctx.atlanteState : proto === "ares" ? ctx.aresState : ctx.kratosState;
  const setProtoState = proto === "atlante" ? ctx.setAtlanteState : proto === "ares" ? ctx.setAresState : ctx.setKratosState;
  const [step, setStep] = useState(0);
  const [templateId, setTemplateId] = useState(cfg.defaultTpl);
  const [durata, setDurata] = useState(6);
  const [startDow, setStartDow] = useState(0);
  const [riferimenti, setRiferimenti] = useState({});
  const [condOverrides, setCondOverrides] = useState({});

  if (protoState) return <KratosGestione onClose={onClose} cfg={cfg} kratosState={protoState} setKratosState={setProtoState} />;

  const tpl = cfg.templates.find(t => t.id === templateId);

  const avvia = () => {
    const refs = {};
    (tpl.strengthEx || KRATOS_STRENGTH_EX[tpl.base]).forEach(nome => {
      const v = Number(riferimenti[nome]);
      if (v > 0) refs[nome] = v;
    });

    const today = new Date();
    const todayDow = (today.getDay() + 6) % 7;
    const daysUntil = (startDow - todayDow + 7) % 7;
    const startD = new Date(today);
    startD.setDate(startD.getDate() + daysUntil);
    const startDate = startD.toISOString().slice(0, 10);

    const state = {
      tipo: proto, templateId, durataSettimane: durata,
      riferimenti: refs, startDate, startDow, condOverrides,
      pesoCorporeo: Number(profile?.weight) || 0,
    };
    setSessions(prev => ({ ...prev, ...generaSessioniKratos(state) }));
    setProtoState(state);
    setView("calendar"); onClose();
  };

  // ── Step 0: template + durata ──
  if (step === 0) return (
    <div>
      <div style={{ fontSize: 11, fontWeight: 700, color: "#CFEF32", letterSpacing: 1, textTransform: "uppercase", marginBottom: 6 }}>Protocollo</div>
      <div style={{ fontSize: 26, fontWeight: 900, color: "#fff", letterSpacing: -0.5, marginBottom: 2 }}>{cfg.label}</div>
      <div style={{ fontSize: 13, color: "#71717A", marginBottom: 16, lineHeight: 1.5 }}>
        {cfg.sub}
      </div>
      <div style={{ fontSize: 13, color: "#A1A1AA", marginBottom: 16, lineHeight: 1.6 }}>
        {cfg.intro}
      </div>

      <div style={sectionLabel}>Template</div>
      {cfg.templates.map(t => (
        <button key={t.id} onClick={() => setTemplateId(t.id)}
          style={{ display: "block", width: "100%", textAlign: "left", padding: "13px 14px", marginBottom: 8, background: templateId === t.id ? "rgba(207,240,50,0.08)" : "#1C1C1F", border: `2px solid ${templateId === t.id ? "#CFEF32" : "#2A2A2E"}`, borderRadius: 12, cursor: "pointer", fontFamily: "inherit", boxSizing: "border-box" }}>
          <div style={{ fontSize: 14, fontWeight: 800, color: "#fff", marginBottom: 3 }}>{t.nome}</div>
          <div style={{ fontSize: 12, color: "#888", marginBottom: 5, lineHeight: 1.4 }}>{t.desc}</div>
          <div style={{ fontSize: 10.5, color: "#555", fontFamily: "monospace", lineHeight: 1.6 }}>{t.layout}</div>
        </button>
      ))}

      <div style={{ ...sectionLabel, marginTop: 14 }}>Durata</div>
      <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
        {[{ val: 6, label: "6 settimane", desc: "1 blocco Titano" }, { val: 12, label: "12 settimane", desc: "2 blocchi consecutivi" }].map(o => (
          <button key={o.val} onClick={() => setDurata(o.val)}
            style={{ flex: 1, padding: "12px", borderRadius: 10, border: `1px solid ${durata === o.val ? "#CFEF32" : "#3A3A40"}`, background: durata === o.val ? "rgba(207,240,50,0.12)" : "#242428", cursor: "pointer", fontFamily: "inherit", textAlign: "center" }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: durata === o.val ? "#CFEF32" : "#aaa" }}>{o.label}</div>
            <div style={{ fontSize: 11, color: "#71717A", marginTop: 2 }}>{o.desc}</div>
          </button>
        ))}
      </div>

      <div style={{ ...sectionLabel, marginTop: 14 }}>Sessioni di condizionamento</div>
      <div style={{ fontSize: 11.5, color: "#71717A", marginBottom: 10, lineHeight: 1.5 }}>
        Per ogni giorno resta il workout consigliato; puoi sostituirlo scegliendone un altro dalla libreria.
      </div>
      {tpl.cond.map(c => {
        const suggested = c.rotate ? c.rotate[0] : c.id;
        const isCai = (COND_WORKOUTS.find(w => w.id === suggested)?.categoria) === "cai";
        const rotNote = c.rotate && !condOverrides[String(c.off)]
          ? ` · ruota tra ${c.rotate.length} workout` : "";
        return (
          <CondSlotPicker
            key={c.off}
            label={`${GIORNO_LBL[c.off]}${c.dur ? ` · ${c.dur}` : ""}${c.sameDay ? " · 2ª sessione" : ""}${rotNote}`}
            cats={isCai ? ["cai", "cbi", "wc"] : ["cbi", "cai"]}
            suggested={suggested}
            value={condOverrides[String(c.off)] || null}
            onChange={(id) => setCondOverrides(p => {
              const n = { ...p };
              if (id) n[String(c.off)] = id; else delete n[String(c.off)];
              return n;
            })}
            suggestedLabel={c.rotate ? "consigliato (rotazione)" : "consigliato"}
          />
        );
      })}

      <div style={{ ...sectionLabel, marginTop: 14 }}>Inizio settimana (Giorno 1)</div>
      <div style={{ display: "flex", gap: 10, marginBottom: 6 }}>
        {[{ val: 0, label: "Lunedì" }, { val: 1, label: "Martedì" }].map(o => (
          <button key={o.val} onClick={() => setStartDow(o.val)}
            style={{ flex: 1, padding: "12px", borderRadius: 10, border: `1px solid ${startDow === o.val ? "#CFEF32" : "#3A3A40"}`, background: startDow === o.val ? "rgba(207,240,50,0.12)" : "#242428", cursor: "pointer", fontFamily: "inherit", textAlign: "center" }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: startDow === o.val ? "#CFEF32" : "#aaa" }}>{o.label}</div>
          </button>
        ))}
      </div>
      <div style={{ fontSize: 11.5, color: "#71717A", marginBottom: 16, lineHeight: 1.5 }}>
        I giorni del template seguono in ordine dal Giorno 1.
      </div>

      <button onClick={() => setStep(1)} style={btnPrimary}>Continua →</button>
      <button onClick={onClose} style={{ ...btnGhost, display: "block", width: "100%", textAlign: "center", marginTop: 2 }}>← Indietro</button>
    </div>
  );

  // ── Step 1: pesi di riferimento ──
  const esercizi = tpl.strengthEx || KRATOS_STRENGTH_EX[tpl.base];
  return (
    <div>
      <div style={{ fontSize: 20, fontWeight: 900, color: "#fff", marginBottom: 4 }}>Pesi di riferimento</div>
      <div style={{ fontSize: 13, color: "#71717A", marginBottom: 4, lineHeight: 1.5 }}>
        Il massimale (1RM) per calcolare i carichi del blocco {tpl.base === "t2" ? "Titano 2" : tpl.base === "t3" ? "Titano 3" : "Titano 4"}.
      </div>
      <div style={{ fontSize: 12, color: "#555", marginBottom: 18 }}>Puoi lasciare vuoti: nel diario inserirai i kg a mano. Per gli zavorrati usa il 1RM totale (corpo + zavorra).</div>

      <div style={card}>
        {esercizi.map(nome => (
          <div key={nome} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderBottom: "1px solid #1e1e22" }}>
            <span style={{ flex: 1, fontSize: 13, color: "#ddd" }}>{nome}</span>
            <input type="number" inputMode="decimal" value={riferimenti[nome] || ""}
              onChange={e => setRiferimenti(p => ({ ...p, [nome]: e.target.value }))}
              placeholder="—" style={{ ...inputStyle, width: 64, textAlign: "right" }} />
            <span style={{ fontSize: 12, color: "#555", width: 20 }}>kg</span>
          </div>
        ))}
      </div>

      <button onClick={avvia} style={btnPrimary}>Avvia {cfg.nome} — pianifica nel diario ▶</button>
      <button onClick={() => setStep(0)} style={{ ...btnGhost, display: "block", width: "100%", textAlign: "center", marginTop: 2 }}>← Indietro</button>
    </div>
  );
}
