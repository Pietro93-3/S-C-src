// ─── AFTERBURNER NEL DIARIO ───────────────────────────────────────────────────
// Il profilo (un blocco lungo e basso, poi le barre degli sprint), i numeri e due
// comandi. A lavoro finito resta una riga con quello che si è fatto.
import { useState, useSyncExternalStore } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { CARDIO_TYPES, MEZZI_CIRCUITO } from "../data/cardio.js";
import { tipoCardio } from "../lib/cardioCircuito.js";
import { eAfterburner, nomeMezzo, minuti, pianoAfterburner, ultimoAfterburner, tappeAfterburner, confrontoAfterburner, testoRiposo, testoSprint, fraseSprint, testoPause, sprintDi, pauseDi, riassumiSprint } from "../lib/afterburner.js";
import { getTimerSession, setTimerSession, subscribeTimerSession } from "../lib/timerStore.js";
import { sbloccaAudio } from "../lib/suonoTimer.js";
import { oggiChiave } from "../lib/dateKeys.js";
import { Interruttore } from "./Recupero.jsx";
import { CampoNumero } from "./CampoNumero.jsx";
import { RigaBattiti } from "./Battiti.jsx";
import { bpmValido } from "../lib/misureCorpo.js";
import { cardioIconMap } from "./icons.jsx";
import { RunningAnalysis } from "./RunningAnalysis.jsx";
import { tabularNums, ui } from "../lib/tokens.js";

const LIME = "#CFEF32", LIME_SCURO = "#66751F", ARANCIO = "#F0883E", TESTO = "#A3A9B1";
const grande = { fontSize: 20, fontWeight: 700, letterSpacing: "-0.02em", color: ui.t1, ...tabularNums };
const piccolo = { fontSize: 13, color: TESTO, marginTop: 2 };

// `attiva` è la tappa in corso: quelle prima sono spente ma piene, quelle dopo grigie.
export function ProfiloAfterburner({ tappe, attiva = null, altezza = 84 }) {
  const n = tappe.filter(t => t.tipo === "sprint").length;
  const [barra, riposo, spazio] = n <= 3 ? [15, 20, 6] : n <= 5 ? [12, 10, 5] : [8, 5, 3];
  const colore = (t, i) => {
    if (attiva != null && i > attiva) return "#2A2D32";
    if (t.tipo === "sprint") return attiva != null && i < attiva ? "#8A5128" : ARANCIO;
    return t.tipo === "zona2" || attiva != null ? LIME_SCURO : "#3A4216";
  };
  return (
    <div role="img" aria-label={`Zona 2, poi ${n} sprint`} style={{ display: "flex", alignItems: "flex-end", gap: spazio, height: altezza }}>
      {tappe.map((t, i) => (
        <div key={i} style={{
          ...(t.tipo === "zona2" ? { flex: 1, height: altezza * 0.4 } : t.tipo === "sprint" ? { width: barra, height: altezza } : { width: riposo, height: Math.max(6, altezza * 0.1) }),
          borderRadius: 5, background: colore(t, i),
          boxShadow: attiva === i ? "0 0 0 2px #0D0E10, 0 0 0 4px #F2F3F5" : "none",
        }} />
      ))}
    </div>
  );
}

const bottone = pieno => ({ flex: 1, minHeight: 48, borderRadius: 10, border: pieno ? "none" : "1px solid #7F9128", background: pieno ? LIME : "transparent", color: pieno ? "#1A1A00" : LIME, fontSize: 15, fontWeight: pieno ? 700 : 600, cursor: "pointer", fontFamily: "inherit" });

