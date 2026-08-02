// ─── SETUP SCHEMI FORZA (Titano 2 / Gladiator) ─────────────────────────────────
import { useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { SospendiRiprendi } from "../components/SospendiRiprendi.jsx";
import { avanzamentoProtocollo, etichettaAvanzamento } from "../lib/progressoProtocollo.js";
import {
  FIGHTER_CLUSTER_PREDEFINITI, FIGHTER_SCHEMA,
  FIGHTER_SCHEMA_ASC, FIGHTER_SCHEMA_DESC,
  FIGHTER_SCHEMA_3W, FIGHTER_SCHEMA_ASC_3W, FIGHTER_SCHEMA_DESC_3W,
  FIGHTER_FR_SCHEMA, FIGHTER_COMPL_SCHEMA,
  FIGHTER_PO_SESSIONI, FIGHTER_PO_SCHEMA,
} from "../data/fighter.js";
import { GLADIATOR_CLUSTER_PREDEFINITI, GLADIATOR_SCHEMA } from "../data/gladiator.js";
import { generaSessioniSchema } from "../lib/scheduleSchema.js";
import { COND_WORKOUTS } from "../data/conditioning.js";
import { ClusterPicker as ExercisePicker } from "../components/ClusterPicker.jsx";

const WC_GC_WORKOUTS = COND_WORKOUTS.filter(w => w.categoria === "wc");
const POWER_WORKOUTS = COND_WORKOUTS.filter(w => w.categoria === "power");

const GIORNI_NOMI = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"];

const card = { background: "#1C1C1F", borderRadius: 14, padding: 14, border: "1px solid #2A2A2E", marginBottom: 12 };
const btnPrimary = { width: "100%", background: "#CFEF32", color: "#242428", border: "none", borderRadius: 12, padding: "14px", fontWeight: 800, fontSize: 15, cursor: "pointer", fontFamily: "inherit", marginTop: 4 };
const btnGhost = { background: "transparent", color: "#888", border: "none", padding: "11px 0", cursor: "pointer", fontSize: 13, fontWeight: 600, fontFamily: "inherit" };
const inputStyle = { background: "#141416", border: "1px solid #3A3A40", borderRadius: 8, padding: "9px 11px", color: "#fff", fontSize: 14, fontFamily: "inherit", outline: "none" };

const fmtPres = (p) => {
  const serie = p.serie_min != null ? `${p.serie_min}–${p.serie_max}` : `${p.serie}`;
  return `${serie}×${p.reps} @${p.perc}%`;
};

const SERIE_MANIPOLAZIONI = [
  { id: "nessuna", label: "Nessuna", desc: "Serie flessibili 3–5 ogni settimana" },
  { id: "asc",     label: "Ascendenti", desc: "3 → 4 → 5 → 3 → 4 serie" },
  { id: "desc",    label: "Discendenti", desc: "5 → 4 → 3 → 5 → 4 serie" },
];

const FIGHTER_SCHEMAS = {
  nessuna: { full: FIGHTER_SCHEMA, short: FIGHTER_SCHEMA_3W },
  asc:     { full: FIGHTER_SCHEMA_ASC, short: FIGHTER_SCHEMA_ASC_3W },
  desc:    { full: FIGHTER_SCHEMA_DESC, short: FIGHTER_SCHEMA_DESC_3W },
};

const VARIANTI = [
  { id: "standard", label: "Standard", desc: "2 giorni di forza" },
  { id: "fr", label: "FR", desc: "+1 giorno forza resistente" },
  { id: "po", label: "PO", desc: "+1 giorno potenza" },
  { id: "wc", label: "WC", desc: "+1 giorno work capacity" },
];

// Tutti gli esercizi delle due sessioni Zeus (per il passo pesi)
const ZEUS_EXERCISES = (() => {
  const all = [];
  FIGHTER_PO_SESSIONI.forEach(s => s.esercizi.forEach(ex => {
    if (!all.includes(ex.nome)) all.push(ex.nome);
    if (ex.tipo === "pair" && !ex.pairBW && !all.includes(ex.pair)) all.push(ex.pair);
  }));
  return all;
})();

const SCHEMI_CFG = {
  zeus: {
    label: "Zeus",
    sub: "Potenza · 3 settimane · 2 giorni/sett",
    intro: "Aumento della potenza (PO-Power). La potenza deriva per il 95% dalla forza massima e solo per il 5% dalla velocità: non serve dedicarle troppo tempo di allenamento, un blocco breve e occasionale è ideale. Per migliorare insieme forza e potenza, il modello ideale è Titano 2/PO.",
    nota: "Power clean e Push press si eseguono da soli: esercizi di potenza dove esprimere la massima velocità. Nelle coppie: 1-2 reps @85% del 1RM, pausa 5', poi il pliometrico (es. 1-2 squat @85%, pausa 5', 3×5 jump squat). Progressione forzata: +2,5-5 kg in caso di più blocchi di potenza.",
    notaPesi: null,
    clusters: [],
    schema: null,
    numGiorni: 2,
    minEx: 0,
    maxEx: null,
    isZeus: true,
  },
  fighter: {
    label: "Titano 2",
    sub: "Forza · 2–3 giorni/sett · Standard / FR / PO / WC",
    intro: "Aumento e mantenimento della forza. 5 settimane di lavoro + 1 settimana di test. Può essere usato insieme ad altri sport.",
    nota: "Serie flessibili 3–5: con 3 esercizi puoi completare tutte e 5 le serie. La sesta settimana è dedicata al test dei massimali.",
    notaPesi: "Ritesta i massimali alla settimana 6.",
    clusters: FIGHTER_CLUSTER_PREDEFINITI,
    schema: FIGHTER_SCHEMA,
    numGiorni: 2,
    minEx: 2,
    maxEx: null,
    hasDurata: true,
    hasManipSerie: true,
    hasVarianti: true,
    clusterHint: "Scegli il cluster di esercizi da allenare in ogni sessione (min. 2)",
  },
  gladiator: {
    label: "Gladiator",
    sub: "Forza · 6 settimane · 3 sessioni/settimana · 2 esercizi",
    intro: "Schema specialistico ad alto volume, frequenza e intensità, per dare una scossa alla routine o spingere sollevamenti rimasti indietro. Uso temporaneo: non più di 1–2 blocchi consecutivi.",
    nota: "Evita altri sollevamenti pesanti col bilanciere oltre a quelli del Gladiator. Lavoro accessorio leggero (piegamenti, trazioni, addominali) e condizionamento sono ok, ma se compromettono il recupero riducili: i sollevamenti principali restano intoccabili.",
    notaPesi: null,
    clusters: GLADIATOR_CLUSTER_PREDEFINITI,
    schema: GLADIATOR_SCHEMA,
    numGiorni: 3,
    minEx: 2,
    maxEx: 2,
    clusterHint: "Solo 2 sollevamenti, di solito una combinazione spinta/tirata",
  },
};

// ─── Picker esercizi riutilizzabile ──────────────────────────────────────────

// ─── Tabella anteprima schema ────────────────────────────────────────────────

function SchemaTable({ schema }) {
  const numSess = schema[0].length;
  const uniforme = schema.every(w => w.every(p => fmtPres(p) === fmtPres(w[0])));
  return (
    <div style={{ background: "#141416", borderRadius: 10, overflow: "hidden", marginBottom: 16 }}>
      <div style={{ display: "grid", gridTemplateColumns: uniforme ? "56px 1fr" : `56px repeat(${numSess}, 1fr)`, borderBottom: "1px solid #2A2A2E" }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.6, padding: "8px 12px" }}>Sett.</div>
        {uniforme
          ? <div style={{ fontSize: 10, fontWeight: 700, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.6, padding: "8px 12px" }}>Ogni sessione</div>
          : Array.from({ length: numSess }, (_, i) => (
              <div key={i} style={{ fontSize: 10, fontWeight: 700, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.6, padding: "8px 6px", textAlign: "center" }}>G{i + 1}</div>
            ))}
      </div>
      {schema.map((w, wi) => (
        <div key={wi} style={{ display: "grid", gridTemplateColumns: uniforme ? "56px 1fr" : `56px repeat(${numSess}, 1fr)`, borderBottom: wi < schema.length - 1 ? "1px solid #1e1e22" : "none" }}>
          <div style={{ fontSize: 13, color: "#ddd", padding: "9px 12px" }}>{wi + 1}</div>
          {uniforme
            ? <div style={{ fontSize: 13, color: "#CFEF32", fontWeight: 700, padding: "9px 12px", fontVariantNumeric: "tabular-nums" }}>{fmtPres(w[0])}</div>
            : w.map((p, si) => (
                <div key={si} style={{ fontSize: 12, color: "#CFEF32", fontWeight: 700, padding: "9px 6px", textAlign: "center", fontVariantNumeric: "tabular-nums" }}>{fmtPres(p)}</div>
              ))}
        </div>
      ))}
    </div>
  );
}

