// ─── TITANO 4 SETUP (ex Zulu) ─────────────────────────────────────────────────
// Wizard del protocollo Titano 4 (5 settimane + test · 4 sessioni/sett A/B).
// Alla conferma genera le sessioni nel diario via generaSessioniZulu.
// Con protocollo attivo mostra la schermata di gestione (stato + rimozione).

import { useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { SospendiRiprendi } from "../components/SospendiRiprendi.jsx";
import { avanzamentoProtocollo, etichettaAvanzamento, TIPI_PROTOCOLLO } from "../lib/progressoProtocollo.js";
import { ZULU_CLUSTER_PREDEFINITI, T4_PRO_COMPL_DEFAULT } from "../data/zulu.js";
import { generaSessioniZulu } from "../lib/scheduleZulu.js";
import { ClusterPicker } from "../components/ClusterPicker.jsx";

const GIORNI_NOMI = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"];

const card = { background: "#1C1C1F", borderRadius: 14, padding: 14, border: "1px solid #2A2A2E", marginBottom: 12 };
const sectionLabel = { fontSize: 10, fontWeight: 700, color: "#71717A", letterSpacing: 0.8, textTransform: "uppercase", marginBottom: 8, display: "block" };
const btnPrimary = { width: "100%", background: "#CFEF32", color: "#242428", border: "none", borderRadius: 12, padding: "14px", fontWeight: 800, fontSize: 15, cursor: "pointer", fontFamily: "inherit", marginTop: 4 };
const btnGhost = { background: "transparent", color: "#888", border: "none", padding: "11px 0", cursor: "pointer", fontSize: 13, fontWeight: 600, fontFamily: "inherit" };
const inputStyle = { background: "#141416", border: "1px solid #3A3A40", borderRadius: 8, padding: "9px 11px", color: "#fff", fontSize: 14, fontFamily: "inherit", outline: "none" };

const VARIANTI_T4 = [
  {
    id: "standard", titolo: "Standard",
    punti: ["Serie flessibili 3-5", "Sett. 1 e 4: 5-8 reps per l'ipertrofia", "Test massimali alla settimana 6"],
    schema: "W1: 3-5×5-8 @70/75%  W2: 3-5×5 @80%  W3: 3-5×3 @85%\nW4-5: replica W1-2  W6: Test",
  },
  {
    id: "vr1", titolo: "VR — Step 1 · Volume ridotto",
    punti: ["Reps ridotte nelle settimane pesanti", "80% → ×3 · 85% → ×1", "Per intermedi/avanzati"],
    schema: "W1: 3-5×5-8 @70/75%  W2: 3-5×3 @80%  W3: 3-5×1 @85%\nW4-5: replica W1-2  W6: Test",
  },
  {
    id: "vr2", titolo: "VR — Step 2 · Volume ridotto",
    punti: ["Reps e serie ridotte nelle settimane pesanti", "80-85% → 1-3 serie", "Quando anche lo Step 1 diventa difficile"],
    schema: "W1: 3-5×5-8 @70%  W2: 1-3×3 @80%  W3: 1-3×1 @85%\nW4-5: replica W1-2  W6: Test",
  },
  {
    id: "pro", titolo: "PRO — Primario + secondario",
    punti: ["Primario pesante a ramping fino a 2-3RM", "Secondario 3-5×8-10 @65→75%", "Stile RPE intuitivo con lavoro dinamico"],
    schema: "A¹: Panca (P) + Trazioni/Rematore (S)  B¹: Squat (P) + Stacco (S)\nA²: Trazioni/Rematore (P) + Panca (S)  B²: Stacco (P) + Squat (S)",
  },
];

// Lista modificabile di esercizi con input di aggiunta (per compl e cluster custom)
// Lista con etichetta sopra il ClusterPicker condiviso (ricerca + catalogo + testo libero)
function AddList({ label, colore = "#CFEF32", esercizi, onChange, placeholder = "Cerca o aggiungi esercizio..." }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ fontSize: 10, fontWeight: 700, color: colore, letterSpacing: 0.7, textTransform: "uppercase", marginBottom: 6 }}>{label}</div>
      <ClusterPicker esercizi={esercizi} onChange={onChange} accent={colore} placeholder={placeholder} maxH={170} />
    </div>
  );
}