export function AfterburnerCard({ ex, dkey, ei }) {
  const { sessions, setCardioModal, setView, setTimerDkey } = useAppContext();
  const cronometro = useSyncExternalStore(subscribeTimerSession, getTimerSession);
  const riquadro = { border: "1px solid rgba(207,239,50,0.3)", background: "#12140C", borderRadius: 10, padding: 14 };
  const ultimo = ultimoAfterburner(sessions, dkey);
  const rd = ex.runData;

  if (rd?.sec > 0) {
    const confronto = confrontoAfterburner(rd, ultimo);
    return (
      <div style={{ padding: "0 12px 14px" }}>
        <button onClick={() => setCardioModal({ dkey, ei, aft: "fatto" })} aria-label="Modifica Afterburner"
          style={{ ...riquadro, display: "block", width: "100%", textAlign: "left", color: ui.t1, cursor: "pointer", fontFamily: "inherit" }}>
          <span style={{ display: "block", fontSize: 17, fontWeight: 700, ...tabularNums }}>
            {nomeMezzo(tipoCardio(rd))}, {Math.max(1, minuti(rd.sec))} min{rd.km > 0 && ` · ${String(rd.km).replace(".", ",")} km`}
          </span>
          {rd.sprint?.n > 0 && <span style={{ display: "block", fontSize: 15, color: "#F2F3F5", marginTop: 4 }}>e {fraseSprint(rd.sprint)}{!rd.sprint.pause && testoPause(rd.sprint) ? `, ${testoPause(rd.sprint)}` : ""}</span>}
          {(rd.sprint?.secs || rd.sprint?.pause) && (
            <span style={{ display: "block", fontSize: 13, lineHeight: 1.5, color: TESTO, marginTop: 4, ...tabularNums }}>
              {rd.sprint.secs && <span style={{ display: "block" }}>Sprint: {rd.sprint.secs.map(testoRiposo).join(" · ")}</span>}
              {rd.sprint.pause && <span style={{ display: "block" }}>Pause: {rd.sprint.pause.map(testoRiposo).join(" · ")}</span>}
            </span>
          )}
          {rd.bpm > 0 && <span style={{ display: "block", fontSize: 13, color: TESTO, marginTop: 4 }}>{rd.bpm} battiti in media</span>}
          {rd.nota && <span style={{ display: "block", fontSize: 13, color: TESTO, marginTop: 4 }}>{rd.nota}</span>}
          {confronto && <span style={{ display: "block", fontSize: 15, color: LIME, marginTop: 10 }}>{confronto}</span>}
        </button>
        {tipoCardio(rd) === "corsa" && rd.km > 0 && <RunningAnalysis km={rd.km} totalSec={rd.sec} cbi />}
      </div>
    );
  }

  const piano = pianoAfterburner(ex, sessions, dkey);
  const oggi = oggiChiave();
  const inCorso = cronometro?.mode === "tappe" && !cronometro.cond && cronometro.dkey === dkey && !cronometro.esito;
  const avvia = () => {
    if (!inCorso) {
      setTimerSession({
        mode: "tappe", cfg: { prepSec: 10 }, tappe: tappeAfterburner(piano), piano, dkey, ei,
        startTs: Date.now() + 10000, pausedAt: null, marks: [], fermato: null,
      });
    }
    setTimerDkey(dkey);
    setView("timer");
    sbloccaAudio();
  };

  return (
    <div style={{ padding: "0 12px 14px" }}>
      <div style={riquadro}>
        <button onClick={() => setCardioModal({ dkey, ei, aft: "piano" })} aria-label="Cambia minuti, sprint e mezzo"
          style={{ display: "block", width: "100%", padding: 0, border: "none", background: "transparent", textAlign: "left", cursor: "pointer", fontFamily: "inherit" }}>
          <ProfiloAfterburner tappe={tappeAfterburner(piano)} />
          <span style={{ display: "flex", gap: 12, marginTop: 12 }}>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", ...grande }}>{piano.min} min</span>
              <span style={{ display: "block", ...piccolo }}>Zona 2, {nomeMezzo(piano.tipo).toLowerCase()}</span>
            </span>
            <span style={{ textAlign: "right" }}>
              <span style={{ display: "block", ...grande, color: "#F5A268" }}>{testoSprint(piano)}</span>
              <span style={{ display: "block", ...piccolo }}>{new Set(sprintDi(piano)).size > 1 ? "" : "sprint"}{testoPause(piano) ? `${new Set(sprintDi(piano)).size > 1 ? "" : ", "}${testoPause(piano)}` : ""}</span>
            </span>
          </span>
        </button>
        {ultimo && (
          <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid #2A2D1C", fontSize: 13, color: TESTO }}>
            L'ultima volta: {nomeMezzo(ultimo.tipo).toLowerCase()}, {Math.max(1, minuti(ultimo.sec))} min
          </div>
        )}
        {/* In un giorno che deve arrivare si prepara e basta */}
        {dkey <= oggi && (
          <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
            {(dkey === oggi || inCorso) && <button onClick={avvia} style={bottone(true)}>{inCorso ? "Torna al cronometro" : "Avvia"}</button>}
            {!inCorso && <button onClick={() => setCardioModal({ dkey, ei, aft: "fatto" })} style={bottone(false)}>Già fatto</button>}
          </div>
        )}
      </div>
    </div>
  );
}