// ─── Gestione protocollo attivo ───────────────────────────────────────────────

function SchemaGestione({ tipo, state, setState, onClose }) {
  const cfg = SCHEMI_CFG[tipo];
  const { sessions, setSessions, setView } = useAppContext();
  const [confermaRimuovi, setConfermaRimuovi] = useState(false);
  const tipoHybrid = tipo === "fighter" ? "schema_fighter" : tipo === "zeus" ? "schema_zeus" : "schema_gladiator";

  const { startDate, cluster = [], durataSettimane: totSett = 6, variante } = state;
  const displayLabel = variante && variante !== "standard" ? `${cfg.label}/${variante.toUpperCase()}` : cfg.label;
  const oggi = new Date().toISOString().slice(0, 10);
  const diffGiorni = Math.floor((new Date(oggi + "T12:00:00") - new Date(startDate + "T12:00:00")) / 86400000);
  const settimana = Math.min(Math.max(Math.floor(diffGiorni / 7) + 1, 1), totSett);
  const nonIniziato = diffGiorni < 0;
  const avanz = avanzamentoProtocollo(sessions, { tipi: [tipoHybrid], startDate, tot: totSett });
  const pct = nonIniziato ? 0 : avanz.pct;

  const rimuovi = () => {
    setSessions(prev => {
      const next = { ...prev };
      Object.keys(next).forEach(k => {
        if (next[k]?.tipoHybrid === tipoHybrid && k >= oggi) delete next[k];
      });
      return next;
    });
    setState(null);
    onClose();
  };

  return (
    <div>
      <div style={{ fontSize: 10, fontWeight: 800, color: "#71717A", textTransform: "uppercase", letterSpacing: 1, marginBottom: 14 }}>Protocollo attivo</div>
      <div style={{ background: "#141416", border: "1px solid #2A2A2E", borderRadius: 14, padding: "18px 18px" }}>
        <div style={{ fontSize: 18, fontWeight: 800, color: "#fff", marginBottom: 3 }}>{displayLabel}</div>
        {nonIniziato ? (
          <div style={{ fontSize: 13, color: "#58A6FF" }}>Inizia il {startDate}</div>
        ) : (
          <div style={{ fontSize: 13, color: "#A1A1AA" }}>
            Settimana <span style={{ color: "#CFEF32", fontWeight: 700 }}>{settimana}</span> di {totSett}
          </div>
        )}
        <div style={{ margin: "14px 0" }}>
          <div style={{ height: 4, background: "#242428", borderRadius: 2, overflow: "hidden" }}>
            <div style={{ width: `${pct}%`, height: "100%", background: "#CFEF32", borderRadius: 2 }} />
          </div>
          <div style={{ fontSize: 10, color: "#5f5e5a", marginTop: 4 }}>{etichettaAvanzamento(avanz)}</div>
        </div>
        {cluster.length > 0 && (
          <div style={{ background: "#0d0d0f", borderRadius: 10, padding: "10px 12px", marginBottom: 14 }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: "#CFEF32", letterSpacing: 0.7, marginBottom: 5 }}>CLUSTER</div>
            {cluster.map(e => <div key={e} style={{ fontSize: 11, color: "#bbb", marginBottom: 2 }}>{e}</div>)}
          </div>
        )}
        {variante === "fr" && state.frCluster?.length > 0 && (
          <div style={{ background: "#0d0d0f", borderRadius: 10, padding: "10px 12px", marginBottom: 14 }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: "#58A6FF", letterSpacing: 0.7, marginBottom: 5 }}>FR — 3° GIORNO</div>
            {state.frCluster.map(e => <div key={e} style={{ fontSize: 11, color: "#bbb", marginBottom: 2 }}>{e}</div>)}
          </div>
        )}
        <button onClick={() => { setView("calendar"); onClose(); }}
          style={{ width: "100%", background: "#CFEF32", color: "#1a1a00", border: "none", borderRadius: 10, padding: "13px", fontWeight: 800, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
          Vai al diario
        </button>
      </div>
      <SospendiRiprendi state={state} setState={setState} tipi={[tipoHybrid]} />
      <div style={{ marginTop: 16 }}>
        <button onClick={() => { if (confermaRimuovi) rimuovi(); else setConfermaRimuovi(true); }}
          style={{ width: "100%", background: confermaRimuovi ? "rgba(248,81,73,0.12)" : "transparent", border: confermaRimuovi ? "1px solid rgba(248,81,73,0.4)" : "none", borderRadius: 10, color: confermaRimuovi ? "#F85149" : "#555", fontSize: 12, fontWeight: confermaRimuovi ? 700 : 400, cursor: "pointer", fontFamily: "inherit", padding: confermaRimuovi ? "12px" : "8px" }}>
          {confermaRimuovi ? "Confermi? Le sessioni future verranno rimosse (i log passati restano)" : `Rimuovi protocollo ${displayLabel}`}
        </button>
      </div>
    </div>
  );
}

