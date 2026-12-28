// ─── PANNELLO WOD ────────────────────────────────────────────────────────────
// Selezione WOD + timer + risultati. Non è più una modale: vive dentro la vista
// Condizionamento come una delle sue categorie, perché risponde alla stessa
// domanda delle altre ("che lavoro metabolico faccio oggi?"). Lo stato resta in
// `conditioningModal` nel contesto: ci vive anche il timer, che deve sopravvivere
// ai re-render mentre gira.
import { testoEn } from "../lib/nomiEsercizi.js";
import { useState, useRef, useEffect } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { FAMOUS_WODS, generateRandomWOD, wodToTimerConfig } from "../data/wods.js";
import { setTimerSession } from "../lib/timerStore.js";
import { conditioningScalingAdvice } from "../lib/calc.js";
import { deepClone } from "../lib/storage.js";
import { sectionColor } from "../lib/tokens.js";
import { sbloccaAudio, beep } from "../lib/suonoTimer.js";

const isTimeBased = wod => wod.tipo === "For Time" || wod.tipo === "Chipper";
const formatResult = r => r.risultato.tipo === "time"
  ? `${r.risultato.min}:${String(r.risultato.sec).padStart(2, "0")}`
  : `${r.risultato.rounds} round${r.risultato.reps ? ` +${r.risultato.reps}` : ""}`;

// Colore per tipo di WOD: distinguibile a colpo d'occhio nella griglia.
const TIPO_COLORI = {
  "AMRAP": sectionColor.timer,
  "For Time": sectionColor.hic,
  "EMOM": sectionColor.endurance,
  "Chipper": sectionColor.se,
};
const tipoColore = tipo => TIPO_COLORI[tipo] || "#CFEF32";

// Miglior risultato storico per un WOD: tempo minimo (For Time) o round massimi (AMRAP).
// Il "valore" ordina: per il tempo meno è meglio, per i round più è meglio.
function bestResult(wodLog, wodId) {
  let best = null, bestVal = null;
  for (const entries of Object.values(wodLog)) {
    for (const e of entries) {
      if (e.wodId !== wodId) continue;
      const val = e.risultato.tipo === "time"
        ? -(e.risultato.min * 60 + e.risultato.sec)
        : e.risultato.rounds * 1000 + (e.risultato.reps || 0);
      if (bestVal === null || val > bestVal) { bestVal = val; best = e; }
    }
  }
  return best;
}

// ── WodTimer — definito FUORI da ConditioningModal ────────────────────────────
// Motivo: componenti definiti dentro una funzione React perdono la loro identity
// ad ogni render del genitore (React li tratta come nuovi tipi) → unmount+mount
// invece di update → timer multipli accumulati. Qui è un modulo stabile.
// Il timer parte con PREP_SEC di preparazione: timerStartTs viene messo nel
// futuro, quindi elapsed è negativo durante la fase "preparati".
const PREP_SEC = 10;