function Passo({ label, valore, testo, passo, min, max, onChange }) {
  const tasto = { width: 48, height: 48, borderRadius: 12, border: "none", background: "#26282D", color: ui.t1, fontSize: 20, cursor: "pointer", fontFamily: "inherit" };
  const [scritto, setScritto] = useState(null);
  const entro = x => Math.min(max, Math.max(min, x));
  // Da un valore scritto a mano (47 s) + e − tornano sui passi interi
  const vai = d => onChange(entro(d > 0 ? Math.floor(valore / passo) * passo + passo : Math.ceil(valore / passo) * passo - passo));
  const finito = () => { if (scritto != null && scritto !== "" && Number(scritto) >= 0) onChange(entro(Math.round(Number(scritto)))); setScritto(null); };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, minHeight: 60, borderTop: `1px solid ${ui.hairline}` }}>
      <span style={{ flex: 1, fontSize: 15, color: ui.t1 }}>{label}</span>
      <button onClick={() => vai(-passo)} disabled={valore <= min} aria-label={`${label}: meno`} style={{ ...tasto, opacity: valore <= min ? 0.35 : 1 }}>−</button>
      {scritto != null ? (
        <CampoNumero autoFocus value={scritto} aria-label={`${label}: scrivi`} onChange={e => setScritto(e.target.value)} onBlur={finito}
          onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }}
          style={{ width: 88, height: 44, boxSizing: "border-box", background: "#242428", border: `1.5px solid ${LIME}`, borderRadius: 10, color: ui.t1, fontSize: 17, fontWeight: 600, textAlign: "center", fontFamily: "inherit", padding: 0 }} />
      ) : (
        <button onClick={() => setScritto(String(valore))} aria-label={`${label}: ${testo ?? valore}, tocca per scrivere`}
          style={{ width: 88, minHeight: 44, padding: 0, border: "none", background: "transparent", textAlign: "center", fontSize: 17, fontWeight: 600, color: ui.t1, cursor: "pointer", fontFamily: "inherit", ...tabularNums }}>{testo ?? valore}</button>
      )}
      <button onClick={() => vai(passo)} disabled={valore >= max} aria-label={`${label}: più`} style={{ ...tasto, opacity: valore >= max ? 0.35 : 1 }}>+</button>
    </div>
  );
}

