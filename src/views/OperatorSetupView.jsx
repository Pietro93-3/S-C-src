// ─── TITANO 3 SETUP (ex Operator) ────────────────────────────────────────────
// Wizard in stile Titano 2: prima pagina con variante + durata + manipolazione
// + tabella progressione; poi cluster → giorni → pesi di riferimento (facoltativi).

import { useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { SospendiRiprendi } from "../components/SospendiRiprendi.jsx";
import { avanzamentoProtocollo, etichettaAvanzamento, TIPI_PROTOCOLLO } from "../lib/progressoProtocollo.js";
import {
  OPERATOR_CLUSTERS, SLOT_PRESS, SLOT_SQUAT, SLOT_PULL, LIFT_META, EX,
  OPERATOR_PROG_6W, OPERATOR_PROG_3W,
  OPERATOR_AV1_6W, OPERATOR_AV1_3W, OPERATOR_AV2_6W, OPERATOR_AV2_3W,
  OPERATOR_PRO_SEC_6W, OPERATOR_PRO_SEC_3W,
  OPERATOR_IV_HEAVY_6W, OPERATOR_IV_HEAVY_3W,
  OPERATOR_IV_LIGHT_6W, OPERATOR_IV_LIGHT_3W,
  ULF_MAIN_G1G3_6W, ULF_MAIN_G1G3_3W,
  ULF_G1, ULF_G3, ULF_G5, PRO_GIORNI,
} from "../data/operator.js";
import { generaSessioniOperator } from "../lib/scheduleOperator.js";

const GIORNI_NOMI = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"];

const card = { background: "#1C1C1F", borderRadius: 14, padding: 14, border: "1px solid #2A2A2E", marginBottom: 12 };
const btnPrimary = { width: "100%", background: "#CFEF32", color: "#242428", border: "none", borderRadius: 12, padding: "14px", fontWeight: 800, fontSize: 15, cursor: "pointer", fontFamily: "inherit", marginTop: 4 };
const btnGhost = { background: "transparent", color: "#888", border: "none", padding: "11px 0", cursor: "pointer", fontSize: 13, fontWeight: 600, fontFamily: "inherit" };
const inputStyle = { background: "#141416", border: "1px solid #3A3A40", borderRadius: 8, padding: "9px 11px", color: "#fff", fontSize: 14, fontFamily: "inherit", outline: "none" };
const sectionLabel = { fontSize: 12, color: "#A1A1AA", marginBottom: 8, fontWeight: 600 };

function pickProgTable(variante, durata) {
  if (variante === "av_step1") return durata === 3 ? OPERATOR_AV1_3W : OPERATOR_AV1_6W;
  if (variante === "av_step2") return durata === 3 ? OPERATOR_AV2_3W : OPERATOR_AV2_6W;
  if (variante === "vi")       return durata === 3 ? OPERATOR_IV_HEAVY_3W : OPERATOR_IV_HEAVY_6W;
  if (variante === "pro")      return durata === 3 ? OPERATOR_PRO_SEC_3W : OPERATOR_PRO_SEC_6W;
  if (variante === "ulf")      return durata === 3 ? ULF_MAIN_G1G3_3W : ULF_MAIN_G1G3_6W;
  return durata === 3 ? OPERATOR_PROG_3W : OPERATOR_PROG_6W;
}

function ProgTable({ variante, durata }) {
  const prog = pickProgTable(variante, durata);
  const isIV  = variante === "vi";
  const isPRO = variante === "pro";
  const ivLight = isIV ? (durata === 3 ? OPERATOR_IV_LIGHT_3W : OPERATOR_IV_LIGHT_6W) : null;

  const cols = isIV ? "1fr 2fr 2fr" : "1fr 1fr 1fr";
  const headers = isIV ? ["Sett.", "G1 / G5 (pesante)", "G3 (leggero)"] : isPRO ? ["Sett.", "Secondari reps", "%"] : ["Sett.", "Reps", "%"];

  return (
    <div style={{ background: "#141416", borderRadius: 10, overflow: "hidden", marginBottom: 16 }}>
      <div style={{ display: "grid", gridTemplateColumns: cols, borderBottom: "1px solid #2A2A2E" }}>
        {headers.map(h => (
          <div key={h} style={{ fontSize: 10, fontWeight: 700, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.6, padding: "8px 12px" }}>{h}</div>
        ))}
      </div>
      {prog.slice(1).map((p, i) => (
        <div key={i} style={{ display: "grid", gridTemplateColumns: cols, borderBottom: i < prog.length - 2 ? "1px solid #1e1e22" : "none" }}>
          <div style={{ fontSize: 13, color: "#ddd", padding: "9px 12px" }}>{i + 1}</div>
          {isIV ? (
            <>
              <div style={{ fontSize: 12.5, color: p ? "#CFEF32" : "#71717A", fontWeight: p ? 700 : 400, padding: "9px 12px", fontVariantNumeric: "tabular-nums" }}>
                {p ? `3-5×${p.reps} @${p.pct}%` : "Test"}
              </div>
              <div style={{ fontSize: 12.5, color: ivLight[i + 1] ? "#58A6FF" : "#71717A", fontWeight: ivLight[i + 1] ? 700 : 400, padding: "9px 12px", fontVariantNumeric: "tabular-nums" }}>
                {ivLight[i + 1] ? `1-3×${ivLight[i + 1].reps} @${ivLight[i + 1].pct}%` : "Test"}
              </div>
            </>
          ) : (
            <>
              <div style={{ fontSize: 13, color: "#ddd", padding: "9px 12px", fontVariantNumeric: "tabular-nums" }}>
                {p ? (p.rangeLabel ? `${p.rangeLabel} serie × ${p.reps}` : p.reps) : "—"}
              </div>
              <div style={{ fontSize: 13, color: p ? "#CFEF32" : "#71717A", fontWeight: p ? 700 : 400, padding: "9px 12px", fontVariantNumeric: "tabular-nums" }}>
                {p ? `${p.pct}%` : "Test"}
              </div>
            </>
          )}
        </div>
      ))}
    </div>
  );
}

const VARIANTI = [
  { id: "base",     nome: "Standard",            desc: "Serie flessibili 3-5. Ideale per iniziare." },
  { id: "av_step1", nome: "VR — Step 1",          desc: "Volume ridotto: reps ridotte nelle settimane pesanti (80% → ×3, 85% → ×1)." },
  { id: "av_step2", nome: "VR — Step 2",          desc: "Volume ridotto: reps e serie ridotte nelle settimane pesanti (80-85% → 1-3 serie)." },
  { id: "vi",       nome: "IV — Intensità Variabile", desc: "Il giorno di metà settimana diventa leggero: 1-3 serie @65-75%. Per intermedi/avanzati." },
  { id: "ulf",      nome: "SIT — Sup. / Inf. / Total body", desc: "3 giorni diversi con lavoro complementare. Si adatta bene a chi fa anche sport." },
  { id: "pro",      nome: "PRO — Primario + dinamici", desc: "Primario pesante fino a 2-3RM + 2 secondari leggeri ed esplosivi a % ridotte." },
];

const VARIANTI_NOTE = {
  base: null,
  av_step1: "Per chi sta superando il Titano 3 standard ed entra nel territorio intermedio/avanzato. Le serie rimangono invariate; le ripetizioni si riducono man mano che il peso sale.",
  av_step2: "Quando anche lo Step 1 diventa difficile: riduci sia le reps che le serie nelle settimane ad alta intensità.",
  vi: "G1 e G5 restano pesanti (3-5×5 @75-85%). G3 è la giornata leggera: 1-3 serie a intensità ridotta per recuperare mantenendo la frequenza.",
  ulf: "G1 Superiore: Panca + Trazioni + compl. · G3 Inferiore: Squat + Trazioni + compl. · G5 Total Body: Panca + Squat + Stacco. Si adatta bene a chi fa anche sport (calcio, bjj e altro).",
  pro: "Approccio intuitivo in stile RPE con allenamento dinamico. G1: Squat (P) · G3: Panca (P) · G5: Stacco (P). Secondari: Panca/Squat + Rematore. Accessori: addominali, trazioni, collo, presa.",
};

// Raccoglie tutti i lift unici dal cluster (g1 + g3 + g5)
function getUniqueLiftsList(cluster) {
  if (!cluster) return [];
  const seen = new Set();
  const result = [];
  ["g1", "g3", "g5"].forEach(k => {
    (cluster[k] || []).forEach(ex => {
      if (ex.lift && !seen.has(ex.lift)) {
        seen.add(ex.lift);
        result.push({ lift: ex.lift, tipo: ex.tipo });
      }
    });
  });
  return result;
}

// Slot picker per cluster personalizzato
function SlotPicker({ label, options, value, onChange }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={sectionLabel}>{label}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {options.map(ex => (
          <button key={ex.lift} onClick={() => onChange(ex)}
            style={{ textAlign: "left", padding: "10px 14px", borderRadius: 8, border: `1px solid ${value?.lift === ex.lift ? "#CFEF32" : "#3A3A40"}`, background: value?.lift === ex.lift ? "rgba(207,240,50,0.08)" : "#141416", cursor: "pointer", fontFamily: "inherit" }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: value?.lift === ex.lift ? "#CFEF32" : "#ddd" }}>{ex.nome}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// Con un Titano 3 in corso: stato del protocollo + rimozione, come gli altri Gestione
function OperatorGestione({ onClose }) {
  const { operatorState, setOperatorState, sessions, setSessions, setView } = useAppContext();
  const [conferma, setConferma] = useState(false);
  const totSett = operatorState.durataSettimane || 6;
  const oggi = new Date().toISOString().slice(0, 10);
  const diff = Math.floor((new Date(oggi + "T12:00:00") - new Date(operatorState.startDate + "T12:00:00")) / 86400000);
  const settimana = Math.min(Math.max(Math.floor(diff / 7) + 1, 1), totSett);
  const avanz = avanzamentoProtocollo(sessions, { tipi: TIPI_PROTOCOLLO.operator, startDate: operatorState.startDate, tot: totSett });
  const pct = diff < 0 ? 0 : avanz.pct;
  const varLabel = operatorState.variante === "base" || !operatorState.variante ? "Titano 3"
    : `Titano 3/${operatorState.variante === "av_step1" ? "VR-1" : operatorState.variante === "av_step2" ? "VR-2" : operatorState.variante === "vi" ? "IV" : operatorState.variante === "ulf" ? "SIT" : "PRO"}`;

  const rimuovi = () => {
    setSessions(prev => {
      const next = { ...prev };
      Object.keys(next).forEach(k => {
        if (["operator", "operator_peak"].includes(next[k]?.tipoHybrid) && k >= oggi) delete next[k];
      });
      return next;
    });
    setOperatorState(null);
    onClose();
  };

  return (
    <div>
      <div style={{ fontSize: 10, fontWeight: 800, color: "#71717A", textTransform: "uppercase", letterSpacing: 1, marginBottom: 14 }}>Protocollo attivo</div>
      <div style={{ background: "#141416", border: "1px solid #2A2A2E", borderRadius: 14, padding: "18px 18px" }}>
        <div style={{ fontSize: 18, fontWeight: 800, color: "#fff", marginBottom: 3 }}>{varLabel}</div>
        {diff < 0
          ? <div style={{ fontSize: 13, color: "#58A6FF" }}>Inizia il {operatorState.startDate}</div>
          : <div style={{ fontSize: 13, color: "#A1A1AA" }}>Settimana <span style={{ color: "#CFEF32", fontWeight: 700 }}>{settimana}</span> di {totSett}</div>}
        <div style={{ margin: "14px 0" }}>
          <div style={{ height: 4, background: "#242428", borderRadius: 2, overflow: "hidden" }}>
            <div style={{ width: `${pct}%`, height: "100%", background: "#CFEF32", borderRadius: 2 }} />
          </div>
          <div style={{ fontSize: 10, color: "#5f5e5a", marginTop: 4 }}>{etichettaAvanzamento(avanz)}</div>
        </div>
        <button onClick={() => { setView("calendar"); onClose(); }}
          style={{ width: "100%", background: "#CFEF32", color: "#1a1a00", border: "none", borderRadius: 10, padding: "13px", fontWeight: 800, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
          Vai al diario
        </button>
      </div>
      <SospendiRiprendi state={operatorState} setState={setOperatorState} tipi={["operator","operator_peak"]} />
      <div style={{ marginTop: 16 }}>
        <button onClick={() => { if (conferma) rimuovi(); else setConferma(true); }}
          style={{ width: "100%", background: conferma ? "rgba(248,81,73,0.12)" : "transparent", border: conferma ? "1px solid rgba(248,81,73,0.4)" : "none", borderRadius: 10, color: conferma ? "#F85149" : "#555", fontSize: 12, fontWeight: conferma ? 700 : 400, cursor: "pointer", fontFamily: "inherit", padding: conferma ? "12px" : "8px" }}>
          {conferma ? "Confermi? Le sessioni future verranno rimosse (i log passati restano)" : `Rimuovi protocollo ${varLabel}`}
        </button>
      </div>
    </div>
  );
}

export function OperatorSetupView({ onClose }) {
  const { profile, setSessions, setOperatorState, operatorState, setView } = useAppContext();

  // Passi: 0 = intro/variante/durata · 1 = cluster (non ULF/PRO) · 2 = giorni · 3 = pesi
  const [step, setStep] = useState(0);
  const [durata, setDurata] = useState(6);
  const [variante, setVariante] = useState("base");
  const [manipSerie, setManipSerie] = useState("nessuna");
  const [proIpertrofia, setProIpertrofia] = useState(false);
  const [clusterId, setClusterId] = useState("standard");
  const [customEx, setCustomEx] = useState({ press: EX.bench, squat: EX.squat, pull: EX.pullupZav });
  const [giorni, setGiorni] = useState([]);
  // SIT/PRO — cluster e complementari personalizzabili (default = quelli del documento)
  const [sitCluster, setSitCluster] = useState({ g1: ULF_G1, g3: ULF_G3, g5: ULF_G5 });
  const [proGiorni, setProGiorni] = useState({ 1: PRO_GIORNI[1], 2: PRO_GIORNI[2], 3: PRO_GIORNI[3] });

  const bw = Number(profile?.weight) || 0;
  const [tm, setTm] = useState({
    bench: String(profile?.bench1rm || ""),
    squat: String(profile?.squat1rm || ""),
    dead:  String(profile?.dead1rm  || ""),
    pullupZav: "", rackpull: "", clean: "", military: "",
    benchInc: "", frontSq: "", trapDead: "", sumoSq: "",
    dipZav: "", chinupZav: "", rematore: "",
  });

  // SIT e PRO hanno un editor cluster dedicato (step 1), non quello a 3 slot
  const skipCluster = false;

  // Titano 3 già in corso → schermata di gestione (con rimozione), non il wizard.
  // Dopo tutti gli hook per non variarne l'ordine tra i render.
  if (operatorState?.startDate && !operatorState.bilancioConsumato) {
    return <OperatorGestione onClose={onClose} />;
  }

  // Tutti gli esercizi disponibili come atomi (hanno lift + tipo per le %)
  const EX_ATOMS = Object.values(EX);
  const bwAtom = (nome) => ({ nome, lift: null, tipo: "bodyweight" });
  // Accessori a corpo libero usati nei cluster SIT del documento
  const SIT_BW = ["Iperestensioni", "Circuito addome", "Neck curl", "Trazioni", "Dip"].map(bwAtom);

  const toggleGiorno = (idx) => {
    setGiorni(prev => {
      if (prev.includes(idx)) return prev.filter(g => g !== idx);
      if (prev.length >= 3) return prev;
      return [...prev, idx].sort((a, b) => a - b);
    });
  };

  function buildFinalCluster() {
    if (clusterId === "personalizzato") {
      const row = [customEx.press, customEx.squat, customEx.pull];
      return { id: "personalizzato", g1: row, g3: row, g5: row };
    }
    return OPERATOR_CLUSTERS.find(c => c.id === clusterId) || OPERATOR_CLUSTERS[0];
  }

  // Lift di cui chiedere il 1RM (facoltativo) nel passo pesi
  const getLiftFields = () => {
    if (variante === "ulf") {
      // Dai cluster SIT scelti: tutti i lift con una % da calcolare
      const seen = [];
      ["g1", "g3", "g5"].forEach(k => (sitCluster[k] || []).forEach(ex => {
        if (ex.lift && !seen.some(s => s.lift === ex.lift)) seen.push({ lift: ex.lift, tipo: ex.tipo });
      }));
      return seen;
    }
    if (variante === "pro") {
      // Dai giorni PRO scelti: primari (per riferimento) + secondari (usano le %)
      const seen = [];
      [1, 2, 3].forEach(d => {
        const pd = proGiorni[d];
        if (!pd) return;
        [pd.primario, ...(pd.secondari || [])].forEach(ex => {
          if (ex?.lift && !seen.some(s => s.lift === ex.lift)) seen.push({ lift: ex.lift, tipo: ex.tipo || "barbell" });
        });
      });
      if (durata === 6 && !seen.some(s => s.lift === "dead")) seen.push({ lift: "dead", tipo: "barbell" });
      return seen;
    }
    const lifts = getUniqueLiftsList(buildFinalCluster());
    if (durata === 6 && !lifts.some(l => l.lift === "dead")) lifts.push({ lift: "dead", tipo: "barbell" });
    return lifts;
  };

  const avvia = () => {
    const finalCluster = skipCluster ? [] : buildFinalCluster();
    const trainingMax = {};
    getLiftFields().forEach(({ lift }) => {
      const v = Number(tm[lift]);
      if (v > 0) trainingMax[lift] = v;
    });

    const today = new Date();
    const todayDow = (today.getDay() + 6) % 7;
    const daysUntil = (giorni[0] - todayDow + 7) % 7;
    const startD = new Date(today);
    startD.setDate(startD.getDate() + daysUntil);
    const startDate = startD.toISOString().slice(0, 10);

    const state = {
      tipo: "operator", variante,
      durataSettimane: durata, numSerie: 5, cluster: finalCluster,
      ...(variante === "base" && manipSerie !== "nessuna" ? { manipSerie } : {}),
      ...(variante === "pro" ? { proIpertrofia, proGiorni } : {}),
      ...(variante === "ulf" ? { sitCluster } : {}),
      trainingMax, pesoCorporeo: bw, giorni, startDate,
    };

    setSessions(prev => ({ ...prev, ...generaSessioniOperator(state) }));
    setOperatorState(state);
    setView("calendar"); onClose();
  };

  const varLabel = variante === "base" ? "Titano 3"
    : `Titano 3/${variante === "av_step1" ? "VR-1" : variante === "av_step2" ? "VR-2" : variante === "vi" ? "IV" : variante === "ulf" ? "SIT" : "PRO"}`;

  // ── Step 0: intro + variante + durata + manipolazione + progressione ──
  if (step === 0) return (
    <div>
      <div style={{ fontSize: 11, fontWeight: 700, color: "#CFEF32", letterSpacing: 1, textTransform: "uppercase", marginBottom: 6 }}>Protocollo</div>
      <div style={{ fontSize: 26, fontWeight: 900, color: "#fff", letterSpacing: -0.5, marginBottom: 2 }}>TITANO 3</div>
      <div style={{ fontSize: 13, color: "#71717A", marginBottom: 16, lineHeight: 1.5 }}>
        Aumento della forza · 3 giorni/sett · Standard / VR / IV / SIT / PRO
      </div>
      <div style={{ fontSize: 13, color: "#A1A1AA", marginBottom: 16, lineHeight: 1.6 }}>
        5 settimane di allenamento + 1 di test. Il Titano 3 si affida al minor numero possibile di movimenti per diventare il più forte possibile. Può essere usato insieme ad altri sport.
      </div>

      <div style={sectionLabel}>Variante</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 10 }}>
        {VARIANTI.map(v => (
          <button key={v.id} onClick={() => setVariante(v.id)}
            style={{ padding: "10px", borderRadius: 10, border: `1px solid ${variante === v.id ? "#CFEF32" : "#3A3A40"}`, background: variante === v.id ? "rgba(207,240,50,0.12)" : "#242428", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: variante === v.id ? "#CFEF32" : "#aaa" }}>{v.nome}</div>
            <div style={{ fontSize: 10, color: "#71717A", marginTop: 2, lineHeight: 1.3 }}>{v.desc}</div>
          </button>
        ))}
      </div>
      {VARIANTI_NOTE[variante] && (
        <div style={{ background: "#0d0d0f", border: "1px solid #2A2A2E", borderRadius: 8, padding: "10px 14px", marginBottom: 16, fontSize: 12, color: "#71717A", lineHeight: 1.6 }}>
          {VARIANTI_NOTE[variante]}
        </div>
      )}

      <div style={sectionLabel}>Durata del programma</div>
      <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
        {[{ val: 6, label: "6 settimane", desc: "5 + 1 test" }, { val: 3, label: "3 settimane", desc: "Ciclo breve, senza test" }].map(opt => (
          <button key={opt.val} onClick={() => setDurata(opt.val)}
            style={{ flex: 1, padding: "12px", borderRadius: 10, border: `1px solid ${durata === opt.val ? "#CFEF32" : "#3A3A40"}`, background: durata === opt.val ? "rgba(207,240,50,0.12)" : "#242428", cursor: "pointer", fontFamily: "inherit", textAlign: "center" }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: durata === opt.val ? "#CFEF32" : "#aaa" }}>{opt.label}</div>
            <div style={{ fontSize: 11, color: "#71717A", marginTop: 2 }}>{opt.desc}</div>
          </button>
        ))}
      </div>

      {variante === "base" && (
        <div style={{ marginBottom: 16 }}>
          <div style={sectionLabel}>Manipolazione delle serie <span style={{ fontWeight: 400, color: "#71717A" }}>(facoltativa)</span></div>
          <div style={{ display: "flex", gap: 8 }}>
            {[
              { id: "nessuna", label: "Nessuna", desc: "Serie flessibili 3–5" },
              { id: "asc", label: "Ascendenti", desc: "3 → 4 → 5 → 3 → 4 serie" },
              { id: "desc", label: "Discendenti", desc: "5 → 4 → 3 → 5 → 4 serie" },
            ].map(m => (
              <button key={m.id} onClick={() => setManipSerie(m.id)}
                style={{ flex: 1, padding: "10px 6px", borderRadius: 10, border: `1px solid ${manipSerie === m.id ? "#CFEF32" : "#3A3A40"}`, background: manipSerie === m.id ? "rgba(207,240,50,0.12)" : "#242428", cursor: "pointer", fontFamily: "inherit", textAlign: "center" }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: manipSerie === m.id ? "#CFEF32" : "#aaa" }}>{m.label}</div>
                <div style={{ fontSize: 10, color: "#71717A", marginTop: 2, lineHeight: 1.3 }}>{m.desc}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {variante === "pro" && (
        <div style={{ marginBottom: 16 }}>
          <div style={sectionLabel}>Obiettivo dei secondari</div>
          <div style={{ display: "flex", gap: 8 }}>
            {[
              { val: false, label: "Potenza", desc: "×5, esplosivi" },
              { val: true, label: "Ipertrofia", desc: "×8-10, ritmo normale" },
            ].map(m => (
              <button key={m.label} onClick={() => setProIpertrofia(m.val)}
                style={{ flex: 1, padding: "10px 6px", borderRadius: 10, border: `1px solid ${proIpertrofia === m.val ? "#CFEF32" : "#3A3A40"}`, background: proIpertrofia === m.val ? "rgba(207,240,50,0.12)" : "#242428", cursor: "pointer", fontFamily: "inherit", textAlign: "center" }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: proIpertrofia === m.val ? "#CFEF32" : "#aaa" }}>{m.label}</div>
                <div style={{ fontSize: 10, color: "#71717A", marginTop: 2 }}>{m.desc}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      <div style={sectionLabel}>Progressione · serie × reps @ % 1RM</div>
      <ProgTable variante={variante} durata={durata} />

      <div style={{ background: "#0d0d0f", border: "1px solid #2A2A2E", borderRadius: 8, padding: "10px 14px", marginBottom: 16, fontSize: 12, color: "#71717A", lineHeight: 1.6 }}>
        <span style={{ color: "#A1A1AA", fontWeight: 600 }}>Esecuzione:</span> Riposo 2'–5' o più tra le serie. Gli esercizi possono essere eseguiti uno alla volta, in circuito o a coppie.
        <br /><span style={{ color: "#A1A1AA", fontWeight: 600 }}>Progressione:</span> Ogni 3–6 settimane aggiungi 2,5–5 kg al tuo 1RM e ricalcola i carichi. Test ogni 6–9 settimane.
      </div>

      <button onClick={() => setStep(skipCluster ? 2 : 1)} style={btnPrimary}>Continua →</button>
      <button onClick={onClose} style={{ ...btnGhost, display: "block", width: "100%", textAlign: "center", marginTop: 2 }}>← Indietro</button>
    </div>
  );

  // ── Step 1 (SIT): cluster e complementari per giorno ──
  if (step === 1 && variante === "ulf") {
    const giorniSit = [
      { key: "g1", nome: "Giorno 1 — Superiore" },
      { key: "g3", nome: "Giorno 3 — Inferiore" },
      { key: "g5", nome: "Giorno 5 — Total Body" },
    ];
    const toggleEx = (key, atom, isMain) => setSitCluster(p => {
      const list = p[key] || [];
      const has = list.some(e => e.nome === atom.nome);
      return { ...p, [key]: has ? list.filter(e => e.nome !== atom.nome) : [...list, { ...atom, isMain }] };
    });
    return (
      <div>
        <div style={{ fontSize: 20, fontWeight: 900, color: "#fff", marginBottom: 4 }}>SIT — cluster e complementari</div>
        <div style={{ fontSize: 13, color: "#71717A", marginBottom: 16, lineHeight: 1.5 }}>
          Principali: progressione a % del 1RM. Complementari: 3-5×8-10 @65→70→75%. Corpo libero: a sensazione.
        </div>
        {giorniSit.map(g => (
          <div key={g.key} style={{ ...card }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "#CFEF32", marginBottom: 8 }}>{g.nome}</div>
            {(sitCluster[g.key] || []).map(e => (
              <div key={e.nome} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0", borderBottom: "1px solid #242428" }}>
                <span style={{ flex: 1, fontSize: 12.5, color: "#ddd" }}>{e.nome}</span>
                <button onClick={() => setSitCluster(p => ({ ...p, [g.key]: p[g.key].map(x => x.nome === e.nome ? { ...x, isMain: !x.isMain } : x) }))}
                  style={{ background: "transparent", border: `1px solid ${e.isMain ? "#CFEF32" : "#3A3A40"}`, borderRadius: 6, color: e.isMain ? "#CFEF32" : "#666", fontSize: 10, fontWeight: 700, padding: "3px 7px", cursor: "pointer", fontFamily: "inherit" }}>
                  {e.isMain ? "principale" : "complementare"}
                </button>
                <button onClick={() => setSitCluster(p => ({ ...p, [g.key]: p[g.key].filter(x => x.nome !== e.nome) }))}
                  style={{ background: "transparent", border: "none", color: "#F85149", cursor: "pointer", fontSize: 16, lineHeight: 1, padding: "0 2px", fontFamily: "inherit" }}>×</button>
              </div>
            ))}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 8 }}>
              {[...EX_ATOMS, ...SIT_BW].filter(a => !(sitCluster[g.key] || []).some(e => e.nome === a.nome)).map(a => (
                <button key={a.nome} onClick={() => toggleEx(g.key, a, !!a.lift)}
                  style={{ background: "#141416", border: "1px solid #3A3A40", borderRadius: 6, color: "#999", fontSize: 10.5, padding: "3px 7px", cursor: "pointer", fontFamily: "inherit" }}>+ {a.nome}</button>
              ))}
            </div>
          </div>
        ))}
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <button onClick={() => setStep(0)} style={{ ...btnGhost, flexShrink: 0 }}>← Indietro</button>
          <button onClick={() => setStep(2)} style={{ flex: 1, background: "#CFEF32", color: "#242428", border: "none", borderRadius: 12, padding: "13px", fontWeight: 800, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>Avanti →</button>
        </div>
      </div>
    );
  }

  // ── Step 1 (PRO): primario, secondari e accessori per giorno ──
  if (step === 1 && variante === "pro") {
    const giorniPro = [
      { d: 1, nome: "Giorno 1" }, { d: 2, nome: "Giorno 3" }, { d: 3, nome: "Giorno 5" },
    ];
    return (
      <div>
        <div style={{ fontSize: 20, fontWeight: 900, color: "#fff", marginBottom: 4 }}>PRO — cluster e accessori</div>
        <div style={{ fontSize: 13, color: "#71717A", marginBottom: 16, lineHeight: 1.5 }}>
          Primario: ramping fino a 2-3RM. Secondari: {proIpertrofia ? "3–5×8-10" : "3–5×5"} a % ridotte. Accessori: a sensazione.
        </div>
        {giorniPro.map(g => {
          const pd = proGiorni[g.d];
          return (
            <div key={g.d} style={{ ...card }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: "#CFEF32", marginBottom: 8 }}>{g.nome}</div>
              <div style={{ fontSize: 10.5, color: "#71717A", marginBottom: 4, fontWeight: 700 }}>PRIMARIO (P)</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 10 }}>
                {EX_ATOMS.map(a => (
                  <button key={a.nome} onClick={() => setProGiorni(p => ({ ...p, [g.d]: { ...p[g.d], primario: a } }))}
                    style={{ background: pd.primario?.nome === a.nome ? "rgba(207,240,50,0.12)" : "#141416", border: `1px solid ${pd.primario?.nome === a.nome ? "#CFEF32" : "#3A3A40"}`, borderRadius: 6, color: pd.primario?.nome === a.nome ? "#CFEF32" : "#999", fontSize: 10.5, padding: "3px 7px", cursor: "pointer", fontFamily: "inherit" }}>{a.nome}</button>
                ))}
              </div>
              <div style={{ fontSize: 10.5, color: "#71717A", marginBottom: 4, fontWeight: 700 }}>SECONDARI (S)</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 10 }}>
                {EX_ATOMS.map(a => {
                  const sel = (pd.secondari || []).some(s => s.nome === a.nome);
                  return (
                    <button key={a.nome} onClick={() => setProGiorni(p => {
                      const cur = p[g.d].secondari || [];
                      return { ...p, [g.d]: { ...p[g.d], secondari: sel ? cur.filter(s => s.nome !== a.nome) : [...cur, a] } };
                    })}
                      style={{ background: sel ? "rgba(88,166,255,0.12)" : "#141416", border: `1px solid ${sel ? "#58A6FF" : "#3A3A40"}`, borderRadius: 6, color: sel ? "#58A6FF" : "#999", fontSize: 10.5, padding: "3px 7px", cursor: "pointer", fontFamily: "inherit" }}>{sel ? "✓ " : ""}{a.nome}</button>
                  );
                })}
              </div>
              <div style={{ fontSize: 10.5, color: "#71717A", marginBottom: 4, fontWeight: 700 }}>ACCESSORI</div>
              <input value={pd.accessori || ""} onChange={e => setProGiorni(p => ({ ...p, [g.d]: { ...p[g.d], accessori: e.target.value } }))}
                placeholder="Es. Addominali + Trazioni" style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }} />
            </div>
          );
        })}
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <button onClick={() => setStep(0)} style={{ ...btnGhost, flexShrink: 0 }}>← Indietro</button>
          <button onClick={() => setStep(2)} style={{ flex: 1, background: "#CFEF32", color: "#242428", border: "none", borderRadius: 12, padding: "13px", fontWeight: 800, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>Avanti →</button>
        </div>
      </div>
    );
  }

  // ── Step 1: cluster (Standard / VR / IV) ──
  if (step === 1) return (
    <div>
      <div style={{ fontSize: 20, fontWeight: 900, color: "#fff", marginBottom: 4 }}>Cluster esercizi</div>
      <div style={{ fontSize: 13, color: "#71717A", marginBottom: 20, lineHeight: 1.5 }}>
        Il Titano 3 usa massimo 3 esercizi. Scegli il cluster.
      </div>

      {OPERATOR_CLUSTERS.map(c => (
        <button key={c.id} onClick={() => setClusterId(c.id)}
          style={{ display: "flex", gap: 12, padding: "12px 14px", marginBottom: 8, background: clusterId === c.id ? "rgba(207,240,50,0.08)" : "#1C1C1F", border: `2px solid ${clusterId === c.id ? "#CFEF32" : "#2A2A2E"}`, borderRadius: 12, cursor: "pointer", textAlign: "left", width: "100%", fontFamily: "inherit", boxSizing: "border-box", alignItems: "flex-start" }}>
          <div style={{ width: 16, height: 16, borderRadius: "50%", marginTop: 3, flexShrink: 0, border: `2px solid ${clusterId === c.id ? "#CFEF32" : "#444"}`, background: clusterId === c.id ? "#CFEF32" : "transparent" }} />
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#fff", marginBottom: 2, lineHeight: 1.5 }}>{c.nome}</div>
            <div style={{ fontSize: 11, color: "#71717A", lineHeight: 1.5 }}>{c.desc}</div>
          </div>
        </button>
      ))}

      {clusterId === "personalizzato" && (
        <div style={{ ...card, marginTop: 4 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#CFEF32", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 14 }}>
            Scegli gli esercizi
          </div>
          <SlotPicker label="Spinta" options={SLOT_PRESS} value={customEx.press} onChange={ex => setCustomEx(p => ({ ...p, press: ex }))} />
          <SlotPicker label="Squat / Gamba" options={SLOT_SQUAT} value={customEx.squat} onChange={ex => setCustomEx(p => ({ ...p, squat: ex }))} />
          <SlotPicker label="Trazione / Stacco" options={SLOT_PULL} value={customEx.pull} onChange={ex => setCustomEx(p => ({ ...p, pull: ex }))} />
        </div>
      )}

      {clusterId !== "personalizzato" && (() => {
        const c = OPERATOR_CLUSTERS.find(x => x.id === clusterId);
        if (!c) return null;
        const g1Names = (c.g1 || []).map(e => e.nome).join(" · ");
        const g5Names = (c.g5 || []).map(e => e.nome).join(" · ");
        const sameEveryDay = g1Names === g5Names;
        return (
          <div style={{ background: "#141416", borderRadius: 8, padding: "12px 14px", marginBottom: 16, marginTop: 4 }}>
            {sameEveryDay ? (
              <div style={{ fontSize: 12, color: "#A1A1AA", lineHeight: 1.6 }}>
                <span style={{ color: "#71717A" }}>Ogni giorno: </span>{g1Names}
              </div>
            ) : (
              <>
                <div style={{ fontSize: 12, color: "#A1A1AA", lineHeight: 1.8 }}>
                  <span style={{ color: "#71717A" }}>G1 / G3: </span>{g1Names}
                </div>
                <div style={{ fontSize: 12, color: "#A1A1AA", lineHeight: 1.8 }}>
                  <span style={{ color: "#71717A" }}>G5: </span>{g5Names}
                </div>
              </>
            )}
          </div>
        );
      })()}

      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <button onClick={() => setStep(0)} style={{ ...btnGhost, flexShrink: 0 }}>← Indietro</button>
        <button onClick={() => setStep(2)}
          style={{ flex: 1, background: "#CFEF32", color: "#242428", border: "none", borderRadius: 12, padding: "13px", fontWeight: 800, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
          Avanti →
        </button>
      </div>
    </div>
  );

  // ── Step 2: giorni ──
  if (step === 2) {
    const canProceed = giorni.length === 3;
    return (
      <div>
        <div style={{ fontSize: 20, fontWeight: 900, color: "#fff", marginBottom: 4 }}>Giorni di allenamento</div>
        <div style={{ fontSize: 13, color: "#71717A", marginBottom: 22, lineHeight: 1.5 }}>
          Seleziona 3 giorni a settimana, meglio se non consecutivi. ({giorni.length}/3)
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 24 }}>
          {GIORNI_NOMI.map((g, i) => {
            const sel = giorni.includes(i);
            const disab = !sel && giorni.length >= 3;
            return (
              <button key={g} onClick={() => !disab && toggleGiorno(i)}
                style={{ padding: "10px 14px", borderRadius: 8, border: `1px solid ${sel ? "#CFEF32" : "#3A3A40"}`, background: sel ? "rgba(207,240,50,0.15)" : "#242428", color: sel ? "#CFEF32" : disab ? "#3A3A40" : "#aaa", fontWeight: 700, fontSize: 13, cursor: disab ? "default" : "pointer", fontFamily: "inherit" }}>
                {g}
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <button onClick={() => setStep(skipCluster ? 0 : 1)} style={{ ...btnGhost, flexShrink: 0 }}>← Indietro</button>
          <button onClick={() => setStep(3)} disabled={!canProceed}
            style={{ flex: 1, background: canProceed ? "#CFEF32" : "#2A2A2E", color: canProceed ? "#242428" : "#555", border: "none", borderRadius: 12, padding: "13px", fontWeight: 800, fontSize: 14, cursor: canProceed ? "pointer" : "default", fontFamily: "inherit" }}>
            Avanti →
          </button>
        </div>
      </div>
    );
  }

  // ── Step 3: pesi di riferimento (facoltativi) ──
  const liftFields = getLiftFields();
  return (
    <div>
      <div style={{ fontSize: 20, fontWeight: 900, color: "#fff", marginBottom: 4 }}>Pesi di riferimento</div>
      <div style={{ fontSize: 13, color: "#71717A", marginBottom: 4, lineHeight: 1.5 }}>
        Il massimale (1RM) o il peso che riesci a fare per 3–5 ripetizioni pulite. Serve per calcolare il carico target.
      </div>
      <div style={{ fontSize: 12, color: "#555", marginBottom: 8 }}>Puoi lasciare vuoti: nel diario inserirai i kg a mano.</div>
      {durata === 6 && <div style={{ fontSize: 12, color: "#58A6FF", marginBottom: 16 }}>Ritesta i massimali alla settimana 6 (AMRAP @85%).</div>}
      {variante === "pro" && <div style={{ fontSize: 11.5, color: "#71717A", marginBottom: 14, lineHeight: 1.5 }}>I secondari usano % del 1RM; il primario si allena a ramping fino a 2-3RM, senza calcoli.</div>}

      <div style={card}>
        {liftFields.map(({ lift, tipo }) => {
          const meta = LIFT_META[lift];
          if (!meta) return null;
          const isWbw = tipo === "weighted_bodyweight";
          return (
            <div key={lift} style={{ padding: "9px 0", borderBottom: "1px solid #1e1e22" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ flex: 1, fontSize: 13, color: "#ddd" }}>{meta.label}{isWbw ? " (1RM totale)" : ""}</span>
                <input type="number" inputMode="decimal" value={tm[lift] || ""}
                  onChange={e => setTm(p => ({ ...p, [lift]: e.target.value }))}
                  placeholder="—" style={{ ...inputStyle, width: 64, textAlign: "right" }} />
                <span style={{ fontSize: 12, color: "#555", width: 20 }}>kg</span>
              </div>
              {isWbw && (
                <div style={{ fontSize: 10.5, color: "#555", marginTop: 3, lineHeight: 1.4 }}>
                  Peso corporeo{bw ? ` (${bw} kg)` : ""} + zavorra massima
                </div>
              )}
            </div>
          );
        })}
      </div>

      <button onClick={avvia} style={btnPrimary}>
        Avvia {varLabel} — pianifica nel diario ▶
      </button>
      <button onClick={() => setStep(2)} style={{ ...btnGhost, display: "block", width: "100%", textAlign: "center", marginTop: 2 }}>← Indietro</button>
    </div>
  );
}