// ─── Gestione protocollo attivo ───────────────────────────────────────────────

function ZuluGestione({ onClose }) {
  const { zuluState, setZuluState, sessions, setSessions, setView } = useAppContext();
  const [confermaRimuovi, setConfermaRimuovi] = useState(false);

  const { startDate, sessioneA = [], sessioneB = [], durataSettimane: totSett = 6 } = zuluState;
  const variante = zuluState.variante || "standard";
  const varLabel = variante === "vr1" ? "Titano 4/VR-1" : variante === "vr2" ? "Titano 4/VR-2" : variante === "pro" ? "Titano 4/PRO" : "Titano 4";
  const oggi = new Date().toISOString().slice(0, 10);
  const diffGiorni = Math.floor((new Date(oggi + "T12:00:00") - new Date(startDate + "T12:00:00")) / 86400000);
  const settimana = Math.min(Math.max(Math.floor(diffGiorni / 7) + 1, 1), totSett);
  const nonIniziato = diffGiorni < 0;
  const avanz = avanzamentoProtocollo(sessions, { tipi: TIPI_PROTOCOLLO.zulu, startDate, tot: totSett });
  const pct = nonIniziato ? 0 : avanz.pct;

  const rimuovi = () => {
    setSessions(prev => {
      const next = { ...prev };
      Object.keys(next).forEach(k => {
        if (next[k]?.tipoHybrid === "zulu" && k >= oggi) delete next[k];
      });
      return next;
    });
    setZuluState(null);
    onClose();
  };

  return (
    <div>
      <div style={{ fontSize: 10, fontWeight: 800, color: "#71717A", textTransform: "uppercase", letterSpacing: 1, marginBottom: 14 }}>
        Protocollo attivo
      </div>
      <div style={{ background: "#141416", border: "1px solid #2A2A2E", borderRadius: 14, padding: "18px 18px" }}>
        <div style={{ fontSize: 18, fontWeight: 800, color: "#fff", marginBottom: 3 }}>{varLabel}</div>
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

        {variante !== "pro" && (
          <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
            {[{ label: "SESSIONE A", colore: "#58A6FF", lista: sessioneA }, { label: "SESSIONE B", colore: "#F472B6", lista: sessioneB }].map(({ label, colore, lista }) => (
              <div key={label} style={{ flex: 1, background: "#0d0d0f", borderRadius: 10, padding: "10px 12px" }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: colore, letterSpacing: 0.7, marginBottom: 5 }}>{label}</div>
                {lista.map(e => <div key={e} style={{ fontSize: 11, color: "#bbb", marginBottom: 2 }}>{e}</div>)}
              </div>
            ))}
          </div>
        )}

        <button onClick={() => { setView("calendar"); onClose(); }}
          style={{ width: "100%", background: "#CFEF32", color: "#1a1a00", border: "none", borderRadius: 10, padding: "13px", fontWeight: 800, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
          Vai al diario
        </button>
      </div>

      <SospendiRiprendi state={zuluState} setState={setZuluState} tipi={["zulu"]} />

      <div style={{ marginTop: 16 }}>
        <button onClick={() => { if (confermaRimuovi) rimuovi(); else setConfermaRimuovi(true); }}
          style={{ width: "100%", background: confermaRimuovi ? "rgba(248,81,73,0.12)" : "transparent", border: confermaRimuovi ? "1px solid rgba(248,81,73,0.4)" : "none", borderRadius: 10, color: confermaRimuovi ? "#F85149" : "#555", fontSize: 12, fontWeight: confermaRimuovi ? 700 : 400, cursor: "pointer", fontFamily: "inherit", padding: confermaRimuovi ? "12px" : "8px" }}>
          {confermaRimuovi
            ? "Confermi? Le sessioni future verranno rimosse (i log passati restano)"
            : `Rimuovi protocollo ${varLabel}`}
        </button>
      </div>
    </div>
  );
}

// ─── Container ────────────────────────────────────────────────────────────────

export function ZuluSetupView({ onClose }) {
  const { zuluState, setZuluState, setSessions, setView } = useAppContext();

  const [step, setStep] = useState(0);
  const [variante, setVariante] = useState("standard");
  const [durata, setDurata] = useState(6);
  const [manipSerie, setManipSerie] = useState("nessuna");
  const [reps853, setReps853] = useState(false);
  const [clusterId, setClusterId] = useState(null);
  const [esercizi, setEsercizi] = useState([]);
  const [sessioneA, setSessioneA] = useState([]);
  const [sessioneB, setSessioneB] = useState([]);
  const [complA, setComplA] = useState([]);
  const [complB, setComplB] = useState([]);
  const [pullEx, setPullEx] = useState("Trazioni zavorrate");
  const [giorni, setGiorni] = useState([]);
  const [riferimenti, setRiferimenti] = useState({});

  if (zuluState) return <ZuluGestione onClose={onClose} />;

  const isPro = variante === "pro";

  const selectPreset = (c) => {
    setClusterId(c.id);
    setEsercizi([...c.A, ...c.B]);
    setSessioneA(c.A);
    setSessioneB(c.B);
  };

  const selectCustom = () => {
    if (clusterId !== "custom") {
      setClusterId("custom");
      setEsercizi([]);
      setSessioneA([]);
      setSessioneB([]);
    }
  };

  const toggleAB = (nome, side) => {
    if (side === "A") {
      setSessioneA(p => p.includes(nome) ? p : [...p, nome]);
      setSessioneB(p => p.filter(e => e !== nome));
    } else {
      setSessioneB(p => p.includes(nome) ? p : [...p, nome]);
      setSessioneA(p => p.filter(e => e !== nome));
    }
  };

  const toggleGiorno = (i) => {
    setGiorni(prev => prev.includes(i)
      ? prev.filter(g => g !== i)
      : [...prev, i].sort((a, b) => a - b));
  };

  // Tutti gli esercizi che compaiono nel programma (per il passo pesi)
  const getAllExercises = () => {
    const all = isPro
      ? ["Panca piana", "Squat", "Stacco da terra", pullEx]
      : [...sessioneA, ...sessioneB];
    [...complA, ...complB].forEach(n => { if (!all.includes(n)) all.push(n); });
    return all;
  };

  const avvia = () => {
    const allEx = getAllExercises();
    const refs = {};
    allEx.forEach(nome => {
      const v = Number(riferimenti[nome]);
      if (v > 0) refs[nome] = v;
    });

    const today = new Date();
    const todayDow = (today.getDay() + 6) % 7;
    const daysUntil = (giorni[0] - todayDow + 7) % 7;
    const startD = new Date(today);
    startD.setDate(startD.getDate() + daysUntil);
    const startDate = startD.toISOString().slice(0, 10);

    const state = {
      tipo: "zulu", variante,
      cluster: isPro ? [] : esercizi,
      sessioneA: isPro ? [] : sessioneA,
      sessioneB: isPro ? [] : sessioneB,
      complA, complB,
      ...(isPro ? { pullEx } : {}),
      ...(variante === "standard" && manipSerie !== "nessuna" ? { manipSerie } : {}),
      ...(!isPro && reps853 ? { reps853: true } : {}),
      riferimenti: refs, giorni, startDate,
      durataSettimane: durata,
    };

    setSessions(prev => ({ ...prev, ...generaSessioniZulu(state) }));
    setZuluState(state);
    setView("calendar"); onClose();
  };

  // ── Step 0: intro + variante + durata ──
  if (step === 0) return (
    <div>
      <div style={{ fontSize: 11, fontWeight: 700, color: "#CFEF32", letterSpacing: 1, textTransform: "uppercase", marginBottom: 6 }}>Protocollo</div>
      <div style={{ fontSize: 26, fontWeight: 900, color: "#fff", letterSpacing: -0.5, marginBottom: 2 }}>TITANO 4</div>
      <div style={{ fontSize: 13, color: "#71717A", marginBottom: 14, lineHeight: 1.5 }}>
        Forza/ipertrofia · 4 sessioni/settimana (A×2 + B×2)
      </div>
      <div style={{ fontSize: 12.5, color: "#71717A", marginBottom: 18, lineHeight: 1.6 }}>
        5 settimane di allenamento + 1 di test. Si adatta bene ai programmi con due allenamenti giornalieri e può essere usato insieme ad altri sport.
      </div>

      <span style={sectionLabel}>Variante</span>
      {VARIANTI_T4.map(v => (
        <button key={v.id} onClick={() => setVariante(v.id)}
          style={{
            display: "flex", gap: 12, padding: "14px", marginBottom: 10,
            background: variante === v.id ? "rgba(207,240,50,0.08)" : "#1C1C1F",
            border: `2px solid ${variante === v.id ? "#CFEF32" : "#2A2A2E"}`,
            borderRadius: 12, cursor: "pointer", textAlign: "left",
            width: "100%", fontFamily: "inherit", boxSizing: "border-box",
          }}>
          <div style={{
            width: 18, height: 18, borderRadius: "50%", marginTop: 2, flexShrink: 0,
            border: `2px solid ${variante === v.id ? "#CFEF32" : "#444"}`,
            background: variante === v.id ? "#CFEF32" : "transparent",
          }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 15, fontWeight: 800, color: "#fff", marginBottom: 5 }}>{v.titolo}</div>
            {v.punti.map(p => (
              <div key={p} style={{ fontSize: 12, color: "#888", marginBottom: 2 }}>· {p}</div>
            ))}
            <div style={{ fontSize: 10.5, color: "#555", marginTop: 7, fontFamily: "monospace", lineHeight: 1.6, whiteSpace: "pre-line" }}>{v.schema}</div>
          </div>
        </button>
      ))}

      <span style={{ ...sectionLabel, marginTop: 8 }}>Durata</span>
      <div style={{ display: "flex", gap: 10, marginBottom: 8 }}>
        {[{ val: 6, label: "6 settimane", desc: "5 + 1 test" }, { val: 3, label: "3 settimane", desc: "Senza test" }].map(opt => (
          <button key={opt.val} onClick={() => setDurata(opt.val)}
            style={{ flex: 1, padding: "12px", borderRadius: 10, border: `1px solid ${durata === opt.val ? "#CFEF32" : "#3A3A40"}`, background: durata === opt.val ? "rgba(207,240,50,0.12)" : "#242428", cursor: "pointer", fontFamily: "inherit", textAlign: "center" }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: durata === opt.val ? "#CFEF32" : "#aaa" }}>{opt.label}</div>
            <div style={{ fontSize: 11, color: "#71717A", marginTop: 2 }}>{opt.desc}</div>
          </button>
        ))}
      </div>
      <div style={{ fontSize: 11.5, color: "#71717A", marginBottom: 16, lineHeight: 1.5 }}>
        {durata === 3
          ? "Blocco breve, utile nei cicli periodizzati. Nei blocchi da 3 settimane non si eseguono i test."
          : "Settimana 6: test dei massimali, un sollevamento per giornata."}
      </div>

      {!isPro && (
        <>
          <span style={sectionLabel}>Ripetizioni settimane 1 e 4</span>
          <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
            {[
              { val: false, label: "5-8 reps", desc: "Range flessibile" },
              { val: true, label: "Opzione 8/5/3", desc: "8 reps fisse" },
            ].map(o => (
              <button key={String(o.val)} onClick={() => setReps853(o.val)}
                style={{ flex: 1, padding: "10px 6px", borderRadius: 10, border: `1px solid ${reps853 === o.val ? "#CFEF32" : "#3A3A40"}`, background: reps853 === o.val ? "rgba(207,240,50,0.12)" : "#242428", cursor: "pointer", fontFamily: "inherit", textAlign: "center" }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: reps853 === o.val ? "#CFEF32" : "#aaa" }}>{o.label}</div>
                <div style={{ fontSize: 10, color: "#71717A", marginTop: 2 }}>{o.desc}</div>
              </button>
            ))}
          </div>
          <div style={{ fontSize: 11.5, color: "#71717A", marginBottom: 16, lineHeight: 1.5 }}>
            Con l'opzione 8/5/3 le settimane 1 e 4 usano serie da 8 ripetizioni per massimizzare l'ipertrofia e la costruzione della base di forza (poi 5 reps nelle sett. 2 e 5, 3 reps nella 3).
          </div>
        </>
      )}

      {variante === "standard" && (
        <>
          <span style={sectionLabel}>Manipolazione delle serie (facoltativa)</span>
          <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
            {[
              { id: "nessuna", label: "Nessuna", desc: "Serie flessibili 3-5" },
              { id: "asc", label: "Ascendenti", desc: "3→4→5→3→4" },
              { id: "desc", label: "Discendenti", desc: "5→4→3→5→4" },
            ].map(m => (
              <button key={m.id} onClick={() => setManipSerie(m.id)}
                style={{ flex: 1, padding: "10px 4px", borderRadius: 10, border: `1px solid ${manipSerie === m.id ? "#CFEF32" : "#3A3A40"}`, background: manipSerie === m.id ? "rgba(207,240,50,0.12)" : "#242428", cursor: "pointer", fontFamily: "inherit", textAlign: "center" }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: manipSerie === m.id ? "#CFEF32" : "#aaa" }}>{m.label}</div>
                <div style={{ fontSize: 10, color: "#71717A", marginTop: 2 }}>{m.desc}</div>
              </button>
            ))}
          </div>
        </>
      )}

      <button onClick={() => setStep(1)} style={btnPrimary}>Continua →</button>
      <button onClick={onClose} style={{ ...btnGhost, display: "block", width: "100%", textAlign: "center", marginTop: 2 }}>← Indietro</button>
    </div>
  );

  // ── Step 1 (PRO): trazione + complementari ──
  if (step === 1 && isPro) {
    const setDefaults = () => {
      if (!complA.length && !complB.length) {
        setComplA(T4_PRO_COMPL_DEFAULT.A);
        setComplB(T4_PRO_COMPL_DEFAULT.B);
      }
    };
    return (
      <div>
        <div style={{ fontSize: 20, fontWeight: 900, color: "#fff", marginBottom: 4 }}>PRO — configurazione</div>
        <div style={{ fontSize: 13, color: "#71717A", marginBottom: 18, lineHeight: 1.5 }}>
          Ogni sessione: primario a ramping 2-3RM + un secondario 3-5×8-10 + complementari.
        </div>

        <span style={sectionLabel}>Tirata (primario A² / secondario A¹)</span>
        <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
          {["Trazioni zavorrate", "Rematore bilanciere"].map(p => (
            <button key={p} onClick={() => setPullEx(p)}
              style={{ flex: 1, padding: "12px", borderRadius: 10, border: `1px solid ${pullEx === p ? "#CFEF32" : "#3A3A40"}`, background: pullEx === p ? "rgba(207,240,50,0.12)" : "#242428", cursor: "pointer", fontFamily: "inherit", textAlign: "center" }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: pullEx === p ? "#CFEF32" : "#aaa" }}>{p}</div>
            </button>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
          <span style={{ ...sectionLabel, marginBottom: 0 }}>Complementari (facoltativi)</span>
          <button onClick={setDefaults}
            style={{ background: "transparent", border: "1px solid rgba(207,240,50,0.4)", borderRadius: 8, color: "#CFEF32", fontSize: 11, fontWeight: 700, padding: "5px 10px", cursor: "pointer", fontFamily: "inherit" }}>
            Usa consigliati
          </button>
        </div>
        <div style={{ fontSize: 11.5, color: "#71717A", marginBottom: 10, lineHeight: 1.5 }}>
          3-5×8-10 @65→70→75%. Consigliati — A: spinte sopra la testa con manubri, trazioni supine · B: iperestensioni, Ab Triad.
        </div>
        <AddList label="Compl A (giorni A¹ e A²)" colore="#58A6FF" esercizi={complA} onChange={setComplA} />
        <AddList label="Compl B (giorni B¹ e B²)" colore="#F472B6" esercizi={complB} onChange={setComplB} />

        <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 8 }}>
          <button onClick={() => setStep(0)} style={{ ...btnGhost, flexShrink: 0 }}>← Indietro</button>
          <button onClick={() => setStep(3)}
            style={{ flex: 1, background: "#CFEF32", color: "#242428", border: "none", borderRadius: 12, padding: "13px", fontWeight: 800, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
            Avanti →
          </button>
        </div>
      </div>
    );
  }

  // ── Step 1: cluster ──
  if (step === 1) {
    const canProceed = clusterId && esercizi.length >= 2;
    return (
      <div>
        <div style={{ fontSize: 20, fontWeight: 900, color: "#fff", marginBottom: 4 }}>Cluster esercizi</div>
        <div style={{ fontSize: 13, color: "#71717A", marginBottom: 20, lineHeight: 1.5 }}>
          Giorni A (1 e 4) e giorni B (2 e 5). Scegli un cluster o creane uno tuo.
        </div>

        {ZULU_CLUSTER_PREDEFINITI.map(c => (
          <button key={c.id} onClick={() => selectPreset(c)}
            style={{
              display: "flex", gap: 12, padding: "12px 14px", marginBottom: 8,
              background: clusterId === c.id ? "rgba(207,240,50,0.08)" : "#1C1C1F",
              border: `2px solid ${clusterId === c.id ? "#CFEF32" : "#2A2A2E"}`,
              borderRadius: 12, cursor: "pointer", textAlign: "left",
              width: "100%", fontFamily: "inherit", boxSizing: "border-box", alignItems: "flex-start",
            }}>
            <div style={{
              width: 16, height: 16, borderRadius: "50%", marginTop: 3, flexShrink: 0,
              border: `2px solid ${clusterId === c.id ? "#CFEF32" : "#444"}`,
              background: clusterId === c.id ? "#CFEF32" : "transparent",
            }} />
            <div>
              <div style={{ fontSize: 12.5, color: "#ddd", lineHeight: 1.5 }}>
                <span style={{ color: "#58A6FF", fontWeight: 700 }}>A: </span>{c.A.join(" / ")}
              </div>
              <div style={{ fontSize: 12.5, color: "#ddd", lineHeight: 1.5 }}>
                <span style={{ color: "#F472B6", fontWeight: 700 }}>B: </span>{c.B.join(" / ")}
              </div>
              {c.tag && <div style={{ fontSize: 10, color: "#3FB950", fontWeight: 600, marginTop: 3 }}>{c.tag}</div>}
            </div>
          </button>
        ))}

        <button onClick={selectCustom}
          style={{
            display: "flex", gap: 12, padding: "12px 14px", marginBottom: clusterId === "custom" ? 6 : 18,
            background: clusterId === "custom" ? "rgba(207,240,50,0.08)" : "#1C1C1F",
            border: `2px ${clusterId === "custom" ? "solid #CFEF32" : "dashed #3A3A40"}`,
            borderRadius: 12, cursor: "pointer", textAlign: "left",
            width: "100%", fontFamily: "inherit", boxSizing: "border-box", alignItems: "center",
          }}>
          <div style={{
            width: 16, height: 16, borderRadius: "50%", flexShrink: 0,
            border: `2px solid ${clusterId === "custom" ? "#CFEF32" : "#444"}`,
            background: clusterId === "custom" ? "#CFEF32" : "transparent",
          }} />
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>Personalizzato</div>
            <div style={{ fontSize: 11, color: "#666" }}>Scegli tu gli esercizi</div>
          </div>
        </button>

        {clusterId === "custom" && (
          <AddList label="Esercizi del cluster" esercizi={esercizi}
            onChange={(next) => {
              // bilanciamento automatico: i nuovi vanno nella sessione più corta
              const added = next.filter(n => !esercizi.includes(n));
              const removed = esercizi.filter(n => !next.includes(n));
              setEsercizi(next);
              if (added.length) {
                const n = added[0];
                if (sessioneA.length <= sessioneB.length) setSessioneA(p => [...p, n]);
                else setSessioneB(p => [...p, n]);
              }
              if (removed.length) {
                setSessioneA(p => p.filter(e => !removed.includes(e)));
                setSessioneB(p => p.filter(e => !removed.includes(e)));
              }
            }} />
        )}

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <button onClick={() => setStep(0)} style={{ ...btnGhost, flexShrink: 0 }}>← Indietro</button>
          <button onClick={() => setStep(2)} disabled={!canProceed}
            style={{ flex: 1, background: canProceed ? "#CFEF32" : "#2A2A2E", color: canProceed ? "#242428" : "#555", border: "none", borderRadius: 12, padding: "13px", fontWeight: 800, fontSize: 14, cursor: canProceed ? "pointer" : "default", fontFamily: "inherit" }}>
            Avanti →
          </button>
        </div>
      </div>
    );
  }

  // ── Step 2: split A/B + complementari ──
  if (step === 2) {
    const canProceed = sessioneA.length >= 1 && sessioneB.length >= 1;
    return (
      <div>
        <div style={{ fontSize: 20, fontWeight: 900, color: "#fff", marginBottom: 4 }}>Sessioni A / B</div>
        <div style={{ fontSize: 13, color: "#71717A", marginBottom: 20, lineHeight: 1.5 }}>
          Ogni settimana allenerai A due volte e B due volte. Assegna ogni esercizio a una sessione.
        </div>

        <div style={card}>
          {esercizi.map(nome => {
            const inA = sessioneA.includes(nome);
            const inB = sessioneB.includes(nome);
            return (
              <div key={nome} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderBottom: "1px solid #1e1e22" }}>
                <span style={{ flex: 1, fontSize: 13, color: "#ddd" }}>{nome}</span>
                <div style={{ display: "flex", gap: 6 }}>
                  <button onClick={() => toggleAB(nome, "A")}
                    style={{ padding: "6px 14px", borderRadius: 8, border: `2px solid ${inA ? "#58A6FF" : "#3A3A40"}`, background: inA ? "rgba(88,166,255,0.12)" : "transparent", color: inA ? "#58A6FF" : "#555", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
                    A
                  </button>
                  <button onClick={() => toggleAB(nome, "B")}
                    style={{ padding: "6px 14px", borderRadius: 8, border: `2px solid ${inB ? "#F472B6" : "#3A3A40"}`, background: inB ? "rgba(244,114,182,0.12)" : "transparent", color: inB ? "#F472B6" : "#555", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
                    B
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          {[{ label: "SESSIONE A", colore: "#58A6FF", lista: sessioneA }, { label: "SESSIONE B", colore: "#F472B6", lista: sessioneB }].map(({ label, colore, lista }) => (
            <div key={label} style={{ flex: 1, background: "#141416", borderRadius: 10, padding: "10px 12px" }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: colore, letterSpacing: 0.7, marginBottom: 5 }}>{label}</div>
              {lista.length === 0
                ? <div style={{ fontSize: 11, color: "#444" }}>Nessuno</div>
                : lista.map(e => <div key={e} style={{ fontSize: 11, color: "#bbb", marginBottom: 2 }}>{e}</div>)}
            </div>
          ))}
        </div>

        <span style={sectionLabel}>Lavoro complementare (facoltativo)</span>
        <div style={{ fontSize: 11.5, color: "#71717A", marginBottom: 10, lineHeight: 1.5 }}>
          3-5×8-10 · @65% (sett. 1 e 4) → 70% (2 e 5) → 75% (3 e 6). Concentrati sui punti deboli: bicipiti, presa, addominali o altro. Recupero 2'-3'.
        </div>
        <AddList label="Compl A (giorni A)" colore="#58A6FF" esercizi={complA} onChange={setComplA} />
        <AddList label="Compl B (giorni B)" colore="#F472B6" esercizi={complB} onChange={setComplB} />

        <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 8 }}>
          <button onClick={() => setStep(1)} style={{ ...btnGhost, flexShrink: 0 }}>← Indietro</button>
          <button onClick={() => setStep(3)} disabled={!canProceed}
            style={{ flex: 1, background: canProceed ? "#CFEF32" : "#2A2A2E", color: canProceed ? "#242428" : "#555", border: "none", borderRadius: 12, padding: "13px", fontWeight: 800, fontSize: 14, cursor: canProceed ? "pointer" : "default", fontFamily: "inherit" }}>
            Avanti →
          </button>
        </div>
      </div>
    );
  }

  // ── Step 3: giorni ──
  if (step === 3) {
    const canProceed = giorni.length === 4;
    return (
      <div>
        <div style={{ fontSize: 20, fontWeight: 900, color: "#fff", marginBottom: 4 }}>Giorni di allenamento</div>
        <div style={{ fontSize: 13, color: "#71717A", marginBottom: 22, lineHeight: 1.5 }}>
          Seleziona 4 giorni a settimana: A¹ · B¹ · A² · B² in ordine. ({giorni.length}/4)
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 24 }}>
          {GIORNI_NOMI.map((g, i) => {
            const sel = giorni.includes(i);
            const disab = !sel && giorni.length >= 4;
            return (
              <button key={g} onClick={() => !disab && toggleGiorno(i)}
                style={{ padding: "10px 14px", borderRadius: 8, border: `1px solid ${sel ? "#CFEF32" : "#3A3A40"}`, background: sel ? "rgba(207,240,50,0.15)" : "#242428", color: sel ? "#CFEF32" : disab ? "#3A3A40" : "#aaa", fontWeight: 700, fontSize: 13, cursor: disab ? "default" : "pointer", fontFamily: "inherit" }}>
                {g}
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <button onClick={() => setStep(isPro ? 1 : 2)} style={{ ...btnGhost, flexShrink: 0 }}>← Indietro</button>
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
      <div style={{ fontSize: 12, color: "#555", marginBottom: 8 }}>Puoi lasciare vuoti: nel diario inserirai i kg a mano.</div>
      {durata === 6 && <div style={{ fontSize: 12, color: "#58A6FF", marginBottom: 16 }}>Ritesta i massimali alla settimana 6.</div>}

      <div style={card}>
        {allEx.map(nome => (
          <div key={nome} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderBottom: "1px solid #1e1e22" }}>
            <span style={{ flex: 1, fontSize: 13, color: "#ddd" }}>{nome}</span>
            <input
              type="number"
              inputMode="decimal"
              value={riferimenti[nome] || ""}
              onChange={e => setRiferimenti(p => ({ ...p, [nome]: e.target.value }))}
              placeholder="—"
              style={{ ...inputStyle, width: 64, textAlign: "right" }}
            />
            <span style={{ fontSize: 12, color: "#555", width: 20 }}>kg</span>
          </div>
        ))}
      </div>

      <button onClick={avvia} style={btnPrimary}>
        Avvia {variante === "standard" ? "Titano 4" : `Titano 4/${variante === "pro" ? "PRO" : variante === "vr1" ? "VR-1" : "VR-2"}`} — pianifica nel diario ▶
      </button>
      <button onClick={() => setStep(3)} style={{ ...btnGhost, display: "block", width: "100%", textAlign: "center", marginTop: 2 }}>← Indietro</button>
    </div>
  );
}