// Lo stesso foglio per preparare il lavoro ("piano") e per dire com'è andata ("fatto").
// Lo apre CardioModal: così il tasto indietro del telefono lo chiude già.
export function AfterburnerFoglio({ richiesta: { dkey, ei, aft: modo }, onChiudi }) {
  const { sessions, setSessions, salvaCardioEsercizio, conAnnulla } = useAppContext();
  const ex = sessions?.[dkey]?.sessione?.[ei];
  const rd = ex?.runData;
  const [v, setV] = useState(() => {
    if (!eAfterburner(ex)) return null;
    const p = pianoAfterburner(ex, sessions, dkey);
    if (modo !== "fatto" || !rd?.sec) return { ...p, km: "", bpm: "" };
    return { ...p, tipo: tipoCardio(rd), min: Math.max(1, minuti(rd.sec)), n: rd.sprint?.n || 0, sec: rd.sprint?.sec || p.sec, riposo: rd.sprint?.riposo ?? rd.sprint?.pause?.[0] ?? p.riposo, secs: rd.sprint?.secs, pause: rd.sprint?.pause, km: rd.km || "", bpm: rd.bpm ?? "" };
  });
  if (!v) return null;
  const uguali = !v.secs && !v.pause;
  const secs = sprintDi(v), pause = pauseDi(v);
  const cambiaIn = (l, i, x) => l.map((y, k) => (k === i ? x : y));
  const metti = patch => setV(x => ({ ...x, ...patch }));
  const fatto = modo === "fatto";
  const min = Number(v.min) || 0;
  const conKm = fatto && CARDIO_TYPES.find(t => t.id === v.tipo && !t.kmFacoltativi)?.hasDist;

  const salva = () => {
    if (min <= 0 || (fatto && Number(v.bpm) && !bpmValido(v.bpm))) return;
    if (!fatto) {
      const { n, sec, secs: s2, riposo, pause: p2 } = riassumiSprint(secs, pause);
      const aft = { tipo: v.tipo, min, n, sec, riposo: riposo ?? v.riposo, ...(s2 ? { secs: s2 } : {}), ...(p2 ? { pause: p2 } : {}) };
      setSessions(prev => {
        const s = prev[dkey];
        if (!s?.sessione?.[ei]) return prev;
        return { ...prev, [dkey]: { ...s, sessione: s.sessione.map((e, i) => (i === ei ? { ...e, aft } : e)) } };
      });
    } else {
      // Minuti non toccati: restano anche i secondi misurati dal cronometro
      const sec = rd?.sec && minuti(rd.sec) === min ? rd.sec : Math.round(min * 60);
      salvaCardioEsercizio(dkey, ei, {
        tipo: v.tipo, durataMin: Math.floor(sec / 60), durataSec: sec % 60, intensita: rd?.intensita || "facile",
        distanzaKm: conKm ? v.km : "", nota: rd?.nota || "", bpm: v.bpm, sprint: riassumiSprint(secs, pause),
      });
    }
    onChiudi();
  };

  return (
    <div onClick={onChiudi} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 1000 }}>
      <div onClick={e => e.stopPropagation()} role="dialog" aria-label="Afterburner"
        style={{ background: "#141416", borderRadius: "20px 20px 0 0", padding: "20px 18px calc(18px + env(safe-area-inset-bottom, 0px))", width: "100%", maxWidth: 480, boxSizing: "border-box", border: "1px solid #3A3A40", maxHeight: "90vh", overflowY: "auto" }}>
        <h2 style={{ margin: "0 0 14px", fontSize: 20, fontWeight: 700, color: ui.t1 }}>{fatto ? "Com'è andata?" : "Prepara Afterburner"}</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 14 }}>
          {MEZZI_CIRCUITO.map(t => {
            const on = v.tipo === t.id, Ic = cardioIconMap[t.icon];
            return (
              <button key={t.id} onClick={() => metti({ tipo: t.id })} aria-pressed={on}
                style={{ display: "flex", alignItems: "center", gap: 6, minHeight: 44, padding: "0 13px", borderRadius: 22, border: `1px solid ${on ? LIME : "#3A3A40"}`, background: on ? "rgba(207,239,50,0.16)" : "transparent", color: on ? ui.t1 : ui.t2, fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                {Ic && <Ic size={16} color="currentColor" />} {t.label}
              </button>
            );
          })}
        </div>
        <Passo label="Zona 2" valore={min} testo={`${min} min`} passo={1} min={1} max={300} onChange={x => metti({ min: x })} />
        <Passo label="Sprint" valore={v.n} passo={1} min={fatto ? 0 : 1} max={20} onChange={n => metti({ n: Math.round(n) })} />
        {v.n > 0 && uguali && <Passo label="Durata sprint" valore={v.sec} testo={`${v.sec} s`} passo={5} min={5} max={300} onChange={sec => metti({ sec })} />}
        {v.n > 1 && uguali && <Passo label="Pausa" valore={v.riposo} testo={testoRiposo(v.riposo)} passo={15} min={0} max={900} onChange={riposo => metti({ riposo })} />}
        {v.n > 1 && <Interruttore nome="Uno per uno" sotto="Sprint e pause di durata diversa" on={!uguali}
          onClick={() => metti(uguali ? { secs, pause } : { secs: undefined, pause: undefined, sec: secs[0], riposo: pause[0] })} />}
        {!uguali && secs.map((s, i) => (
          <div key={i}>
            <Passo label={`Sprint ${i + 1}`} valore={s} testo={`${s} s`} passo={5} min={5} max={300} onChange={x => metti({ secs: cambiaIn(secs, i, x) })} />
            {i < v.n - 1 && <Passo label={`Pausa ${i + 1}`} valore={pause[i]} testo={testoRiposo(pause[i])} passo={15} min={0} max={900} onChange={x => metti({ pause: cambiaIn(pause, i, x) })} />}
          </div>
        ))}
        <p style={{ margin: "4px 0 12px", fontSize: 13, color: ui.t2 }}>Tocca un numero per scriverlo: i tempi degli sprint e delle pause sono in secondi.</p>
        {conKm && (
          <label style={{ display: "flex", alignItems: "center", minHeight: 60, borderTop: `1px solid ${ui.hairline}`, fontSize: 15, color: ui.t1 }}>
            <span style={{ flex: 1 }}>Distanza in km</span>
            <CampoNumero placeholder="facoltativa" value={v.km} onChange={e => metti({ km: e.target.value })}
              style={{ width: 120, height: 44, boxSizing: "border-box", background: "#242428", border: "1px solid #3A3A40", borderRadius: 10, color: ui.t1, fontSize: 15, padding: "0 12px", fontFamily: "inherit", textAlign: "right" }} />
          </label>
        )}
        {fatto && <RigaBattiti nome="Battiti medi in Zona 2" valore={v.bpm} onChange={bpm => metti({ bpm })} />}
        <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
          <button onClick={onChiudi} style={{ ...bottone(false), border: "none", background: "#26282D", color: ui.t1 }}>Annulla</button>
          <button onClick={salva} style={{ ...bottone(true), flex: 2 }}>Salva</button>
        </div>
        {fatto && rd?.sec > 0 && (
          <button onClick={() => { conAnnulla("Afterburner di nuovo da fare", dkey, () => salvaCardioEsercizio(dkey, ei, null)); onChiudi(); }}
            style={{ width: "100%", minHeight: 44, marginTop: 8, border: "none", background: "transparent", color: ui.red, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>
            Segna come da fare
          </button>
        )}
      </div>
    </div>
  );
}