// ─── Container ────────────────────────────────────────────────────────────────

export function SchemaSetupView({ tipo, onClose }) {
  const cfg = SCHEMI_CFG[tipo];
  const {
    setSessions, setView,
    fighterState, setFighterState,
    gladiatorState, setGladiatorState,
    zeusState, setZeusState,
  } = useAppContext();
  const state = tipo === "fighter" ? fighterState : tipo === "zeus" ? zeusState : gladiatorState;
  const setState = tipo === "fighter" ? setFighterState : tipo === "zeus" ? setZeusState : setGladiatorState;

  const [step, setStep] = useState(0);
  const [variante, setVariante] = useState("standard");
  const [durata, setDurata] = useState(6);
  const [manipSerie, setManipSerie] = useState("nessuna");
  // Main T2 cluster
  const [clusterId, setClusterId] = useState(null);
  const [esercizi, setEsercizi] = useState([]);
  // FR
  const [frCluster, setFrCluster] = useState([]);
  const [complA, setComplA] = useState([]);
  const [complB, setComplB] = useState([]);
  // PO
  const [poMode, setPoMode] = useState("preset");
  const [poPresetIdx, setPoPresetIdx] = useState(0);
  const [poCustom, setPoCustom] = useState([]);
  const [poWorkoutIds, setPoWorkoutIds] = useState([]);
  // WC
  const [wcMode, setWcMode] = useState("gc");
  const [wcGcIds, setWcGcIds] = useState([]);
  const [wcCluster, setWcCluster] = useState([]);
  // Common
  const [giorni, setGiorni] = useState([]);
  const [riferimenti, setRiferimenti] = useState({});

  if (state) return <SchemaGestione tipo={tipo} state={state} setState={setState} onClose={onClose} />;

  const isVariant = variante !== "standard";
  const numGiorni = isVariant ? 3 : cfg.numGiorni;

  const selectPreset = (c) => { setClusterId(c.id); setEsercizi(c.esercizi); };
  const selectCustom = () => { if (clusterId !== "custom") { setClusterId("custom"); setEsercizi([]); } };

  const toggleGiorno = (i) => {
    setGiorni(prev => prev.includes(i) ? prev.filter(g => g !== i) : [...prev, i].sort((a, b) => a - b));
  };

  const getActiveSchema = () => {
    if (!cfg.hasManipSerie) return cfg.schema;
    const variant = FIGHTER_SCHEMAS[manipSerie] || FIGHTER_SCHEMAS.nessuna;
    return durata === 3 ? variant.short : variant.full;
  };

  const getAllExercises = () => {
    if (cfg.isZeus) return [...ZEUS_EXERCISES];
    const all = [...esercizi];
    if (variante === "fr") {
      [...complA, ...complB].forEach(n => { if (!all.includes(n)) all.push(n); });
    }
    if (variante === "po") {
      if (poMode === "preset") {
        // Solo la sessione scelta: è quella che si usa per tutto il blocco
        (FIGHTER_PO_SESSIONI[poPresetIdx] || FIGHTER_PO_SESSIONI[0]).esercizi.forEach(ex => {
          if (!all.includes(ex.nome)) all.push(ex.nome);
          if (ex.tipo === "pair" && !ex.pairBW && !all.includes(ex.pair)) all.push(ex.pair);
        });
      } else if (poMode === "custom") {
        poCustom.forEach(n => { if (!all.includes(n)) all.push(n); });
      }
      // poMode "library": i workout Power non usano i 1RM del cluster
    }
    if (variante === "wc" && wcMode === "custom") {
      wcCluster.forEach(n => { if (!all.includes(n)) all.push(n); });
    }
    return all;
  };

  const avvia = () => {
    const allEx = getAllExercises();
    const refs = {};
    allEx.forEach(nome => { const v = Number(riferimenti[nome]); if (v > 0) refs[nome] = v; });

    const today = new Date();
    const todayDow = (today.getDay() + 6) % 7;
    const sorted = [...giorni].sort((a, b) => a - b);
    const daysUntil = (sorted[0] - todayDow + 7) % 7;
    const startD = new Date(today);
    startD.setDate(startD.getDate() + daysUntil);
    const startDate = startD.toISOString().slice(0, 10);

    const durataSettimane = cfg.isZeus ? 3 : cfg.hasDurata ? durata : 6;
    const schemaOverride = cfg.hasManipSerie ? getActiveSchema() : null;

    const newState = {
      tipo, variante,
      cluster: esercizi, riferimenti: refs,
      giorni, startDate, durataSettimane,
      ...(schemaOverride ? { schemaOverride } : {}),
      ...(variante === "fr" ? { frCluster, complA, complB } : {}),
      ...(variante === "po" ? {
        poMode, poPresetIdx,
        ...(poMode === "custom" ? { poCustom } : {}),
        ...(poMode === "library" ? { poWorkoutIds } : {}),
      } : {}),
      ...(variante === "wc" ? { wcMode, ...(wcMode === "gc" ? { wcGcIds } : { wcCluster }) } : {}),
    };

    setSessions(prev => ({ ...prev, ...generaSessioniSchema(newState) }));
    setState(newState);
    setView("calendar"); onClose();
  };

  const canProceedCluster = clusterId && esercizi.length >= cfg.minEx && (!cfg.maxEx || esercizi.length <= cfg.maxEx);

  const canProceedStep2 =
    variante === "fr" ? frCluster.length >= 2 && complA.length >= 1 && complB.length >= 1 :
    variante === "po" ? (poMode === "preset" || (poMode === "library" ? poWorkoutIds.length >= 1 : poCustom.length >= 1)) :
    variante === "wc" ? (wcMode === "gc" ? wcGcIds.length >= 1 : wcCluster.length >= 1) :
    false;

  const previewSchema = cfg.hasManipSerie ? getActiveSchema() : cfg.schema;
  const nextFromCluster = () => setStep(isVariant ? 2 : 3);
  const backFromGiorni = () => setStep(cfg.isZeus ? 0 : isVariant ? 2 : 1);

  // ── Step 0: intro + variante + schema ──
  if (step === 0) return (
    <div>
      <div style={{ fontSize: 11, fontWeight: 700, color: "#CFEF32", letterSpacing: 1, textTransform: "uppercase", marginBottom: 6 }}>Protocollo</div>
      <div style={{ fontSize: 26, fontWeight: 900, color: "#fff", letterSpacing: -0.5, marginBottom: 2 }}>{cfg.label.toUpperCase()}</div>
      <div style={{ fontSize: 13, color: "#71717A", marginBottom: 16, lineHeight: 1.5 }}>{cfg.sub}</div>
      <div style={{ fontSize: 13, color: "#A1A1AA", marginBottom: 16, lineHeight: 1.6 }}>{cfg.intro}</div>

      {cfg.hasVarianti && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, color: "#A1A1AA", marginBottom: 8, fontWeight: 600 }}>Variante</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {VARIANTI.map(v => (
              <button key={v.id} onClick={() => { setVariante(v.id); setGiorni([]); }}
                style={{ padding: "10px", borderRadius: 10, border: `1px solid ${variante === v.id ? "#CFEF32" : "#3A3A40"}`, background: variante === v.id ? "rgba(207,240,50,0.12)" : "#242428", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: variante === v.id ? "#CFEF32" : "#aaa" }}>{v.label}</div>
                <div style={{ fontSize: 10, color: "#71717A", marginTop: 2, lineHeight: 1.3 }}>{v.desc}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {cfg.hasDurata && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, color: "#A1A1AA", marginBottom: 8, fontWeight: 600 }}>Durata del programma</div>
          <div style={{ display: "flex", gap: 10 }}>
            {[{ val: 6, label: "6 settimane", desc: "5 + 1 test" }, { val: 3, label: "3 settimane", desc: "Ciclo breve" }].map(opt => (
              <button key={opt.val} onClick={() => setDurata(opt.val)}
                style={{ flex: 1, padding: "12px", borderRadius: 10, border: `1px solid ${durata === opt.val ? "#CFEF32" : "#3A3A40"}`, background: durata === opt.val ? "rgba(207,240,50,0.12)" : "#242428", cursor: "pointer", fontFamily: "inherit", textAlign: "center" }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: durata === opt.val ? "#CFEF32" : "#aaa" }}>{opt.label}</div>
                <div style={{ fontSize: 11, color: "#71717A", marginTop: 2 }}>{opt.desc}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {cfg.hasManipSerie && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, color: "#A1A1AA", marginBottom: 8, fontWeight: 600 }}>Manipolazione delle serie <span style={{ fontWeight: 400, color: "#71717A" }}>(facoltativa)</span></div>
          <div style={{ display: "flex", gap: 8 }}>
            {SERIE_MANIPOLAZIONI.map(m => (
              <button key={m.id} onClick={() => setManipSerie(m.id)}
                style={{ flex: 1, padding: "10px 6px", borderRadius: 10, border: `1px solid ${manipSerie === m.id ? "#CFEF32" : "#3A3A40"}`, background: manipSerie === m.id ? "rgba(207,240,50,0.12)" : "#242428", cursor: "pointer", fontFamily: "inherit", textAlign: "center" }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: manipSerie === m.id ? "#CFEF32" : "#aaa" }}>{m.label}</div>
                <div style={{ fontSize: 10, color: "#71717A", marginTop: 2, lineHeight: 1.3 }}>{m.desc}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {cfg.isZeus ? (
        <>
          <div style={{ fontSize: 12, color: "#A1A1AA", marginBottom: 8, fontWeight: 600 }}>Sessioni · Giorno 1 e Giorno 4</div>
          <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
            {FIGHTER_PO_SESSIONI.map((s, i) => (
              <div key={i} style={{ flex: 1, ...card, marginBottom: 0 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#F0883E", marginBottom: 6 }}>{s.label}</div>
                {s.esercizi.map(ex => (
                  <div key={ex.nome + (ex.pair || "")} style={{ fontSize: 12, color: "#ccc", marginBottom: 3, lineHeight: 1.4 }}>
                    {ex.tipo === "solo"
                      ? <span>{ex.nome} <span style={{ color: "#71717A" }}>(solo)</span></span>
                      : <span>{ex.nome} + {ex.pair}</span>}
                  </div>
                ))}
              </div>
            ))}
          </div>
          <div style={{ fontSize: 12, color: "#A1A1AA", marginBottom: 8, fontWeight: 600 }}>Progressione · serie × reps @ % 1RM</div>
          <div style={{ background: "#141416", borderRadius: 10, overflow: "hidden", marginBottom: 16 }}>
            <div style={{ display: "grid", gridTemplateColumns: "56px 1fr 1fr", borderBottom: "1px solid #2A2A2E" }}>
              {["Sett.", "Solo", "Coppie"].map(h => (
                <div key={h} style={{ fontSize: 10, fontWeight: 700, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.6, padding: "8px 12px" }}>{h}</div>
              ))}
            </div>
            {FIGHTER_PO_SCHEMA.map((w, i) => (
              <div key={i} style={{ display: "grid", gridTemplateColumns: "56px 1fr 1fr", borderBottom: i < 2 ? "1px solid #1e1e22" : "none" }}>
                <div style={{ fontSize: 13, color: "#ddd", padding: "9px 12px" }}>{i + 1}</div>
                <div style={{ fontSize: 12, color: "#F0883E", fontWeight: 700, padding: "9px 12px", fontVariantNumeric: "tabular-nums" }}>{w.solo.serie}×{w.solo.reps} @{w.solo.perc}%</div>
                <div style={{ fontSize: 12, color: "#F0883E", fontWeight: 700, padding: "9px 12px", fontVariantNumeric: "tabular-nums" }}>1-2@{w.mainPerc}% + {w.pair.serie}×{w.pair.reps}</div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <div style={{ fontSize: 12, color: "#A1A1AA", marginBottom: 8, fontWeight: 600 }}>Progressione · serie × reps @ % 1RM</div>
          <SchemaTable schema={previewSchema} />
        </>
      )}

      <div style={{ background: "#0d0d0f", border: "1px solid #2A2A2E", borderRadius: 8, padding: "10px 14px", marginBottom: 10, fontSize: 12, color: "#71717A", lineHeight: 1.6 }}>{cfg.nota}</div>

      {cfg.hasManipSerie && (
        <div style={{ background: "#0d0d0f", border: "1px solid #2A2A2E", borderRadius: 8, padding: "10px 14px", marginBottom: 16, fontSize: 12, color: "#71717A", lineHeight: 1.6 }}>
          <span style={{ color: "#A1A1AA", fontWeight: 600 }}>Esecuzione:</span> Riposo 2'–5' o più tra le serie. Gli esercizi possono essere eseguiti uno alla volta, in circuito o a coppie.
          <br /><span style={{ color: "#A1A1AA", fontWeight: 600 }}>Progressione:</span> Ogni 3–6 settimane aggiungi 2,5–5 kg al tuo 1RM e ricalcola i carichi.
        </div>
      )}

      <button onClick={() => setStep(cfg.isZeus ? 3 : 1)} style={btnPrimary}>Continua →</button>
      <button onClick={onClose} style={{ ...btnGhost, display: "block", width: "100%", textAlign: "center", marginTop: 2 }}>← Indietro</button>
    </div>
  );

  // ── Step 1: cluster T2 ──
  if (step === 1) return (
    <div>
      <div style={{ fontSize: 20, fontWeight: 900, color: "#fff", marginBottom: 4 }}>Cluster esercizi</div>
      <div style={{ fontSize: 13, color: "#71717A", marginBottom: 20, lineHeight: 1.5 }}>{cfg.clusterHint}</div>

      {cfg.clusters.map(c => (
        <button key={c.id} onClick={() => selectPreset(c)}
          style={{ display: "flex", gap: 12, padding: "12px 14px", marginBottom: 8, background: clusterId === c.id ? "rgba(207,240,50,0.08)" : "#1C1C1F", border: `2px solid ${clusterId === c.id ? "#CFEF32" : "#2A2A2E"}`, borderRadius: 12, cursor: "pointer", textAlign: "left", width: "100%", fontFamily: "inherit", boxSizing: "border-box", alignItems: "flex-start" }}>
          <div style={{ width: 16, height: 16, borderRadius: "50%", marginTop: 3, flexShrink: 0, border: `2px solid ${clusterId === c.id ? "#CFEF32" : "#444"}`, background: clusterId === c.id ? "#CFEF32" : "transparent" }} />
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#fff", marginBottom: 2, lineHeight: 1.5 }}>{c.esercizi.join(" / ")}</div>
            {c.tag && <div style={{ fontSize: 10, color: "#3FB950", fontWeight: 600 }}>{c.tag}</div>}
          </div>
        </button>
      ))}

      <button onClick={selectCustom}
        style={{ display: "flex", gap: 12, padding: "12px 14px", marginBottom: clusterId === "custom" ? 6 : 18, background: clusterId === "custom" ? "rgba(207,240,50,0.08)" : "#1C1C1F", border: `2px ${clusterId === "custom" ? "solid #CFEF32" : "dashed #3A3A40"}`, borderRadius: 12, cursor: "pointer", textAlign: "left", width: "100%", fontFamily: "inherit", boxSizing: "border-box", alignItems: "center" }}>
        <div style={{ width: 16, height: 16, borderRadius: "50%", flexShrink: 0, border: `2px solid ${clusterId === "custom" ? "#CFEF32" : "#444"}`, background: clusterId === "custom" ? "#CFEF32" : "transparent" }} />
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>Personalizzato</div>
          <div style={{ fontSize: 11, color: "#666" }}>Crea il tuo cluster{cfg.maxEx ? ` (${cfg.maxEx} esercizi)` : ""}</div>
        </div>
      </button>

      {clusterId === "custom" && (
        <ExercisePicker esercizi={esercizi} onChange={setEsercizi} maxEx={cfg.maxEx} maxH={260} />
      )}

      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <button onClick={() => setStep(0)} style={{ ...btnGhost, flexShrink: 0 }}>← Indietro</button>
        <button onClick={nextFromCluster} disabled={!canProceedCluster}
          style={{ flex: 1, background: canProceedCluster ? "#CFEF32" : "#2A2A2E", color: canProceedCluster ? "#242428" : "#555", border: "none", borderRadius: 12, padding: "13px", fontWeight: 800, fontSize: 14, cursor: canProceedCluster ? "pointer" : "default", fontFamily: "inherit" }}>
          Avanti →
        </button>
      </div>
    </div>
  );

  // ── Step 2: terzo giorno (solo varianti) ──
  if (step === 2) {
    const varLabel = variante === "fr" ? "Forza Resistente" : variante === "po" ? "Potenza" : "Work Capacity";
    return (
      <div>
        <div style={{ fontSize: 20, fontWeight: 900, color: "#fff", marginBottom: 4 }}>{varLabel} — 3° giorno</div>

        {variante === "fr" && (
          <>
            <div style={{ fontSize: 13, color: "#71717A", marginBottom: 14, lineHeight: 1.5 }}>
              Esercizi a corpo libero o con zavorra leggera. Progressione reps nel blocco.
            </div>
            <div style={{ background: "#141416", borderRadius: 10, overflow: "hidden", marginBottom: 14 }}>
              <div style={{ display: "grid", gridTemplateColumns: "56px 1fr", borderBottom: "1px solid #2A2A2E" }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.6, padding: "8px 12px" }}>Sett.</div>
                <div style={{ fontSize: 10, fontWeight: 700, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.6, padding: "8px 12px" }}>FR</div>
              </div>
              {FIGHTER_FR_SCHEMA.slice(0, durata).map((w, i) => (
                <div key={i} style={{ display: "grid", gridTemplateColumns: "56px 1fr", borderBottom: i < durata - 1 ? "1px solid #1e1e22" : "none" }}>
                  <div style={{ fontSize: 13, color: "#ddd", padding: "9px 12px" }}>{i + 1}</div>
                  <div style={{ fontSize: 13, color: "#58A6FF", fontWeight: 700, padding: "9px 12px", fontVariantNumeric: "tabular-nums" }}>{w.serie_min}–{w.serie_max}×{w.reps}</div>
                </div>
              ))}
            </div>

            <div style={{ fontSize: 12, color: "#A1A1AA", marginBottom: 6, fontWeight: 600 }}>Esercizi FR (min. 2)</div>
            <ExercisePicker esercizi={frCluster} onChange={setFrCluster} maxH={180} />

            <div style={{ fontSize: 12, color: "#A1A1AA", marginBottom: 6, marginTop: 14, fontWeight: 600 }}>
              Complementari <span style={{ fontWeight: 400, color: "#71717A" }}>(eseguiti nei giorni Titano 2)</span>
            </div>
            <div style={{ background: "#0d0d0f", border: "1px solid #2A2A2E", borderRadius: 8, padding: "8px 12px", marginBottom: 10, fontSize: 11, color: "#71717A", lineHeight: 1.5 }}>
              3–5×8–10 @65% → 70% → 75% (ciclo 3 sett.)
            </div>

            <div style={{ fontSize: 11, color: "#888", marginBottom: 4, fontWeight: 600 }}>Gruppo A</div>
            <ExercisePicker esercizi={complA} onChange={setComplA} maxEx={2} maxH={150} />

            <div style={{ fontSize: 11, color: "#888", marginBottom: 4, marginTop: 8, fontWeight: 600 }}>Gruppo B</div>
            <ExercisePicker esercizi={complB} onChange={setComplB} maxEx={2} maxH={150} />

            <div style={{ background: "#0d0d0f", border: "1px solid #2A2A2E", borderRadius: 8, padding: "10px 14px", marginBottom: 14, marginTop: 12, fontSize: 12, color: "#71717A", lineHeight: 1.6 }}>
              <span style={{ color: "#A1A1AA", fontWeight: 600 }}>1RM con zavorra:</span> includi il peso corporeo (es. 81 kg + 27 kg zavorra = 109 kg 1RM).
              <br /><span style={{ color: "#A1A1AA", fontWeight: 600 }}>MR (Max Reps):</span> totale reps a corpo libero. Usa % di MR quando il carico ≤ peso corporeo.
            </div>
          </>
        )}

        {variante === "po" && (
          <>
            <div style={{ fontSize: 13, color: "#71717A", marginBottom: 14, lineHeight: 1.5 }}>
              La potenza deriva per il 95% dalla forza massima. Un blocco breve e occasionale è ideale.
            </div>
            <div style={{ background: "#141416", borderRadius: 10, overflow: "hidden", marginBottom: 14 }}>
              <div style={{ display: "grid", gridTemplateColumns: "56px 1fr 1fr", borderBottom: "1px solid #2A2A2E" }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.6, padding: "8px 12px" }}>Sett.</div>
                <div style={{ fontSize: 10, fontWeight: 700, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.6, padding: "8px 12px" }}>Solo</div>
                <div style={{ fontSize: 10, fontWeight: 700, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.6, padding: "8px 12px" }}>Coppie</div>
              </div>
              {FIGHTER_PO_SCHEMA.map((w, i) => (
                <div key={i} style={{ display: "grid", gridTemplateColumns: "56px 1fr 1fr", borderBottom: i < 2 ? "1px solid #1e1e22" : "none" }}>
                  <div style={{ fontSize: 13, color: "#ddd", padding: "9px 12px" }}>{i + 1}</div>
                  <div style={{ fontSize: 12, color: "#F0883E", fontWeight: 700, padding: "9px 12px", fontVariantNumeric: "tabular-nums" }}>{w.solo.serie}×{w.solo.reps} @{w.solo.perc}%</div>
                  <div style={{ fontSize: 12, color: "#F0883E", fontWeight: 700, padding: "9px 12px", fontVariantNumeric: "tabular-nums" }}>1-2@{w.mainPerc}% + {w.pair.serie}×{w.pair.reps}</div>
                </div>
              ))}
            </div>

            <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
              {[{ id: "preset", label: "Preset" }, { id: "library", label: "Libreria Power" }, { id: "custom", label: "Personalizzato" }].map(m => (
                <button key={m.id} onClick={() => setPoMode(m.id)}
                  style={{ flex: 1, padding: "10px 4px", borderRadius: 10, border: `1px solid ${poMode === m.id ? "#CFEF32" : "#3A3A40"}`, background: poMode === m.id ? "rgba(207,240,50,0.12)" : "#242428", cursor: "pointer", fontFamily: "inherit", textAlign: "center" }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: poMode === m.id ? "#CFEF32" : "#aaa" }}>{m.label}</div>
                </button>
              ))}
            </div>

            {poMode === "library" && (
              <div style={{ ...card, marginBottom: 10 }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: "#F0883E", textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 8 }}>
                  Workout Power ({poWorkoutIds.length} selezionati) · ruotano settimana per settimana
                </div>
                <div style={{ maxHeight: 240, overflowY: "auto" }}>
                  {POWER_WORKOUTS.map(w => {
                    const sel = poWorkoutIds.includes(w.id);
                    return (
                      <button key={w.id} onClick={() => setPoWorkoutIds(p => sel ? p.filter(x => x !== w.id) : [...p, w.id])}
                        style={{ display: "flex", alignItems: "flex-start", gap: 8, width: "100%", padding: "7px 6px", background: sel ? "rgba(240,136,62,0.08)" : "transparent", border: "none", borderBottom: "1px solid #242428", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
                        <span style={{ width: 14, height: 14, borderRadius: 3, flexShrink: 0, marginTop: 2, border: `1.5px solid ${sel ? "#F0883E" : "#3A3A40"}`, background: sel ? "#F0883E" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, color: "#000", fontWeight: 900 }}>{sel ? "✓" : ""}</span>
                        <span>
                          <span style={{ display: "block", fontSize: 12.5, fontWeight: 700, color: sel ? "#F0883E" : "#ccc" }}>{w.nome}</span>
                          <span style={{ display: "block", fontSize: 10.5, color: "#71717A", marginTop: 1, lineHeight: 1.4 }}>{(w.schema || []).slice(0, 2).join(" · ")}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {poMode === "preset" && (
              <>
                <div style={{ display: "flex", gap: 10, marginBottom: 8 }}>
                  {FIGHTER_PO_SESSIONI.map((s, i) => (
                    <button key={i} onClick={() => setPoPresetIdx(i)}
                      style={{ flex: 1, ...card, marginBottom: 0, cursor: "pointer", fontFamily: "inherit", textAlign: "left", border: `2px solid ${poPresetIdx === i ? "#F0883E" : "#2A2A2E"}`, background: poPresetIdx === i ? "rgba(240,136,62,0.08)" : "#1C1C1F" }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "#F0883E", marginBottom: 6 }}>{s.label} {poPresetIdx === i ? "✓" : ""}</div>
                      {s.esercizi.map(ex => (
                        <div key={ex.nome + (ex.pair || "")} style={{ fontSize: 12, color: "#ccc", marginBottom: 3, lineHeight: 1.4 }}>
                          {ex.tipo === "solo"
                            ? <span>{ex.nome} <span style={{ color: "#71717A" }}>(solo)</span></span>
                            : <span>{ex.nome} + {ex.pair}</span>}
                        </div>
                      ))}
                    </button>
                  ))}
                </div>
                <div style={{ fontSize: 11, color: "#71717A", marginBottom: 14, lineHeight: 1.5 }}>
                  La sessione scelta resta la stessa per tutto il blocco.
                </div>
              </>
            )}

            {poMode === "custom" && (
              <>
                <div style={{ fontSize: 12, color: "#A1A1AA", marginBottom: 6, fontWeight: 600 }}>Esercizi potenza</div>
                <ExercisePicker esercizi={poCustom} onChange={setPoCustom} maxH={200} />
              </>
            )}

            <div style={{ background: "#0d0d0f", border: "1px solid #2A2A2E", borderRadius: 8, padding: "10px 14px", marginBottom: 14, fontSize: 12, color: "#71717A", lineHeight: 1.6 }}>
              <span style={{ color: "#A1A1AA", fontWeight: 600 }}>Esecuzione:</span> Esercizi solo (power clean, push press) → esprimere velocità. Coppie: 1-2 reps @85%, pausa 5', poi pliometrico.
              <br /><span style={{ color: "#A1A1AA", fontWeight: 600 }}>Progressione:</span> +2,5–5 kg tra blocchi di potenza.
            </div>
          </>
        )}

        {variante === "wc" && (
          <>
            <div style={{ fontSize: 13, color: "#71717A", marginBottom: 14, lineHeight: 1.5 }}>
              Scegli i workout GC del condizionamento (consigliato) o crea un set di esercizi personalizzato. I GC scelti ruotano settimana dopo settimana.
            </div>

            <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
              {[{ id: "gc", label: "GC consigliati" }, { id: "custom", label: "Personalizzato" }].map(m => (
                <button key={m.id} onClick={() => setWcMode(m.id)}
                  style={{ flex: 1, padding: "10px", borderRadius: 10, border: `1px solid ${wcMode === m.id ? "#CFEF32" : "#3A3A40"}`, background: wcMode === m.id ? "rgba(207,240,50,0.12)" : "#242428", cursor: "pointer", fontFamily: "inherit", textAlign: "center" }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: wcMode === m.id ? "#CFEF32" : "#aaa" }}>{m.label}</div>
                </button>
              ))}
            </div>

            {wcMode === "gc" && (
              <div style={{ ...card, marginBottom: 10 }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: "#2DD4BF", textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 8 }}>
                  Work Capacity GC#1–{WC_GC_WORKOUTS.length} ({wcGcIds.length} selezionati)
                </div>
                <div style={{ maxHeight: 280, overflowY: "auto" }}>
                  {WC_GC_WORKOUTS.map(w => {
                    const sel = wcGcIds.includes(w.id);
                    return (
                      <button key={w.id}
                        onClick={() => setWcGcIds(prev => sel ? prev.filter(id => id !== w.id) : [...prev, w.id])}
                        style={{ display: "flex", alignItems: "flex-start", gap: 8, width: "100%", padding: "8px 6px", background: sel ? "rgba(45,212,191,0.08)" : "transparent", border: "none", borderBottom: "1px solid #242428", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
                        <span style={{ width: 14, height: 14, borderRadius: 3, flexShrink: 0, marginTop: 2, border: `1.5px solid ${sel ? "#2DD4BF" : "#3A3A40"}`, background: sel ? "#2DD4BF" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, color: "#000", fontWeight: 900 }}>{sel ? "✓" : ""}</span>
                        <span>
                          <span style={{ display: "block", fontSize: 12.5, fontWeight: 700, color: sel ? "#2DD4BF" : "#ccc" }}>{w.nome}</span>
                          <span style={{ display: "block", fontSize: 10.5, color: "#71717A", marginTop: 1, lineHeight: 1.4 }}>{(w.schema || []).slice(0, 2).join(" · ")}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {wcMode === "custom" && (
              <ExercisePicker esercizi={wcCluster} onChange={setWcCluster} maxH={260} />
            )}
          </>
        )}

        <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 8 }}>
          <button onClick={() => setStep(1)} style={{ ...btnGhost, flexShrink: 0 }}>← Indietro</button>
          <button onClick={() => setStep(3)} disabled={!canProceedStep2}
            style={{ flex: 1, background: canProceedStep2 ? "#CFEF32" : "#2A2A2E", color: canProceedStep2 ? "#242428" : "#555", border: "none", borderRadius: 12, padding: "13px", fontWeight: 800, fontSize: 14, cursor: canProceedStep2 ? "pointer" : "default", fontFamily: "inherit" }}>
            Avanti →
          </button>
        </div>
      </div>
    );
  }

  // ── Step 3: giorni ──
  if (step === 3) {
    const canProceed = giorni.length === numGiorni;
    return (
      <div>
        <div style={{ fontSize: 20, fontWeight: 900, color: "#fff", marginBottom: 4 }}>Giorni di allenamento</div>
        <div style={{ fontSize: 13, color: "#71717A", marginBottom: 22, lineHeight: 1.5 }}>
          Seleziona {numGiorni} giorni a settimana{isVariant ? ` (2 Titano 2 + 1 ${variante.toUpperCase()})` : ", meglio se non consecutivi"}. ({giorni.length}/{numGiorni})
        </div>
        {isVariant && (
          <div style={{ fontSize: 11, color: "#58A6FF", marginBottom: 12 }}>
            I primi 2 giorni selezionati saranno Titano 2, il 3° sarà {variante === "fr" ? "FR" : variante === "po" ? "Potenza" : "WC"}.
          </div>
        )}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 24 }}>
          {GIORNI_NOMI.map((g, i) => {
            const sel = giorni.includes(i);
            const disab = !sel && giorni.length >= numGiorni;
            return (
              <button key={g} onClick={() => !disab && toggleGiorno(i)}
                style={{ padding: "10px 14px", borderRadius: 8, border: `1px solid ${sel ? "#CFEF32" : "#3A3A40"}`, background: sel ? "rgba(207,240,50,0.15)" : "#242428", color: sel ? "#CFEF32" : disab ? "#3A3A40" : "#aaa", fontWeight: 700, fontSize: 13, cursor: disab ? "default" : "pointer", fontFamily: "inherit" }}>
                {g}
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <button onClick={backFromGiorni} style={{ ...btnGhost, flexShrink: 0 }}>← Indietro</button>
          <button onClick={() => setStep(4)} disabled={!canProceed}
            style={{ flex: 1, background: canProceed ? "#CFEF32" : "#2A2A2E", color: canProceed ? "#242428" : "#555", border: "none", borderRadius: 12, padding: "13px", fontWeight: 800, fontSize: 14, cursor: canProceed ? "pointer" : "default", fontFamily: "inherit" }}>
            Avanti →
          </button>
        </div>
      </div>
    );
  }

  // ── Step 4: pesi ──
  const allEx = getAllExercises();
  return (
    <div>
      <div style={{ fontSize: 20, fontWeight: 900, color: "#fff", marginBottom: 4 }}>Pesi di riferimento</div>
      <div style={{ fontSize: 13, color: "#71717A", marginBottom: 4, lineHeight: 1.5 }}>
        Il massimale (1RM) o il peso che riesci a fare per 3–5 ripetizioni pulite. Serve per calcolare il carico target.
      </div>
      <div style={{ fontSize: 12, color: "#555", marginBottom: cfg.notaPesi ? 8 : 18 }}>Puoi lasciare vuoti: nel diario inserirai i kg a mano.</div>
      {cfg.notaPesi && <div style={{ fontSize: 12, color: "#58A6FF", marginBottom: 18 }}>{cfg.notaPesi}</div>}

      <div style={card}>
        {allEx.map(nome => (
          <div key={nome} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderBottom: "1px solid #1e1e22" }}>
            <span style={{ flex: 1, fontSize: 13, color: "#ddd" }}>{nome}</span>
            <input type="number" inputMode="decimal" value={riferimenti[nome] || ""}
              onChange={e => setRiferimenti(p => ({ ...p, [nome]: e.target.value }))}
              placeholder="—" style={{ ...inputStyle, width: 64, textAlign: "right" }} />
            <span style={{ fontSize: 12, color: "#555", width: 20 }}>kg</span>
          </div>
        ))}
      </div>

      <button onClick={avvia} style={btnPrimary}>
        Avvia {isVariant ? `${cfg.label}/${variante.toUpperCase()}` : cfg.label} — pianifica nel diario ▶
      </button>
      <button onClick={() => setStep(3)} style={{ ...btnGhost, display: "block", width: "100%", textAlign: "center", marginTop: 2 }}>← Indietro</button>
    </div>
  );
}