function WodTimer({ wod, conditioningModal, setConditioningModal }) {
  const isCountdown = wod.tipo === "AMRAP" || wod.tipo === "EMOM";
  const totalSec = (wod.durataMin || 0) * 60;
  const roundSec = 60;
  const running = !!conditioningModal?.timerRunning;
  const startTs = conditioningModal?.timerStartTs ?? null;
  const marks = conditioningModal?.rounds || [];
  const setRunning = (v) => setConditioningModal(p => ({ ...p, timerRunning: typeof v === "function" ? v(p?.timerRunning) : v }));
  const [elapsed, setElapsed] = useState(() => !startTs ? 0 : running ? Math.floor((Date.now() - startTs) / 1000) : (conditioningModal?.timerFermoA ?? 0));
  const beepedRef = useRef(new Set());

  useEffect(() => {
    if (startTs && !running) return;
    if (startTs) setElapsed(Math.floor((Date.now() - startTs) / 1000));
  }, [startTs]);

  // Il punto in cui è fermo: senza, uscire e rientrare contava anche la pausa
  useEffect(() => {
    if (startTs && !running) setConditioningModal(p => (p?.timerFermoA === elapsed ? p : { ...p, timerFermoA: elapsed }));
  }, [startTs, running, elapsed]);

  useEffect(() => {
    if (!running || !startTs) return;
    const tick = () => setElapsed(Math.floor((Date.now() - startTs) / 1000));
    const id = setInterval(tick, 250);
    const onVis = () => { if (document.visibilityState === "visible") tick(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", onVis); };
  }, [running, startTs]);

  useEffect(() => {
    if (!running) return;
    const key = `${elapsed}`;
    // Fase preparazione: beep sugli ultimi 3 secondi, beep "via!" allo zero.
    if (elapsed < 0) {
      if (-elapsed <= 3 && !beepedRef.current.has("prep:" + key)) { beepedRef.current.add("prep:" + key); beep(1100, 120); }
      return;
    }
    if (elapsed === 0 && !beepedRef.current.has("go")) { beepedRef.current.add("go"); beep(880, 350); }
    if (isCountdown) {
      const remaining = wod.tipo === "EMOM" ? (roundSec - (elapsed % roundSec)) % roundSec : totalSec - elapsed;
      if (remaining === 3 && !beepedRef.current.has("warn:" + key)) { beepedRef.current.add("warn:" + key); beep(1100, 120); }
      // Col telefono bloccato i secondi saltano: lo zero esatto può non passare mai
      if (totalSec > 0 && elapsed >= totalSec) {
        if (!beepedRef.current.has("end")) { beepedRef.current.add("end"); beep(440, 500); }
        setRunning(false);
      } else if (remaining === 0 && elapsed > 0) {
        if (wod.tipo === "EMOM" && elapsed < totalSec) { if (!beepedRef.current.has("round:" + key)) { beepedRef.current.add("round:" + key); beep(660, 250); } }
        else if (!beepedRef.current.has("end:" + key)) { beepedRef.current.add("end:" + key); beep(440, 500); setRunning(false); }
      }
    }
  }, [elapsed, running]);

  const reset = () => { setConditioningModal(p => ({ ...p, timerRunning: false, timerStartTs: null, rounds: [] })); setElapsed(0); beepedRef.current = new Set(); };
  const fmt = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, s) % 60).padStart(2, "0")}`;

  const colore = tipoColore(wod.tipo);
  const inPrep = startTs !== null && elapsed < 0;
  const scaduto = wod.tipo === "AMRAP" && startTs !== null && elapsed >= totalSec;

  let display, sub, frazione = null, coloreDisplay = running ? colore : "#e8e8e8";
  if (inPrep) {
    display = String(-elapsed);
    sub = "preparati…";
    frazione = (PREP_SEC + elapsed) / PREP_SEC;
    coloreDisplay = "#F0883E";
  } else if (isCountdown) {
    const remaining = wod.tipo === "EMOM" ? (roundSec - (elapsed % roundSec)) % roundSec : totalSec - elapsed;
    display = fmt(remaining);
    sub = wod.tipo === "EMOM" ? `Round ${Math.floor(elapsed / roundSec) + 1} di ${wod.durataMin}` : "tempo rimanente";
    frazione = totalSec > 0 ? Math.min(1, Math.max(0, elapsed) / totalSec) : 0;
    if (scaduto) { display = "0:00"; sub = "tempo scaduto"; frazione = 1; }
  } else {
    display = fmt(elapsed);
    sub = "tempo trascorso — fermalo al traguardo";
  }

  // Contatore round per gli AMRAP: tap a ogni giro, split dell'ultimo round.
  const addRound = () => setConditioningModal(p => ({ ...p, rounds: [...(p?.rounds || []), elapsed] }));
  const lastSplit = marks.length ? marks[marks.length - 1] - (marks.length > 1 ? marks[marks.length - 2] : 0) : null;
  const showRoundCounter = wod.tipo === "AMRAP" && startTs !== null && !inPrep;

  return (
    <div style={{ marginTop: 12, padding: "18px 14px 14px", background: "#0A0A0B", borderRadius: 12, border: `1px solid ${running ? (inPrep ? "#F0883E66" : colore + "66") : "#2A2A2E"}`, textAlign: "center", transition: "border-color 300ms ease" }}>
      <div style={{ color: inPrep ? "#F0883E" : "#71717A", fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>
        {inPrep ? "Preparati" : isCountdown ? "Countdown" : "Cronometro"}
      </div>
      <div style={{ color: coloreDisplay, fontSize: 52, fontWeight: 900, fontVariantNumeric: "tabular-nums", lineHeight: 1, letterSpacing: -1, transition: "color 300ms ease" }}>{display}</div>
      <div style={{ color: "#71717A", fontSize: 11.5, marginTop: 6 }}>{sub}</div>

      {/* Barra progresso per prep e countdown */}
      {frazione !== null && (
        <div style={{ height: 4, background: "#1E1E22", borderRadius: 2, marginTop: 12, overflow: "clip" }}>
          <div style={{ height: "100%", width: `${frazione * 100}%`, background: inPrep ? "#F0883E" : colore, borderRadius: 2, transition: "width 300ms linear" }} />
        </div>
      )}

      {/* Contatore round: pulsantone tap-to-count, impossibile mancarlo */}
      {showRoundCounter && (
        <button onClick={addRound} disabled={!running || scaduto}
          style={{ width: "100%", marginTop: 12, padding: "14px 10px", background: (!running || scaduto) ? "#141416" : `${colore}14`, border: `1px dashed ${(!running || scaduto) ? "#2A2A2E" : colore + "88"}`, borderRadius: 12, cursor: (!running || scaduto) ? "default" : "pointer", fontFamily: "inherit", transition: "all 150ms ease" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12 }}>
            <span style={{ fontSize: 34, fontWeight: 900, color: (!running || scaduto) ? "#71717A" : colore, fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>{marks.length}</span>
            <span style={{ textAlign: "left" }}>
              <span style={{ display: "block", fontSize: 12, fontWeight: 800, color: (!running || scaduto) ? "#71717A" : "#ddd", textTransform: "uppercase", letterSpacing: 0.5 }}>
                {scaduto ? "round completati" : "+ Round"}
              </span>
              <span style={{ display: "block", fontSize: 10.5, color: "#5f5e5a", marginTop: 1 }}>
                {scaduto ? "già nel campo risultato" : lastSplit !== null ? `ultimo giro: ${fmt(lastSplit)}` : "tocca a ogni giro completato"}
              </span>
            </span>
          </div>
        </button>
      )}

      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        {/* Prima il comando, poi l'audio: se lo sblocco audio fallisce (su iOS
            può succedere) la pausa è già stata applicata. */}
        <button onClick={() => { setConditioningModal(p => { const nowRunning = !p?.timerRunning; return { ...p, timerWodId: wod.id, timerRunning: nowRunning, timerStartTs: nowRunning ? (p?.timerStartTs ? Date.now() - elapsed * 1000 : Date.now() + PREP_SEC * 1000) : p?.timerStartTs }; }); sbloccaAudio(); }}
          style={{ flex: 2, background: running ? "#2A2A2E" : colore, color: running ? "#aaa" : "#0A0A0B", border: "none", borderRadius: 10, padding: "12px", fontWeight: 900, fontSize: 14, cursor: "pointer", fontFamily: "inherit", transition: "all 200ms ease" }}>
          {running ? "⏸ Pausa" : startTs ? "▶ Riprendi" : "▶ Avvia"}
        </button>
        <button onClick={reset}
          style={{ flex: 1, background: "transparent", color: "#71717A", border: "1px solid #3A3A40", borderRadius: 10, padding: "12px", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
          ↺ Reset
        </button>
      </div>
    </div>
  );
}

// ── ResultInput — definito FUORI da ConditioningModal per la stessa ragione ──
function ResultInput({ wod, onSave, suggestedRounds = 0 }) {
  const [scaling, setScaling] = useState("rx");
  const [min, setMin] = useState("");
  const [sec, setSec] = useState("");
  const [rounds, setRounds] = useState("");
  const [reps, setReps] = useState("");
  // I round contati col tap durante l'AMRAP finiscono già compilati qui.
  useEffect(() => { if (suggestedRounds > 0) setRounds(String(suggestedRounds)); }, [suggestedRounds]);
  const timeBased = isTimeBased(wod);
  const intero = v => Math.max(0, Math.floor(Number(v) || 0));
  const totSec = intero(min) * 60 + intero(sec);
  // 0:00 sarebbe il miglior tempo di sempre
  const canSave = timeBased ? totSec > 0 : intero(rounds) + intero(reps) > 0;
  const doSave = () => {
    const risultato = timeBased
      ? { tipo: "time", min: Math.floor(totSec / 60), sec: totSec % 60 }
      : { tipo: "rounds", rounds: intero(rounds), reps: intero(reps) };
    onSave(wod, scaling, risultato);
    setMin(""); setSec(""); setRounds(""); setReps("");
  };
  const inputStyle = { width: 64, background: "#1A1A1E", border: "1px solid #3A3A40", borderRadius: 8, color: "#fff", fontSize: 15, fontWeight: 700, padding: "9px 8px", fontFamily: "inherit", boxSizing: "border-box", textAlign: "center", fontVariantNumeric: "tabular-nums" };
  return (
    <div style={{ marginTop: 10, padding: "12px 14px", background: "#0A0A0B", borderRadius: 12, border: "1px solid #2A2A2E" }}>
      <div style={{ color: "#71717A", fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: 1, marginBottom: 10 }}>Salva risultato</div>
      <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
        <button onClick={() => setScaling("rx")} style={{ flex: 1, padding: "7px 4px", borderRadius: 8, border: "1px solid " + (scaling === "rx" ? "#3FB950" : "#2A2A2E"), background: scaling === "rx" ? "rgba(63,185,80,0.15)" : "transparent", color: scaling === "rx" ? "#3FB950" : "#666", fontWeight: 800, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>RX</button>
        <button onClick={() => setScaling("scaled")} style={{ flex: 1, padding: "7px 4px", borderRadius: 8, border: "1px solid " + (scaling === "scaled" ? "#58A6FF" : "#2A2A2E"), background: scaling === "scaled" ? "rgba(88,166,255,0.15)" : "transparent", color: scaling === "scaled" ? "#58A6FF" : "#666", fontWeight: 800, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>Scaled</button>
      </div>
      {timeBased ? (
        <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 10, justifyContent: "center" }}>
          <input type="number" min={0} placeholder="0" value={min} onChange={e => setMin(e.target.value)} style={inputStyle} />
          <span style={{ color: "#71717A", fontSize: 12 }}>min</span>
          <input type="number" min={0} max={59} placeholder="00" value={sec} onChange={e => setSec(e.target.value)} style={inputStyle} />
          <span style={{ color: "#71717A", fontSize: 12 }}>sec</span>
        </div>
      ) : (
        <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 10, justifyContent: "center" }}>
          <input type="number" min={0} placeholder="0" value={rounds} onChange={e => setRounds(e.target.value)} style={inputStyle} />
          <span style={{ color: "#71717A", fontSize: 12 }}>round +</span>
          <input type="number" min={0} placeholder="0" value={reps} onChange={e => setReps(e.target.value)} style={inputStyle} />
          <span style={{ color: "#71717A", fontSize: 12 }}>reps</span>
        </div>
      )}
      <button onClick={doSave} disabled={!canSave}
        style={{ width: "100%", background: canSave ? "#CFEF32" : "#1A1A1E", color: canSave ? "#1A1A1E" : "#555", border: "none", borderRadius: 8, padding: "10px", fontWeight: 900, fontSize: 13, cursor: canSave ? "pointer" : "default", fontFamily: "inherit", transition: "all 200ms ease" }}>
        Salva
      </button>
    </div>
  );
}

export function WodPanel() {
  const {
    addWodToDay,
    conditioningModal,
    setConditioningModal,
    setWodLog,
    removeWod,
    wodLog,
    todayKeyNow,
    selectedDay,
    setSessions,
    setView,
    setTimerDkey,
  } = useAppContext();

  // Apre il WOD nel Timer standalone (armato), col risultato che tornerà nel diario del WOD
  const apriNelTimer = (wod, scaling) => {
    const { mode, cfg, esercizi } = wodToTimerConfig(wod, scaling);
    const dkey = todayKeyNow();
    if (setTimerDkey) setTimerDkey(dkey);
    setTimerSession({
      mode,
      cfg: { prepSec: 10, ...cfg },
      esercizi: esercizi.length ? esercizi : null,
      dkey,
      startTs: null,
      pausedAt: null, marks: [], fermato: null,
      wod: { id: wod.id, nome: wod.nome, tipo: wod.tipo, scaling },
    });
    setView("timer");
  };

  const stato = conditioningModal || {};
  const tab = stato.tab || "famosi";
  const setTab = t => setConditioningModal(p => ({ ...p, tab: t, wod: null, addScaling: null }));
  const selectedWod = stato.wod || null;
  // Il cronometro e i round contati sono del WOD su cui si è premuto Avvia: aprendone
  // un altro non devono passare a lui.
  const timerPulito = (p, id) => (p?.timerWodId && p.timerWodId !== id ? { timerRunning: false, timerStartTs: null, timerFermoA: null, timerWodId: null, rounds: [] } : {});
  const selectWod = w => setConditioningModal(p => (p?.wod?.id === w.id ? { ...p, wod: null, addScaling: null } : { ...p, ...timerPulito(p, w.id), wod: w, addScaling: null }));
  const reroll = () => setConditioningModal(p => ({ ...p, wod: generateRandomWOD(Date.now()), addScaling: null, timerRunning: false, timerStartTs: null, timerFermoA: null, timerWodId: null, rounds: [] }));

  const lvlIdx = null;
  const todayKey = todayKeyNow();
  const todayLogs = wodLog[todayKey] || [];

  const saveWodResult = (wod, scaling, risultato) => {
    const entry = { wodId: wod.id, nome: wod.nome, tipo: wod.tipo, scaling, risultato, ts: Date.now() };
    setWodLog(prev => {
      const dayList = prev[todayKey] || [];
      const existingIdx = dayList.findIndex(e => e.wodId === wod.id);
      const nextList = existingIdx >= 0
        ? dayList.map((e, i) => (i === existingIdx ? entry : e))
        : [...dayList, entry];
      return { ...prev, [todayKey]: nextList };
    });
    setSessions(prev => {
      const sess = prev[todayKey];
      if (!sess) return prev;
      const idx = sess.sessione.findIndex(ex => ex.wodData?.wodId === wod.id);
      if (idx === -1) return prev;
      const newSess = deepClone(sess);
      newSess.sessione[idx].wodData.risultato = risultato;
      newSess.sessione[idx].wodData.scaling = scaling;
      return { ...prev, [todayKey]: newSess };
    });
  };

  const renderWodCard = (wod, isRandom) => {
    const advice = conditioningScalingAdvice(lvlIdx, wod);
    const doneToday = todayLogs.filter(l => l.wodId === wod.id);
    const pr = bestResult(wodLog, wod.id);
    const chosenScaling = stato.addScaling || (advice.suggested === "scaled" ? "scaled" : "rx");
    const setChosenScaling = s => setConditioningModal(p => ({ ...p, addScaling: s }));
    const colore = tipoColore(wod.tipo);
    return (
      <div style={{ background: "#1A1A1E", borderRadius: 14, marginTop: 14, border: `1px solid ${colore}33`, overflow: "clip" }}>

        {/* ── Zona 1: la scheda del WOD ── */}
        <div style={{ padding: "16px 14px 14px", borderBottom: "1px solid #26262B" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
            <div style={{ fontSize: 22, fontWeight: 900, color: "#fff", letterSpacing: -0.5, flex: 1 }}>{wod.nome}</div>
            <span style={{ fontSize: 10, fontWeight: 800, color: colore, background: `${colore}18`, border: `1px solid ${colore}55`, borderRadius: 6, padding: "3px 8px", textTransform: "uppercase", letterSpacing: 0.5, whiteSpace: "nowrap" }}>
              {wod.tipo}{wod.durataMin != null ? ` · ${wod.durataMin}'` : ""}
            </span>
          </div>

          {isRandom ? (
            <div style={{ color: "#ddd", fontSize: 13, lineHeight: 1.7 }}>
              <div style={{ color: "#A1A1AA", fontSize: 12, marginBottom: 4 }}>{wod.tipo === "AMRAP" ? `Più giri possibili in ${wod.durataMin} minuti` : `Un giro nel minor tempo possibile, al massimo ${wod.durataMin} minuti`}</div>
              {(chosenScaling === "scaled" ? wod.scaled.split(" — ")[0].split(", ") : wod.movimenti).map((m, i) => <div key={i}>• {testoEn(m)}</div>)}
            </div>
          ) : (
            <div style={{ display: "grid", gap: 6 }}>
              <div style={{ display: "flex", gap: 8, alignItems: "baseline" }}>
                <span style={{ fontSize: 10, fontWeight: 900, color: "#3FB950", background: "rgba(63,185,80,0.12)", borderRadius: 4, padding: "2px 6px", flexShrink: 0 }}>RX</span>
                <span style={{ color: "#ddd", fontSize: 13, lineHeight: 1.55 }}>{testoEn(wod.rx)}</span>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "baseline" }}>
                <span style={{ fontSize: 10, fontWeight: 900, color: "#58A6FF", background: "rgba(88,166,255,0.12)", borderRadius: 4, padding: "2px 6px", flexShrink: 0 }}>SC</span>
                <span style={{ color: "#999", fontSize: 13, lineHeight: 1.55 }}>{testoEn(wod.scaled)}</span>
              </div>
            </div>
          )}

          <div style={{ color: "#71717A", fontSize: 12, marginTop: 10, lineHeight: 1.5, fontStyle: "italic" }}>{wod.note}</div>

          {/* PR storico + risultato di oggi */}
          {(pr || doneToday.length > 0) && (
            <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
              {pr && (
                <span style={{ fontSize: 11.5, fontWeight: 800, color: "#E8A838", background: "rgba(232,168,56,0.10)", border: "1px solid rgba(232,168,56,0.35)", borderRadius: 6, padding: "3px 8px" }}>
                  ★ PR {formatResult(pr)} · {pr.scaling === "rx" ? "RX" : "Scaled"}
                </span>
              )}
              {doneToday.map((r, i) => (
                <span key={i} style={{ fontSize: 11.5, fontWeight: 700, color: "#3FB950", background: "rgba(63,185,80,0.10)", border: "1px solid rgba(63,185,80,0.3)", borderRadius: 6, padding: "3px 8px" }}>
                  ✓ Oggi {formatResult(r)}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* ── Zona 2: il timer, protagonista ── */}
        <div style={{ padding: "0 14px" }}>
          <WodTimer key={`wod-timer-${wod.id}`} wod={wod} conditioningModal={conditioningModal} setConditioningModal={setConditioningModal} />
        </div>

        {/* ── Zona 3: azioni ── */}
        <div style={{ padding: "12px 14px 14px" }}>
          <div style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 8 }}>
            <button onClick={() => setChosenScaling("rx")} style={{ flex: 1, padding: "8px 4px", borderRadius: 8, border: "1px solid " + (chosenScaling === "rx" ? "#3FB950" : "#2A2A2E"), background: chosenScaling === "rx" ? "rgba(63,185,80,0.15)" : "transparent", color: chosenScaling === "rx" ? "#3FB950" : "#666", fontWeight: 800, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>RX</button>
            <button onClick={() => setChosenScaling("scaled")} style={{ flex: 1, padding: "8px 4px", borderRadius: 8, border: "1px solid " + (chosenScaling === "scaled" ? "#58A6FF" : "#2A2A2E"), background: chosenScaling === "scaled" ? "rgba(88,166,255,0.15)" : "transparent", color: chosenScaling === "scaled" ? "#58A6FF" : "#666", fontWeight: 800, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>Scaled</button>
          </div>
          <div style={{ color: "#71717A", fontSize: 11, lineHeight: 1.5, marginBottom: 10 }}>
            <span style={{ color: advice.suggested === "scaled" ? "#58A6FF" : "#3FB950", fontWeight: 800 }}>
              {advice.suggested === "scaled" ? "Consigliato Scaled" : advice.suggested === "rx-light" ? "RX alla portata" : "Consigliato RX"}
            </span>
            {advice.note ? ` — ${advice.note}` : ""}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={() => { addWodToDay(selectedDay || todayKey, wod, chosenScaling); setView("calendar"); }}
              style={{ flex: 1, background: "rgba(207,240,50,0.14)", color: "#CFEF32", border: "1px solid rgba(207,240,50,0.5)", borderRadius: 10, padding: "12px 8px", fontWeight: 800, fontSize: 12.5, cursor: "pointer", fontFamily: "inherit" }}>
              + Aggiungi al diario
            </button>
            <button onClick={() => apriNelTimer(wod, chosenScaling)}
              style={{ flex: 1, background: `${colore}22`, color: colore, border: `1px solid ${colore}`, borderRadius: 10, padding: "12px 8px", fontWeight: 800, fontSize: 12.5, cursor: "pointer", fontFamily: "inherit" }}>
              ▶ Avvia col timer
            </button>
          </div>
          <ResultInput key={`result-${wod.id}`} wod={wod} onSave={saveWodResult} suggestedRounds={wod.tipo === "AMRAP" ? (conditioningModal?.rounds || []).length : 0} />
        </div>
      </div>
    );
  };

  const COLORE_WOD = "#D2A8FF";

  return (
    <div>
        {/* Stessa impaginazione delle altre categorie di condizionamento:
            etichetta, riquadro d'introduzione, poi i contenuti. */}
        <div style={{ fontSize: 10, fontWeight: 800, color: COLORE_WOD, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 6 }}>
          WOD / Benchmark
        </div>
        <div style={{ background: `${COLORE_WOD}0A`, border: `1px solid ${COLORE_WOD}30`, borderRadius: 10, padding: "10px 12px", marginBottom: 12 }}>
          <p style={{ fontSize: 12.5, color: "#bbb", lineHeight: 1.6, margin: 0 }}>
            Metti alla prova il motore: un classico, uno generato, o rivedi i tuoi PR.
          </p>
        </div>

        <div style={{ display: "flex", gap: 6, marginBottom: 16 }}>
          {[["famosi", "Benchmark"], ["random", "Casuale"], ["storico", "Storico"]].map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)} style={{ flex: 1, padding: "9px 4px", background: tab === id ? "#CFEF32" : "#1E1E22", color: tab === id ? "#1A1A1E" : "#888", border: "1px solid " + (tab === id ? "transparent" : "#2A2A2E"), borderRadius: 8, fontWeight: 800, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>{label}</button>
          ))}
        </div>

        {tab === "famosi" && (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {FAMOUS_WODS.map(w => {
                const colore = tipoColore(w.tipo);
                const attivo = selectedWod?.id === w.id;
                const pr = bestResult(wodLog, w.id);
                return (
                  <button key={w.id} onClick={() => selectWod(w)}
                    style={{ position: "relative", padding: "12px 10px 12px 14px", borderRadius: 12, border: `1px solid ${attivo ? colore : "#26262B"}`, cursor: "pointer", fontFamily: "inherit", textAlign: "left",
                      background: attivo ? `${colore}12` : "#1A1A1E", overflow: "clip", transition: "all 150ms ease" }}>
                    <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 3, background: colore, opacity: attivo ? 1 : 0.55 }} />
                    <div style={{ fontWeight: 900, fontSize: 14.5, color: attivo ? colore : "#e8e8e8", letterSpacing: -0.2 }}>{w.nome}</div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
                      <span style={{ fontSize: 9.5, fontWeight: 800, color: colore, textTransform: "uppercase", letterSpacing: 0.5 }}>{w.tipo}</span>
                      <span style={{ fontSize: 10.5, color: "#5f5e5a" }}>· {w.durataMin}'</span>
                    </div>
                    <div style={{ fontSize: 10.5, marginTop: 4, minHeight: 14, color: pr ? "#E8A838" : "#44444a", fontWeight: pr ? 800 : 500 }}>
                      {pr ? `★ ${formatResult(pr)}` : "mai provato"}
                    </div>
                  </button>
                );
              })}
            </div>
            {selectedWod && !selectedWod.id?.startsWith("random_") && renderWodCard(selectedWod, false)}
          </>
        )}

        {tab === "random" && (
          <>
            <button onClick={reroll}
              style={{ width: "100%", background: "rgba(207,240,50,0.12)", color: "#CFEF32", border: "1px solid rgba(207,240,50,0.4)", borderRadius: 10, padding: "12px", fontWeight: 800, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
              {selectedWod?.id?.startsWith("random_") ? "⟳ Genera un altro" : "⚡ Genera un WOD"}
            </button>
            {selectedWod?.id?.startsWith("random_") && renderWodCard(selectedWod, true)}
          </>
        )}

        {tab === "storico" && (() => {
          const allEntries = Object.entries(wodLog).flatMap(([date, entries]) => entries.map(e => ({ ...e, date })));
          if (!allEntries.length) {
            return <div style={{ color: "#71717A", fontSize: 13, textAlign: "center", padding: "24px 0" }}>Nessun risultato registrato ancora. Salva il primo dopo aver completato un WOD.</div>;
          }
          const byWod = {};
          allEntries.forEach(e => { (byWod[e.nome] = byWod[e.nome] || []).push(e); });
          Object.values(byWod).forEach(arr => arr.sort((a, b) => b.ts - a.ts));
          const wodNames = Object.keys(byWod).sort((a, b) => Math.max(...byWod[b].map(e => e.ts)) - Math.max(...byWod[a].map(e => e.ts)));
          return wodNames.map(nome => {
            const entries = byWod[nome];
            const colore = tipoColore(entries[0].tipo);
            // Quelli generati sono lavori diversi con lo stesso nome: niente record in comune
            const prEntry = entries[0].wodId?.startsWith("random_") ? null : bestResult(wodLog, entries[0].wodId);
            return (
              <div key={nome} style={{ background: "#1A1A1E", borderRadius: 12, padding: "12px 14px", marginBottom: 10, border: "1px solid #26262B" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: colore, flexShrink: 0 }} />
                  <span style={{ color: "#fff", fontSize: 14, fontWeight: 900, flex: 1 }}>{nome}</span>
                  <span style={{ fontSize: 10, fontWeight: 800, color: colore, textTransform: "uppercase", letterSpacing: 0.5 }}>{entries[0].tipo}</span>
                </div>
                {entries.map((e, i) => {
                  const isPr = prEntry && e.ts === prEntry.ts;
                  return (
                    <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: i < entries.length - 1 ? "1px solid #222226" : "none" }}>
                      <span style={{ color: "#71717A", fontSize: 12, width: 80 }}>{e.date}</span>
                      <span style={{ color: isPr ? "#E8A838" : "#ddd", fontSize: 13, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>
                        {isPr ? "★ " : ""}{formatResult(e)}
                      </span>
                      <span style={{ color: e.scaling === "rx" ? "#3FB950" : "#58A6FF", fontSize: 11, fontWeight: 800, textTransform: "uppercase" }}>{e.scaling === "rx" ? "RX" : "Scaled"}</span>
                      <button onClick={() => removeWod(e.date, e.wodId)}
                        aria-label="Elimina risultato"
                        style={{ background: "none", border: "none", color: "#F85149", fontSize: 16, cursor: "pointer", padding: "0 4px", lineHeight: 1 }}>🗑</button>
                    </div>
                  );
                })}
              </div>
            );
          });
        })()}

    </div>
  );
}
