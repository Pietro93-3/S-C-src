// ─── TIMER STANDALONE ─────────────────────────────────────────────────────────
// Timer generico: AMRAP / FOR TIME / EMOM / TABATA / DEATH BY / SERIE.
// Indipendente dai WOD: serve anche per riposi e intervalli liberi.
// La sessione vive in timerStore (localStorage): sopravvive al cambio vista
// e alla chiusura dell'app — il tempo deriva dall'orologio di sistema.
// Setup: valori grandi tappabili al centro + picker a lista.
import { CampoNumero } from "../components/CampoNumero.jsx";
import { testoEn } from "../lib/nomiEsercizi.js";
import { useState, useRef, useEffect, useSyncExternalStore } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { getTimerSession, setTimerSession, subscribeTimerSession } from "../lib/timerStore.js";
import { loadLS, saveLS } from "../lib/storage.js";
import { InterruttoreRecupero } from "../components/Recupero.jsx";
import { TimerTappe } from "../components/TimerTappe.jsx";
import { IconPlay } from "../components/icons.jsx";
import { ui } from "../lib/tokens.js";
import { SalvaCircuito, ScegliCircuito } from "../components/MieiCircuiti.jsx";
import { riassunto, comeWorkout, condDelMio, sessioneTimer, soloDelModo } from "../lib/mieiCircuiti.js";
import { nomeAmrap, nomeDeathby } from "../lib/timerDaCondizionamento.js";
import { TimerFasi } from "../components/TimerFasi.jsx";
import { su, pista, useSchermoFase } from "../components/SchermoFase.jsx";
import { schermoPieno } from "../lib/preferenze.js";
import { OpzioniTimer } from "../components/OpzioniTimer.jsx";
import { Foglio } from "../components/Foglio.jsx";
import { EditorEsercizi, EditorMinuti, ListaEsercizi } from "../components/EserciziTimer.jsx";
import { minutiEmom, daMinuti, insieme } from "../lib/emom.js";
import { fraseEsercizi, esercizioTabata } from "../lib/voceGuida.js";
import { sbloccaAudio, segnala, dici } from "../lib/suonoTimer.js";
import { giriDaIstanti, statisticheGiri, letturaDeriva, fmtGiro } from "../lib/giri.js";

const PREP_SEC = 10;
const fmt = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, Math.floor(s)) % 60).padStart(2, "0")}`;
const fmtSec = s => s % 60 === 0 ? (s / 60 === 1 ? "1'" : `${s / 60}'`) : `${s}"`;
const fmtParla = s => s % 60 === 0 ? (s / 60 === 1 ? "1 minuto" : `${s / 60} minuti`) : s < 60 ? `${s} secondi` : `${fmt(s)} minuti`;

const MODI = [
  { id: "amrap",    label: "AMRAP",    colore: ui.accent },
  { id: "fortime",  label: "FOR TIME", colore: ui.accent },
  { id: "emom",     label: "EMOM",     colore: ui.accent },
  { id: "tabata",   label: "TABATA",   colore: ui.accent },
  { id: "deathby",  label: "DEATH BY", colore: ui.accent },
];
const modoDef = id => MODI.find(m => m.id === id);

// ── Picker a lista (modal) ────────────────────────────────────────────────────
function PickerModal({ title, options, value, onPick, onClose, colore, custom }) {
  const selRef = useRef(null);
  useEffect(() => { selRef.current?.scrollIntoView({ block: "center" }); }, []);
  // Tempo personalizzato: minuti (custom="min") oppure minuti+secondi (custom="sec")
  const [cMin, setCMin] = useState("");
  const [cSec, setCSec] = useState("");
  const inputStyle = { width: 62, background: ui.inset, border: "none", borderRadius: 12, color: ui.t1, fontSize: 17, fontWeight: 650, padding: "9px 8px", textAlign: "center", fontFamily: "inherit", fontVariantNumeric: "tabular-nums" };
  const confermaCustom = () => {
    // "1.30" o "1,30" nel campo minuti = 1 minuto e 30 secondi (notazione orologio)
    const raw = String(cMin).trim().replace(",", ".");
    let mSec;
    if (raw.includes(".")) {
      const [a, b] = raw.split(".");
      mSec = (Number(a) || 0) * 60 + (Number((b || "").padEnd(2, "0").slice(0, 2)) || 0);
    } else {
      mSec = (Number(raw) || 0) * 60;
    }
    const tot = mSec + (custom === "sec" ? (Number(cSec) || 0) : 0);
    const v = custom === "min" ? tot / 60 : tot;
    if (v > 0) onPick(v);
  };
  return (
    <div onClick={onClose}
      style={{ position: "fixed", inset: 0, zIndex: 1200, background: "rgba(0,0,0,0.75)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div onClick={e => e.stopPropagation()}
        style={{ background: ui.card2, border: "none", borderRadius: 24, boxShadow: "0 20px 60px rgba(0,0,0,0.6)", width: "100%", maxWidth: 320, maxHeight: "70vh", display: "flex", flexDirection: "column", overflow: "clip" }}>
        <div style={{ padding: "18px 18px 10px", fontSize: 15, fontWeight: 650, color: ui.t1, letterSpacing: "-0.015em", textAlign: "center" }}>{title}</div>
        <div style={{ overflowY: "auto", flex: 1, padding: "4px 10px" }}>
          {options.map(o => {
            const sel = o.v === value;
            return (
              <button key={o.v} ref={sel ? selRef : null} onClick={() => onPick(o.v)}
                style={{ display: "block", width: "100%", padding: "11px 12px", background: sel ? `${colore}14` : "transparent", border: "none", borderRadius: 12, color: sel ? colore : ui.t2, fontSize: sel ? 17 : 15, fontWeight: sel ? 700 : 450, cursor: "pointer", fontFamily: "inherit", textAlign: "center", fontVariantNumeric: "tabular-nums", transition: "all 120ms ease" }}>
                {o.label}
              </button>
            );
          })}
        </div>
        {custom && (
          <div style={{ borderTop: `1px solid ${ui.hairline}`, padding: "12px 14px 4px" }}>
            <div style={{ fontSize: 13, fontWeight: 550, color: ui.t2, textAlign: "center", marginBottom: 10 }}>Tempo personalizzato</div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
              <CampoNumero intero min={0} placeholder="min" value={cMin}
                onChange={e => setCMin(e.target.value)}
                onKeyDown={e => e.key === "Enter" && confermaCustom()} style={inputStyle} />
              {custom === "sec" && (
                <>
                  <span style={{ color: "#8B9199", fontSize: 15, fontWeight: 700 }}>:</span>
                  <CampoNumero intero min={0} max={59} placeholder="sec" value={cSec}
                    onChange={e => setCSec(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && confermaCustom()} style={inputStyle} />
                </>
              )}
              <button onClick={confermaCustom}
                style={{ padding: "10px 16px", background: `${colore}1F`, border: "none", borderRadius: 12, color: colore, fontWeight: 650, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
                Usa
              </button>
            </div>
          </div>
        )}
        <button onClick={onClose}
          style={{ margin: 12, padding: "14px", background: colore, border: "none", borderRadius: 14, color: "#0A0A0B", fontWeight: 700, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>
          OK
        </button>
      </div>
    </div>
  );
}

// ── Riga valore: etichetta + box grande tappabile ─────────────────────────────
// Resoconto di fine lavoro: quanto è durato ogni giro. Il totale dice se sei
// arrivato in fondo, i giri dicono come — tre giri a 1'40" e gli ultimi a 2'30"
// sono una gestione del ritmo, e quella informazione non si recupera dopo.
function ResocontoGiri({ giri, colore }) {
  const s = statisticheGiri(giri);
  if (!s || s.giriCompleti < 2) return null;
  const deriva = letturaDeriva(s.derivaPct);
  const maxDurata = Math.max(...giri.map(g => g.durata), 1);

  return (
    <div style={{ marginTop: 16, background: ui.inset, border: "none", borderRadius: 14, padding: "14px 15px", textAlign: "left" }}>
      <div style={{ display: "flex", alignItems: "baseline", marginBottom: 10 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: ui.t1, letterSpacing: "-0.01em" }}>Tempi per giro</span>
        <span style={{ marginLeft: "auto", fontSize: 13, color: ui.t3 }}>media {fmtGiro(s.media)}</span>
      </div>

      {giri.map(g => (
        <div key={g.n} style={{ display: "flex", alignItems: "center", gap: 8, padding: "3px 0" }}>
          <span style={{ fontSize: 13, color: ui.t3, width: 18, flexShrink: 0, fontVariantNumeric: "tabular-nums" }}>{g.n}</span>
          <div style={{ flex: 1, height: 6, background: "rgba(255,255,255,0.07)", borderRadius: 3, overflow: "clip" }}>
            <div style={{
              width: `${(g.durata / maxDurata) * 100}%`, height: "100%", borderRadius: 3,
              background: !g.completo ? "#2A2A2E" : g.n === s.migliore.n ? "#3FB950" : g.n === s.peggiore.n ? "#F0883E" : colore,
            }} />
          </div>
          <span style={{ fontSize: 13, color: g.completo ? ui.t1 : ui.t3, width: 46, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
            {fmtGiro(g.durata)}
          </span>
        </div>
      ))}

      <div style={{ display: "flex", gap: 12, marginTop: 9, flexWrap: "wrap", fontSize: 13 }}>
        <span style={{ color: "#3FB950" }}>più veloce: giro {s.migliore.n} · {fmtGiro(s.migliore.durata)}</span>
        <span style={{ color: "#F0883E" }}>più lento: giro {s.peggiore.n} · {fmtGiro(s.peggiore.durata)}</span>
      </div>
      {deriva && <div style={{ fontSize: 13, color: deriva.colore, marginTop: 5 }}>{deriva.testo}</div>}
      {giri.some(g => !g.completo) && (
        <div style={{ fontSize: 13, color: ui.t3, marginTop: 5 }}>L'ultimo giro non è stato completato: resta fuori dalle medie.</div>
      )}
    </div>
  );
}

function ValueRow({ label, display, onTap, colore, piccolo }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 16, margin: piccolo ? "6px 0" : "12px 0" }}>
      <span style={{ fontSize: piccolo ? 15 : 26, fontWeight: 600, color: piccolo ? ui.t2 : ui.t1, letterSpacing: "-0.02em", minWidth: 105, textAlign: "right" }}>{label}</span>
      <button onClick={onTap}
        style={{ minWidth: piccolo ? 82 : 122, padding: piccolo ? "10px 15px" : "14px 20px", background: `${colore}1F`, border: "none", borderRadius: 16, color: ui.t1, fontSize: piccolo ? 17 : 34, fontWeight: 700, fontVariantNumeric: "tabular-nums", cursor: "pointer", fontFamily: "inherit", lineHeight: 1.1 }}>
        {display}
      </button>
    </div>
  );
}

// ── Quadrante circolare ───────────────────────────────────────────────────────
// Un anello pieno, scuro, che si colora da ore 12 in senso orario.
// Largo quanto la scheda: col telefono a terra deve leggersi da due metri.
const LATO = "var(--lato, min(100vw - 68px, 340px))"; // `--lato`: più grande a schermo pieno, che non ha la scheda intorno
const BLU = "#58A6FF";
const cifre = testo => `calc(${LATO} * ${testo.length <= 2 ? 0.42 : testo.length <= 4 ? 0.38 : testo.length === 5 ? 0.325 : 0.26})`;
function Dial({ frac, colore, children }) {
  const R_ARC = 92;
  const C = 2 * Math.PI * R_ARC;
  const f = Math.max(0, Math.min(1, frac ?? 0));
  return (
    <div style={{ position: "relative", width: LATO, height: LATO, margin: "0 auto" }}>
      <svg viewBox="0 0 200 200" style={{ width: "100%", height: "100%", display: "block" }}>
        <circle cx="100" cy="100" r={R_ARC} fill="none" style={{ stroke: pista("#1D1F24") }} strokeWidth="14" />
        <circle cx="100" cy="100" r={R_ARC} fill="none" strokeWidth="14"
          strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - f)}
          transform="rotate(-90 100 100)"
          style={{ stroke: su(colore), transition: "stroke-dashoffset 200ms linear" }} />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: "0 6%" }}>
        {children}
      </div>
    </div>
  );
}

// ── Timer in esecuzione ───────────────────────────────────────────────────────
// startTs null = "armato": schermata pronta col ▶, si parte al tap.
// startTs è messo prepSec nel futuro: t negativo = fase "preparati".
// Tutto lo stato della sessione vive in timerStore; qui solo il tick di render.
// La scheda del circuito, com'è scritta nel catalogo. Sta sotto il quadrante e
// resta lì anche a cronometro avviato: è il momento in cui serve leggerla.
function SchedaCircuito({ cond, colore }) {
  const righe = cond?.schema || [];
  if (!cond || (!righe.length && !cond.testo)) return null;
  return (
    <div style={{ marginTop: 16, background: ui.inset, borderRadius: 14, padding: "14px 15px", textAlign: "left" }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: righe.length ? 9 : 0 }}>
        <span style={{ fontSize: 15, fontWeight: 650, color: ui.t1, letterSpacing: "-0.015em" }}>{testoEn(cond.nome)}</span>
        {cond.versione && <span style={{ fontSize: 13, color: ui.t3 }}>{cond.versione}</span>}
      </div>
      {righe.map((r, i) => (
        <div key={i} style={{ display: "flex", gap: 9, padding: "3px 0" }}>
          <span style={{ width: 5, height: 5, borderRadius: 999, background: colore, flexShrink: 0, marginTop: 7 }} />
          <span style={{ fontSize: 13, color: ui.t1, lineHeight: 1.45 }}>{testoEn(r)}</span>
        </div>
      ))}
      {cond.testo && (
        <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5, ...(righe.length ? { marginTop: 9, paddingTop: 9, borderTop: `1px solid ${ui.hairline}` } : {}) }}>{testoEn(cond.testo)}</div>
      )}
    </div>
  );
}

function RunningTimer({ session, onExit, onSave, onSalvaCircuito }) {
  const { mode, cfg, startTs, pausedAt, marks, fermato, esercizi, cond } = session;
  const prepSec = Math.min(cfg.prepSec ?? PREP_SEC, 10);
  const def = modoDef(mode);
  const minuti = mode === "emom" ? minutiEmom(esercizi, cfg.emomMinuti) : [];
  const [, setTick] = useState(0);
  const [conferma, setConferma] = useState(null); // "esci" | "ricomincia"
  const beeped = useRef(new Set());

  const armed = startTs == null;
  const running = !armed && pausedAt == null && fermato == null;
  const elapsed = armed ? 0 : fermato != null ? fermato : pausedAt != null ? pausedAt : (Date.now() - startTs) / 1000;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setTick(x => x + 1), 200);
    const onVis = () => { if (document.visibilityState === "visible") setTick(x => x + 1); };
    document.addEventListener("visibilitychange", onVis);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", onVis); };
  }, [running]);


  // ── Calcolo fase ──
  const t = elapsed;                                   // <0 → prep
  const sec = Math.floor(t);

  // Durata totale della sessione (Infinity per death by)
  const tabSets    = cfg.tabSets    || 1;
  const tabSetRest = cfg.tabSetRest || 60;
  const tabOneSec  = cfg.tabRounds * (cfg.tabWorkSec + cfg.tabRestSec);
  const tabTotal   = tabSets * tabOneSec + (tabSets - 1) * tabSetRest;
  // EMOM con set opzionali: N blocchi di round separati da un riposo
  const emSets     = cfg.emomSets    || 1;
  const emSetRest  = cfg.emomSetRest || 60;
  const emOneSec   = cfg.emomRounds * cfg.emomIntSec;
  const emTotal    = emSets * emOneSec + (emSets - 1) * emSetRest;
  // AMRAP a blocchi: il primo dura amrapMin, ogni extra ha un riposo prima e durata propria
  const amBlocks   = [{ min: cfg.amrapMin, rest: 0 }, ...(cfg.amrapExtra || [])];
  const amTotal    = amBlocks.reduce((s, b) => s + (b.rest || 0) + b.min * 60, 0);
  // FOR TIME a set: serve un time cap, altrimenti non si sa quando finisce il set
  const ftSets     = (cfg.capMin > 0 && cfg.ftSets) || 1;
  const ftSetRest  = cfg.ftSetRest || 120;
  const ftOne      = cfg.capMin * 60;
  const ftTotal    = cfg.capMin > 0 ? ftSets * ftOne + (ftSets - 1) * ftSetRest : Infinity;
  const totalSec =
    mode === "amrap"    ? amTotal :
    mode === "fortime"  ? ftTotal :
    mode === "emom"     ? emTotal :
    mode === "tabata"   ? tabTotal :
    /* deathby */         Infinity;

  let display, label, sub, colore = def.colore, frac = null, done = false;
  // Quadrante circolare (EMOM / AMRAP / FOR TIME):
  // { top, topPiccolo, topSub, frac, riposo, centerSub }
  let dial = null;

  if (t < 0) {
    display = String(Math.ceil(-t));
    label = "Preparati";
    sub = def.label;
    colore = "#F0883E";
    frac = prepSec > 0 ? (prepSec + t) / prepSec : 0;
    // La preparazione precede i rami dei modi: qui il quadrante va acceso a mano,
    // altrimenti tornerebbe la barra lineare per un attimo prima del via.
    if (mode !== "fortime" || cfg.capMin > 0) dial = { top: "Preparati", frac, riposo: false };
  } else if (mode === "amrap") {
    // Percorre la timeline: blocco 1, [riposo, blocco 2], [riposo, blocco 3]...
    let acc = 0, ph = null;
    for (let i = 0; i < amBlocks.length && !ph; i++) {
      const b = amBlocks[i];
      if (b.rest) {
        if (t < acc + b.rest) ph = { tipo: "rest", idx: i, inFase: t - acc, dur: b.rest };
        else acc += b.rest;
      }
      if (!ph) {
        const w = b.min * 60;
        if (t < acc + w) ph = { tipo: "work", idx: i, inFase: t - acc, dur: w };
        else acc += w;
      }
    }
    done = !ph;
    const multi = amBlocks.length > 1;
    if (done) {
      display = fmt(0);
      label = "Tempo scaduto";
      sub = multi ? `${amBlocks.length} × AMRAP` : `AMRAP ${cfg.amrapMin}'`;
      dial = { top: "Finito", frac: 1, riposo: false };
    } else if (ph.tipo === "rest") {
      display = fmt(Math.ceil(ph.dur - ph.inFase));
      label = `Riposo — prossimo: AMRAP ${amBlocks[ph.idx].min}'`;
      sub = `AMRAP · riposo prima del ${ph.idx + 1}°`;
      colore = BLU;
      dial = { top: `Riposo`, topPiccolo: true, frac: ph.inFase / ph.dur, riposo: true, centerSub: "prossimo AMRAP" };
    } else {
      display = fmt(Math.ceil(ph.dur - ph.inFase));
      label = "Tempo rimanente";
      sub = multi ? `AMRAP ${ph.idx + 1} di ${amBlocks.length} · ${amBlocks[ph.idx].min}'` : `AMRAP ${cfg.amrapMin}'`;
      dial = {
        top: multi ? `${ph.idx + 1} di ${amBlocks.length}` : `${amBlocks[ph.idx].min} minuti`,
        topSub: multi ? `${amBlocks[ph.idx].min} minuti` : null,
        frac: ph.inFase / ph.dur, riposo: false,
      };
    }
    frac = Math.min(1, t / amTotal);
  } else if (mode === "fortime") {
    if (cfg.capMin <= 0) {
      // Senza cap: cronometro libero, nessun quadrante (non c'è un traguardo noto)
      done = fermato != null;
      display = fmt(t);
      label = fermato != null ? "Tempo finale" : "Tempo trascorso";
      sub = "senza time cap";
    } else {
      const macro = ftOne + ftSetRest;
      done = fermato != null || t >= ftTotal;
      const setIdx = ftSets > 1 ? Math.min(ftSets - 1, Math.floor(t / macro)) : 0;
      const inMacro = ftSets > 1 ? t - setIdx * macro : t;
      const inSetRest = ftSets > 1 && setIdx < ftSets - 1 && inMacro >= ftOne;
      if (inSetRest) {
        const restRem = ftSetRest - (inMacro - ftOne);
        display = fmt(Math.ceil(restRem));
        label = `Riposo — set ${setIdx + 1}/${ftSets} completato`;
        sub = `FOR TIME · set ${setIdx + 1} di ${ftSets}`;
        colore = BLU;
        dial = { top: `Riposo · set ${setIdx + 1}/${ftSets}`, topPiccolo: true, frac: (inMacro - ftOne) / ftSetRest, riposo: true, centerSub: "prossimo set" };
      } else {
        const inSet = Math.min(inMacro, ftOne);
        display = fmt(fermato != null ? fermato : inSet);
        label = fermato != null ? "Tempo finale" : done ? "Time cap" : "Tempo trascorso";
        sub = ftSets > 1 ? `FOR TIME · set ${setIdx + 1}/${ftSets} · cap ${cfg.capMin}'` : `cap ${cfg.capMin}'`;
        dial = {
          top: done ? "Finito" : ftSets > 1 ? `${setIdx + 1} di ${ftSets}` : null,
          topSub: `cap ${cfg.capMin} min`,
          frac: done ? 1 : inSet / ftOne, riposo: false,
        };
      }
      frac = Math.min(1, t / ftTotal);
    }
  } else if (mode === "emom") {
    const macroCiclo = emOneSec + emSetRest;
    done = t >= emTotal;
    const setIdx = emSets > 1 ? Math.min(emSets - 1, Math.floor(t / macroCiclo)) : 0;
    const inMacro = emSets > 1 ? t - setIdx * macroCiclo : t;
    const inSetRest = emSets > 1 && setIdx < emSets - 1 && inMacro >= emOneSec;
    const setTag = emSets > 1 ? ` · set ${setIdx + 1}/${emSets}` : "";
    if (inSetRest) {
      const restRem = emSetRest - (inMacro - emOneSec);
      display = fmt(Math.ceil(restRem));
      label = `Riposo — set ${setIdx + 1}/${emSets} completato`;
      sub = `EMOM · set ${setIdx + 1} di ${emSets}`;
      colore = BLU;
      dial = { top: `Riposo · set ${setIdx + 1}/${emSets}`, topPiccolo: true, frac: (inMacro - emOneSec) / emSetRest, riposo: true, centerSub: "prossimo set", setIdx };
    } else {
      const round = Math.min(cfg.emomRounds, Math.floor(inMacro / cfg.emomIntSec) + 1);
      const rem = done ? 0 : cfg.emomIntSec - (inMacro % cfg.emomIntSec);
      display = fmt(Math.ceil(rem));
      label = done ? "Finito" : `Round ${round} di ${cfg.emomRounds}${setTag}`;
      sub = emSets > 1
        ? `EMOM · set ${setIdx + 1}/${emSets} · intervallo ${cfg.emomIntSec}"`
        : `EMOM · intervallo ${cfg.emomIntSec}"`;
      dial = { top: `${round}/${cfg.emomRounds}`, frac: done ? 1 : (inMacro % cfg.emomIntSec) / cfg.emomIntSec, riposo: false, setIdx };
    }
    frac = Math.min(1, t / emTotal);
  } else if (mode === "tabata") {
    const ciclo = cfg.tabWorkSec + cfg.tabRestSec;
    const macroCiclo = tabOneSec + tabSetRest;
    done = t >= tabTotal;
    const macroIdx = tabSets > 1 ? Math.min(tabSets - 1, Math.floor(t / macroCiclo)) : 0;
    const inMacro = tabSets > 1 ? t - macroIdx * macroCiclo : t;
    const inSetRest = tabSets > 1 && macroIdx < tabSets - 1 && inMacro >= tabOneSec;
    if (inSetRest) {
      const restRem = tabSetRest - (inMacro - tabOneSec);
      display = fmt(Math.ceil(restRem));
      label = `Riposo — set ${macroIdx + 1}/${tabSets} completato`;
      sub = `Tabata · set ${macroIdx + 1} di ${tabSets}`;
      colore = BLU;
      dial = { top: `Riposo · set ${macroIdx + 1}/${tabSets}`, topPiccolo: true, frac: (inMacro - tabOneSec) / tabSetRest, riposo: true, centerSub: "prossimo set" };
    } else {
      const round = Math.min(cfg.tabRounds, Math.floor(inMacro / ciclo) + 1);
      const inCiclo = inMacro % ciclo;
      const inWork = inCiclo < cfg.tabWorkSec;
      const rem = done ? 0 : inWork ? cfg.tabWorkSec - inCiclo : ciclo - inCiclo;
      display = fmt(Math.ceil(rem));
      const setTag = tabSets > 1 ? ` · set ${macroIdx + 1}/${tabSets}` : "";
      label = done ? "Finito" : inWork ? `LAVORO — round ${round}/${cfg.tabRounds}${setTag}` : `riposo — round ${round}/${cfg.tabRounds}${setTag}`;
      sub = `Tabata ${fmtSecLbl(cfg.tabWorkSec)}/${fmtSecLbl(cfg.tabRestSec)} × ${cfg.tabRounds}${tabSets > 1 ? ` × ${tabSets} set` : ""}`;
      colore = done ? def.colore : inWork ? def.colore : BLU;
      // L'arco segue il segmento in corso (lavoro o riposo), non il ciclo intero
      const segDur = inWork ? cfg.tabWorkSec : cfg.tabRestSec;
      const segIn  = inWork ? inCiclo : inCiclo - cfg.tabWorkSec;
      dial = {
        top: `${round}/${cfg.tabRounds}`,
        topSub: `${inWork ? "Lavoro" : "Riposo"}${setTag}`,
        frac: done ? 1 : segIn / segDur,
        riposo: false,
      };
    }
    frac = Math.min(1, t / tabTotal);
  } else {
    // DEATH BY
    done = fermato != null;
    const round = Math.floor(t / cfg.dbIntSec) + 1;
    const repsTarget = cfg.dbStartRep + round - 1;
    const inInt = t % cfg.dbIntSec;
    const rem = cfg.dbIntSec - inInt;
    display = fmt(Math.ceil(rem));
    label = done
      ? `Fermato al round ${Math.floor(fermato / cfg.dbIntSec) + 1} (${cfg.dbStartRep + Math.floor(fermato / cfg.dbIntSec)} reps)`
      : `Round ${round} — ${repsTarget} rep${repsTarget !== 1 ? "s" : ""}`;
    sub = `Death by · ogni ${fmtSec(cfg.dbIntSec)}`;
    frac = inInt / cfg.dbIntSec;
    // Non c'è un totale: il round non ha un "di N", si va finché si regge
    const rFin = done ? Math.floor(fermato / cfg.dbIntSec) + 1 : round;
    const repsFin = cfg.dbStartRep + rFin - 1;
    dial = {
      top: `Round ${rFin}`,
      topDone: `Fermato al round ${rFin}`,
      topSub: `${repsFin} rep${repsFin !== 1 ? "s" : ""}`,
      frac: done ? 1 : inInt / cfg.dbIntSec,
      riposo: false,
    };
  }

  // Il colore della fase su tutto lo schermo
  const minutoLibero = mode === "emom" && minuti.length > 1 && t >= 0 && !minuti[Math.floor((emSets > 1 ? t % (emOneSec + emSetRest) : t) / cfg.emomIntSec) % minuti.length].length;
  const largo = schermoPieno() && !done && fermato == null; // le misure restano le stesse anche in pausa: i tasti non si spostano
  const pieno = useSchermoFase(!running || done ? null : t < 0 ? "preparati" : colore === BLU || minutoLibero ? "riposo" : "lavoro");

  // ── Beep ──
  useEffect(() => {
    if (!running) return;
    const k = String(sec);
    const once = (id, evento, n) => { if (!beeped.current.has(id)) { beeped.current.add(id); segnala(evento, n); } };
    const annuncia = (id, lista, prima) => { if (!beeped.current.has(id)) { beeped.current.add(id); dici(fraseEsercizi(lista, prima)); } };
    const primi = mode === "emom" ? minuti[0] : mode === "tabata" ? [esercizioTabata(esercizi, 0, 0, cfg)].filter(Boolean) : esercizi?.length <= 4 ? esercizi : null;
    if (t < 0 && -sec >= 6 && primi?.length) annuncia("primo", primi, "Si parte con");
    if (t < 0) { if (-sec <= 3) once("prep:" + k, "conta", -sec); return; }
    if (sec === 0) once("go", "via");
    if (mode === "amrap") {
      // Avviso a fine di ogni blocco (non solo alla fine del totale)
      let acc2 = 0;
      for (const b of amBlocks) {
        if (b.rest) {
          const via = acc2 + b.rest - sec;
          if (via <= 3 && via > 0) once("warn:" + k, "conta", via);
          acc2 += b.rest;
          if (sec === acc2) once("blk:" + k, "via");
        }
        const fine = acc2 + b.min * 60;
        const rem = fine - sec;
        if (rem <= 3 && rem > 0) once("warn:" + k, "conta", rem);
        if (sec === fine && sec < amTotal) once("blk:" + k, amBlocks[amBlocks.indexOf(b) + 1]?.rest ? "riposo" : "via");
        acc2 = fine;
      }
      if (sec >= amTotal) once("end", "fine");
    } else if (mode === "fortime" && cfg.capMin > 0) {
      const macro2 = ftOne + ftSetRest;
      const setIdx2 = ftSets > 1 ? Math.min(ftSets - 1, Math.floor(sec / macro2)) : 0;
      const inMacro2 = ftSets > 1 ? sec - setIdx2 * macro2 : sec;
      const inRest2 = ftSets > 1 && setIdx2 < ftSets - 1 && inMacro2 >= ftOne;
      if (inRest2) {
        const restRem2 = ftSetRest - (inMacro2 - ftOne);
        if (inMacro2 === ftOne) once("setrest:" + k, "riposo");
        if (restRem2 <= 3 && restRem2 > 0) once("srwarn:" + k, "conta", restRem2);
      } else {
        if (setIdx2 > 0 && inMacro2 === 0) once("set:" + k, "via");
        const rem = ftOne - inMacro2;
        if (rem <= 3 && rem > 0) once("warn:" + k, "conta", rem);
        // Segnale a intervalli opzionale: un bip ogni N secondi dentro il set
        if (cfg.ftSignal && cfg.ftSignalSec > 0 && inMacro2 > 0 && inMacro2 % cfg.ftSignalSec === 0 && inMacro2 < ftOne) {
          once("sig:" + k, "meta");
        }
      }
      if (sec >= ftTotal) once("end", "fine");
    } else if (mode === "fortime") {
      // Senza cap: solo il segnale a intervalli, se attivo
      if (cfg.ftSignal && cfg.ftSignalSec > 0 && sec > 0 && sec % cfg.ftSignalSec === 0) once("sig:" + k, "meta");
    } else if (mode === "emom") {
      // Con i set il tempo va letto dentro il blocco corrente, non sul totale
      const macroCiclo2 = emOneSec + emSetRest;
      const setIdx2 = emSets > 1 ? Math.min(emSets - 1, Math.floor(sec / macroCiclo2)) : 0;
      const inMacro2 = emSets > 1 ? sec - setIdx2 * macroCiclo2 : sec;
      const inSetRest2 = emSets > 1 && setIdx2 < emSets - 1 && inMacro2 >= emOneSec;
      if (inSetRest2) {
        const restRem2 = emSetRest - (inMacro2 - emOneSec);
        if (inMacro2 === emOneSec) once("setrest:" + k, "riposo");
        if (restRem2 <= 3 && restRem2 > 0) once("srwarn:" + k, "conta", restRem2);
      } else {
        const inInt = inMacro2 % cfg.emomIntSec;
        const rem = cfg.emomIntSec - inInt;
        if (rem <= 3 && sec < totalSec) once("warn:" + k, "conta", rem);
        // Con più minuti diversi si dice il prossimo, in tempo per finire prima del 3-2-1
        if (rem === 9 && minuti.length > 1 && inMacro2 + rem < emOneSec) annuncia("poi:" + k, minuti[(Math.floor(inMacro2 / cfg.emomIntSec) + 1) % minuti.length]);
        if (sec > 0 && inInt === 0 && sec < totalSec) once("round:" + k, minuti.length > 1 && !minuti[Math.floor(inMacro2 / cfg.emomIntSec) % minuti.length].length ? "riposo" : "via");
        if (inInt === Math.floor(cfg.emomIntSec / 2) && sec < totalSec) once("half:" + k, "meta");
      }
      if (sec >= totalSec) once("end", "fine");
    } else if (mode === "tabata") {
      const ciclo = cfg.tabWorkSec + cfg.tabRestSec;
      const macroCiclo2 = tabOneSec + tabSetRest;
      const macroIdx2 = tabSets > 1 ? Math.min(tabSets - 1, Math.floor(sec / macroCiclo2)) : 0;
      const inMacro2 = tabSets > 1 ? sec - macroIdx2 * macroCiclo2 : sec;
      const inSetRest2 = tabSets > 1 && macroIdx2 < tabSets - 1 && inMacro2 >= tabOneSec;
      if (sec > 0 && sec < tabTotal) {
        if (inSetRest2) {
          const restRem2 = tabSetRest - (inMacro2 - tabOneSec);
          if (inMacro2 === tabOneSec) once("setrest:" + k, "riposo");
          if (restRem2 <= 3 && restRem2 > 0) once("warn:" + k, "conta", restRem2);
        } else {
          const inCiclo = inMacro2 % ciclo;
          if (inMacro2 > 0 && inCiclo === 0) once("work:" + k, "via");
          if (inCiclo === cfg.tabWorkSec) {
            once("rest:" + k, "riposo");
            const r = Math.floor(inMacro2 / ciclo) + 1, fineSet = r >= cfg.tabRounds;
            if (esercizi?.length > 1 && !(fineSet && macroIdx2 >= tabSets - 1)) annuncia("poi:" + k, [esercizioTabata(esercizi, fineSet ? 0 : r, macroIdx2 + (fineSet ? 1 : 0), cfg)]);
          }
          const remPhase = inCiclo < cfg.tabWorkSec ? cfg.tabWorkSec - inCiclo : ciclo - inCiclo;
          if (remPhase <= 3) once("warn:" + k, "conta", remPhase);
        }
      }
      if (sec >= tabTotal) once("end", "fine");
    } else if (mode === "deathby") {
      if (sec > 0) {
        const inInt = sec % cfg.dbIntSec;
        if (inInt === 0) once("round:" + k, "via");
        if (inInt === Math.floor(cfg.dbIntSec / 2)) once("half:" + k, "meta");
        const remInInt = cfg.dbIntSec - inInt;
        if (remInInt <= 3 && remInInt > 0) once("warn:" + k, "conta", remInInt);
      }
    }
  }, [sec, running]);

  const pausa = () => setTimerSession(s => ({ ...s, pausedAt: (Date.now() - s.startTs) / 1000 }));
  const riprendi = () => setTimerSession(s => ({ ...s, startTs: Date.now() - s.pausedAt * 1000, pausedAt: null }));
  // Ricomincia = torna alla schermata armata col ▶
  const restart = () => { setTimerSession(s => ({ ...s, startTs: null, pausedAt: null, fermato: null, marks: [] })); beeped.current = new Set(); };

  // ── Schermata "armato": ▶ al centro, si parte quando vuoi ──
  // (dopo tutti gli hook: un early-return più in alto ne cambierebbe l'ordine al via)
  if (armed) {
    const via = () => {
      sbloccaAudio();
      beeped.current = new Set();
      setTimerSession(s => ({ ...s, startTs: Date.now() + Math.min(s.cfg.prepSec ?? PREP_SEC, 10) * 1000 }));
    };
    return (
      <div style={{ background: ui.card, border: "none", borderRadius: 24, padding: "22px 18px", textAlign: "center" }}>
        <div style={{ display: "flex", alignItems: "center", marginBottom: 4 }}>
          <span style={{ flex: 1, textAlign: "left", fontSize: 13, fontWeight: 650, color: def.colore, letterSpacing: 0 }}>{cond?.mio && <span style={{ display: "block", color: ui.t1, fontSize: 15 }}>{cond.nome}</span>}{cond?.mio ? riassunto(session) : def.label}</span>
          <button onClick={onExit} aria-label="Chiudi timer"
            style={{ width: 44, height: 44, margin: "-10px -12px -10px 0", flexShrink: 0, background: "none", border: "none", color: "#8B9199", fontSize: 15, cursor: "pointer", padding: 0 }}>✕</button>
        </div>
        <div style={{ height: 14 }} />
        <Dial frac={0} colore={def.colore}>
          <button onClick={via} aria-label="Avvia"
            style={{ background: "none", border: "none", cursor: "pointer", padding: 8, fontFamily: "inherit" }}>
            <div style={{ lineHeight: 0, color: def.colore }}><IconPlay size={120} /></div>
            <div style={{ fontSize: 13, color: "#F2F3F5", marginTop: 8 }}>tocca per iniziare</div>
          </button>
        </Dial>
        {session.durate && (
          <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 6, marginTop: 16 }}>
            <span style={{ fontSize: 13, color: ui.t3, marginRight: "auto" }}>Minuti</span>
            {session.durate.map(d => {
              const sel = cfg.capMin === d;
              return (
                <button key={d} type="button" aria-pressed={sel} onClick={() => setTimerSession(st => ({ ...st, cfg: { ...st.cfg, capMin: d } }))}
                  style={{ minWidth: 46, minHeight: 44, background: sel ? `${def.colore}22` : ui.inset, border: "none", borderRadius: 10, color: sel ? def.colore : ui.t2, fontSize: 15, fontWeight: sel ? 650 : 500, cursor: "pointer", fontFamily: "inherit" }}>{d}</button>
              );
            })}
          </div>
        )}
        <SchedaCircuito cond={cond} colore={def.colore} />
        {(!cond || cond.mio) && esercizi?.length > 0 && <ListaEsercizi esercizi={esercizi} minuti={minuti} cfg={cfg} />}
        <OpzioniTimer prep={prepSec} onPrep={sec => setTimerSession(st => ({ ...st, cfg: { ...st.cfg, prepSec: sec } }))} />
      </div>
    );
  }

  const inPrep = t < 0;
  // Il totale serve dove il numero grande è un altro: quello dell'intervallo in corso
  const conTotale = mode === "emom" || mode === "tabata" || (mode === "amrap" && amBlocks.length > 1);
  // ✕ e ↺ buttano via il lavoro: a cronometro partito si chiede
  const chiedi = (cosa, fai) => (t < 1 ? fai() : setConferma(cosa));
  const perso = [fmt(Math.min(fermato != null ? fermato : t, totalSec)), marks.length && `${marks.length} round`].filter(Boolean).join(" e ");
  const lastSplit = marks.length ? marks[marks.length - 1] - (marks.length > 1 ? marks[marks.length - 2] : 0) : null;
  const conRound = (mode === "amrap" || mode === "fortime") && !inPrep && !done && fermato == null;

  // Bottone "Fermato!" per death by (non ce la fa a finire il round)
  const showFermato = mode === "deathby" && running && !inPrep && !done;
  // Bottone "Traguardo!" per FOR TIME
  const showTraguardo = mode === "fortime" && running && !inPrep && !done;
  // Pulsante pausa/riprendi visibile?
  const showPauseResume = !done && fermato == null;

  return (
    <div style={{ ...(largo ? { "--lato": "min(100vw - 40px, 400px)" } : null), background: largo ? "transparent" : ui.card, border: "none", borderRadius: 24, padding: largo ? "6px 4px 22px" : "22px 18px", textAlign: "center", boxShadow: running && !largo ? `0 0 0 1px ${colore}33, 0 10px 40px ${colore}14` : "none", transition: "box-shadow 300ms ease" }}>
      <div style={{ display: "flex", alignItems: "center", marginBottom: 4 }}>
        <span style={{ flex: 1, textAlign: "left", fontSize: 13, fontWeight: 650, color: su(colore), letterSpacing: 0, minWidth: 0, overflowWrap: "anywhere" }}>{cond?.mio && <span style={{ display: "block", color: su(ui.t1), fontSize: 15 }}>{cond.nome}</span>}{sub}</span>
        <button onClick={() => chiedi("esci", onExit)} aria-label="Chiudi timer"
          style={{ width: 44, height: 44, margin: "-10px -12px -10px 0", flexShrink: 0, background: "none", border: "none", color: su("#8B9199"), fontSize: 15, cursor: "pointer", padding: 0 }}>✕</button>
      </div>

      {dial ? (
        // Quadrante circolare: l'arco segue la fase in corso (intervallo, blocco o set),
        // il contatore sopra e il tempo totale sotto.
        <>
          <div style={{ fontSize: (done && dial.topDone) || dial.topPiccolo ? 26 : 34, fontWeight: 700, color: su(inPrep ? "#F0883E" : done ? "#3FB950" : dial.riposo ? BLU : "#F2F3F5"), letterSpacing: -1, lineHeight: 1.1, margin: "10px 0 2px", fontVariantNumeric: "tabular-nums", minHeight: 44 }}>
            {inPrep ? "Preparati" : done ? (dial.topDone || "Finito") : dial.top || dial.topSub}
          </div>
          {(mode === "amrap" ? amBlocks.length > 1 : mode !== "fortime" || ftSets > 1) && (
            <div style={{ fontSize: 15, fontWeight: 700, color: su("#A3A9B1"), marginBottom: 8, minHeight: 19 }}>
              {!inPrep && dial.top ? dial.topSub : ""}
            </div>
          )}
          <Dial frac={inPrep ? frac : dial.frac} colore={inPrep ? "#F0883E" : done ? "#3FB950" : colore}>
            <div style={{ fontFamily: "var(--font-display)", fontSize: cifre(display), whiteSpace: "nowrap", fontWeight: 600, color: su(done ? "#3FB950" : running ? colore : "#F2F3F5"), fontVariantNumeric: "tabular-nums", lineHeight: 1, letterSpacing: 0, transition: "color 300ms ease" }}>
              {display}
            </div>
            {dial.centerSub && (
              <div style={{ fontSize: 13, color: su("#8B9199"), marginTop: 6 }}>{dial.centerSub}</div>
            )}
            {!running && !done && !inPrep && !dial.centerSub && (
              <div style={{ fontSize: 13, color: "#8B9199", marginTop: 6 }}>in pausa</div>
            )}
          </Dial>
          {conTotale && (
            <div style={{ fontSize: 15, color: su("#A3A9B1"), marginTop: 14, fontVariantNumeric: "tabular-nums" }}>
              Tempo totale: <span style={{ color: su("#F2F3F5"), fontWeight: 700 }}>{fmt(Math.max(0, Math.min(t, totalSec)))}</span>
            </div>
          )}
        </>
      ) : (
        <>
          <div style={{ fontSize: 15, fontWeight: 650, color: su(inPrep ? "#F0883E" : done ? "#3FB950" : ui.t2), letterSpacing: "-0.01em", margin: "14px 0 6px" }}>{label}</div>
          <div style={{ fontFamily: "var(--font-display)", whiteSpace: "nowrap", fontSize: `calc(${LATO} * ${display.length > 5 ? 0.32 : 0.4})`, fontWeight: 600, color: su(done ? "#3FB950" : running ? colore : "#F2F3F5"), fontVariantNumeric: "tabular-nums", lineHeight: 1, letterSpacing: 0, transition: "color 300ms ease" }}>
            {display}
          </div>

          {frac !== null && (
            <div style={{ height: 5, background: pista("rgba(255,255,255,0.07)"), borderRadius: 3, marginTop: 18, overflow: "clip" }}>
              <div style={{ height: "100%", width: `${frac * 100}%`, background: su(inPrep ? "#F0883E" : done ? "#3FB950" : colore), borderRadius: 3, transition: "width 300ms linear" }} />
            </div>
          )}
        </>
      )}

      {/* EMOM con esercizi: quelli del minuto in corso, poi si ricomincia dal primo.
          L'indice segue i round del set: al set successivo si riparte da capo. */}
      {mode === "emom" && esercizi?.length > 0 && !inPrep && !done && !dial?.riposo && (() => {
        const macroCiclo3 = emOneSec + emSetRest;
        const inMacro3 = emSets > 1 ? t - Math.min(emSets - 1, Math.floor(t / macroCiclo3)) * macroCiclo3 : t;
        const idx = Math.floor(inMacro3 / cfg.emomIntSec) % minuti.length;
        const cur = minuti[idx], next = minuti[(idx + 1) % minuti.length];
        const uno = e => `${e.reps ? `${e.reps} × ` : ""}${testoEn(e.nome)}`;
        return (
          <div style={{ marginTop: 16, background: pieno ? ui.card : cur.length ? `${def.colore}14` : "rgba(88,166,255,0.12)", border: "none", borderRadius: 14, padding: "14px 12px" }}>
            {cur.length ? cur.map((e, i) => <div key={i} style={{ fontSize: 20, fontWeight: 700, lineHeight: 1.35, color: def.colore, overflowWrap: "anywhere" }}>{uno(e)}</div>)
              : <div style={{ fontSize: 20, fontWeight: 700, color: "#58A6FF" }}>Riposo</div>}
            {minuti.length > 1 && (
              <div style={{ fontSize: 13, color: ui.t2, marginTop: 6, lineHeight: 1.4 }}>poi: {next.map(uno).join(" + ") || "riposo"}</div>
            )}
          </div>
        );
      })()}

      {/* Altri modi con esercizi: lista fissa del round sotto il cronometro */}
      {mode !== "emom" && (!cond || cond.mio) && esercizi?.length > 0 && !inPrep && <ListaEsercizi esercizi={esercizi} />}
      {mode === "tabata" && esercizi?.length > 1 && !inPrep && !done && (() => {
        const ciclo = cfg.tabWorkSec + cfg.tabRestSec, macro = tabOneSec + tabSetRest;
        const set = tabSets > 1 ? Math.min(tabSets - 1, Math.floor(t / macro)) : 0, dentro = t - set * macro;
        const r = Math.min(cfg.tabRounds, Math.floor(dentro / ciclo)), pausa = r >= cfg.tabRounds || dentro % ciclo >= cfg.tabWorkSec;
        const fineSet = pausa && r + 1 >= cfg.tabRounds;
        if (fineSet && set >= tabSets - 1) return null;
        const e = esercizioTabata(esercizi, fineSet ? 0 : pausa ? r + 1 : r, set + (fineSet ? 1 : 0), cfg);
        return <div style={{ marginTop: 12, fontSize: 17, fontWeight: 700, color: su(pausa ? BLU : def.colore) }}>{pausa ? "Poi " : ""}{testoEn(e.nome)}</div>;
      })()}

      {/* La scheda resta sotto gli occhi anche a cronometro avviato: e' li'
          che serve leggerla, non prima di partire. */}
      <SchedaCircuito cond={cond} colore={def.colore} />

      {/* Tap round per AMRAP / FOR TIME */}
      {(mode === "amrap" || mode === "fortime") && !inPrep && (
        <button onClick={() => conRound && running && setTimerSession(s => ({ ...s, marks: [...s.marks, t] }))} disabled={!conRound || !running}
          style={{ width: "100%", marginTop: 16, padding: "16px 10px", background: pieno ? ui.card : conRound && running ? `${def.colore}1F` : ui.inset, border: `1px dashed ${conRound && running ? def.colore + "88" : "#2A2A2E"}`, borderRadius: 14, cursor: conRound && running ? "pointer" : "default", fontFamily: "inherit" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 14 }}>
            <span style={{ fontSize: 34, fontWeight: 700, color: conRound && running ? def.colore : "#8B9199", fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>{marks.length}</span>
            <span style={{ textAlign: "left" }}>
              <span style={{ display: "block", fontSize: 15, fontWeight: 650, color: conRound && running ? ui.t1 : ui.t3, letterSpacing: "-0.01em" }}>+ Round</span>
              <span style={{ display: "block", fontSize: 13, color: ui.t3, marginTop: 1 }}>
                {lastSplit !== null ? `ultimo giro: ${fmt(lastSplit)}` : "tocca a ogni giro completato"}
              </span>
            </span>
          </div>
        </button>
      )}

      <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
        {showTraguardo && (
          <button onClick={() => setTimerSession(s => ({ ...s, fermato: t }))}
            style={{ flex: 2, background: ui.accent, color: "#0A0A0B", border: "none", borderRadius: 14, padding: "16px", fontWeight: 700, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>
            ⏹ Traguardo!
          </button>
        )}
        {showFermato && (
          <button onClick={() => setTimerSession(s => ({ ...s, fermato: t }))}
            style={{ flex: 2, background: "#F85149", color: "#FFFFFF", border: "none", borderRadius: 14, padding: "16px", fontWeight: 700, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>
            ✕ Fermato
          </button>
        )}
        {showPauseResume && (
          <button onClick={() => { running ? pausa() : riprendi(); sbloccaAudio(); }}
            style={{ flex: (showTraguardo || showFermato) ? 1 : 2, background: running ? ui.card2 : colore, color: running ? ui.t1 : "#0A0A0B", border: "none", borderRadius: 14, padding: "16px", fontWeight: 700, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>
            {running ? "⏸ Pausa" : "▶ Riprendi"}
          </button>
        )}
        <button onClick={() => chiedi("ricomincia", restart)} aria-label="Ricomincia"
          style={{ flex: 1, background: ui.card2, color: ui.t2, border: "none", borderRadius: 14, padding: "16px", fontWeight: 600, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>
          ↺
        </button>
      </div>

      {(done || fermato != null) && (
        <>
          <div style={{ marginTop: 12, fontSize: 13, color: "#3FB950", fontWeight: 700 }}>
            {mode === "fortime" && fermato != null && `Finito in ${fmt(fermato)}${marks.length ? ` · ${marks.length} round` : ""}`}
            {mode === "amrap" && done && `${marks.length} round completati`}
            {(mode === "emom" || mode === "tabata") && done && "Workout completato ✓"}
            {mode === "deathby" && fermato != null && "Sessione terminata ✓"}
          </div>

          <ResocontoGiri giri={giriDaIstanti(marks, Math.min(fermato != null ? fermato : t, totalSec))} colore={def.colore} />
          {onSave && (
            <button onClick={() => {
              const risultato =
                mode === "fortime" ? `${fmt(fermato != null ? fermato : totalSec)}${marks.length ? ` · ${marks.length} round` : ""}` :
                mode === "amrap"   ? `${marks.length} round` :
                mode === "emom"    ? `${cfg.emomRounds} round completati${emSets > 1 ? ` × ${emSets} set` : ""}` :
                mode === "tabata"  ? "completato" :
                /* deathby */        `round ${Math.floor((fermato || 0) / cfg.dbIntSec) + 1} (${cfg.dbStartRep + Math.floor((fermato || 0) / cfg.dbIntSec)} reps)`;
              const sub =
                mode === "amrap"   ? nomeAmrap(cfg) :
                mode === "fortime" ? (cfg.capMin > 0 ? `FOR TIME · cap ${cfg.capMin}'${ftSets > 1 ? ` × ${ftSets} set` : ""}` : "FOR TIME") :
                mode === "emom"    ? `EMOM ${fmtSec(cfg.emomIntSec)} × ${cfg.emomRounds}${emSets > 1 ? ` × ${emSets} set` : ""}` :
                mode === "tabata"  ? `TABATA ${fmtSecLbl(cfg.tabWorkSec)}/${fmtSecLbl(cfg.tabRestSec)} × ${cfg.tabRounds}${(cfg.tabSets || 1) > 1 ? ` × ${cfg.tabSets} set` : ""}` :
                /* deathby */        nomeDeathby(cfg);
              // Se il timer è stato aperto da un WOD, il risultato torna al WOD in formato strutturato
              const wodRisultato = session.wod ? (
                mode === "amrap"
                  ? { tipo: "rounds", rounds: marks.length, reps: 0 }
                  : { tipo: "time", min: Math.floor((fermato != null ? fermato : totalSec) / 60), sec: Math.floor((fermato != null ? fermato : totalSec) % 60) }
              ) : null;
              // I giri e il circuito di provenienza vanno salvati insieme al
              // risultato: sono quello che rende possibile il resoconto e il
              // confronto con le volte precedenti.
              onSave({
                mode, sub, esercizi: esercizi || null, risultato, colore: def.colore,
                wod: session.wod || null, wodRisultato,
                cond: session.cond || null,
                giri: giriDaIstanti(marks, Math.min(fermato != null ? fermato : t, totalSec)),
                durataSec: Math.round(Math.min(fermato != null ? fermato : t, totalSec)), // a telefono bloccato t va oltre la fine
              });
            }}
              style={{ width: "100%", marginTop: 12, background: ui.accent, color: "#0A0A0B", border: "none", borderRadius: 14, padding: "16px", fontWeight: 700, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>
              {session.wod ? `Salva risultato · ${session.wod.nome}` : "Salva nel diario"}
            </button>
          )}
          {onSalvaCircuito && !session.wod && !cond && (
            <button onClick={onSalvaCircuito}
              style={{ width: "100%", marginTop: 8, minHeight: 48, background: ui.card2, color: ui.t1, border: "none", borderRadius: 14, fontWeight: 600, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>
              Salva anche come circuito
            </button>
          )}
        </>
      )}

      {conferma && (
        <Foglio titolo={conferma === "esci" ? "Chiudere il timer?" : "Ricominciare da capo?"} sotto={`${done || fermato != null ? "Non è ancora salvato: perdi" : "Perdi"} ${perso}.`} onClose={() => setConferma(null)}>
          <button onClick={() => { const c = conferma; setConferma(null); (c === "esci" ? onExit : restart)(); }}
            style={{ width: "100%", minHeight: 52, marginTop: 16, borderRadius: 14, border: "none", background: ui.card, color: ui.red, fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>{conferma === "esci" ? "Chiudi senza salvare" : "Ricomincia"}</button>
          <button onClick={() => setConferma(null)}
            style={{ width: "100%", minHeight: 52, marginTop: 8, borderRadius: 14, border: "none", background: ui.accent, color: "#1A1A00", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Torna al timer</button>
        </Foglio>
      )}
    </div>
  );
}

// ── Opzioni per i picker ──────────────────────────────────────────────────────
const OPT_MINUTI     = [...Array.from({ length: 30 }, (_, i) => i + 1), 35, 40, 45, 50, 60];
const OPT_INTERVALLO = [15, 20, 30, 40, 45, 60, 75, 90, 105, 120, 150, 180, 240, 300];
// 1"–60" a passo 1, poi 1'10"–3' a passo 10" (oltre c'è il tempo personalizzato)
const OPT_SEC_180    = [...Array.from({ length: 60 }, (_, i) => i + 1), 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 170, 180];
const OPT_ROUND      = Array.from({ length: 30 }, (_, i) => i + 1);
// Etichetta compatta per secondi: 45" · 1' · 1'10'' · 3'
const fmtSecLbl = s => s % 60 === 0 && s >= 60 ? `${s / 60}'` : s > 60 ? `${Math.floor(s / 60)}'${s % 60}''` : `${s}"`;
const OPT_DB_INT     = [30, 45, 60, 90, 120];
const OPT_DB_START   = Array.from({ length: 10 }, (_, i) => i + 1);
const OPT_TAB_SETS   = Array.from({ length: 9 }, (_, i) => i + 2); // 2–10 set
const OPT_SET_REST   = [15, 30, 45, 60, 90, 120, 150, 180, 240, 300];

// ── Vista principale ──────────────────────────────────────────────────────────
export function TimerView() {
  const { setView, todayKeyNow, timerDkey, setTimerDkey, logTimerWod, logWodResult, mieiCircuiti, salvaCircuito, circuitoBozza, setCircuitoBozza } = useAppContext();
  const session = useSyncExternalStore(subscribeTimerSession, getTimerSession);
  // Creazione o modifica di un circuito: la stessa schermata, senza toccare le
  // impostazioni abituali del Timer. Uscendo si perde solo la bozza.
  const [bozza] = useState(circuitoBozza);
  useEffect(() => { setCircuitoBozza(null); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [foglio, setFoglio] = useState(null); // "salva" | "scegli"
  const [mode, setMode] = useState(bozza?.mode || "amrap");
  // Config persistita: le impostazioni (inclusa la preparazione) si ritrovano al prossimo avvio.
  const [cfg, setCfg] = useState(() => ({
    amrapMin: 12, amrapExtra: [],
    capMin: 0, ftSets: 1, ftSetRest: 120, ftSignal: false, ftSignalSec: 60,
    emomRounds: 10, emomIntSec: 60, emomSets: 1, emomSetRest: 60,
    tabWorkSec: 20, tabRestSec: 10, tabRounds: 8, tabSets: 1, tabSetRest: 60,
    dbIntSec: 60, dbStartRep: 1,
    prepSec: PREP_SEC,
    esercizi: [],
    ...(bozza ? { ...bozza.cfg, esercizi: bozza.esercizi || [], ...(bozza.mode === "emom" ? daMinuti(minutiEmom(bozza.esercizi, bozza.cfg.emomMinuti || 1)) : {}) } : loadLS("pb_timer_cfg", {})),
  }));
  const up = patch => setCfg(c => { const next = { ...c, ...patch }; if (!bozza) saveLS("pb_timer_cfg", next); return next; });
  const def = modoDef(mode);
  const [picker, setPicker] = useState(null);
  const prep = Math.min(cfg.prepSec ?? PREP_SEC, 10); // max 10": i vecchi valori salvati vengono limitati

  // Esercizi del round (opzionali): nome + reps, scritti liberi
  const esercizi = cfg.esercizi || [];
  const minutiEdit = minutiEmom(insieme(esercizi), Math.max(1, cfg.emomMinuti || 1));
  // Quello che parte o si salva: in un EMOM ogni esercizio porta il suo minuto
  const pronto = mode === "emom" ? daMinuti(minutiEdit) : { esercizi };

  const avvia = () => {
    sbloccaAudio();
    // Parte subito, con la preparazione. La pagina col ▶ resta per i circuiti: lì prima si legge
    setTimerSession({
      mode, cfg: { ...cfg, ...pronto },
      label: def.label, colore: def.colore,
      esercizi: pronto.esercizi.length ? pronto.esercizi : null,
      dkey: timerDkey || todayKeyNow(),
      startTs: Date.now() + prep * 1000,
      pausedAt: null, marks: [], fermato: null,
    });
  };

  const giorno = () => timerDkey || todayKeyNow();
  const attuale = { mode, cfg: soloDelModo(mode, cfg) };
  const alSalva = ({ nome, cardio }) => {
    // A timer finito il circuito nasce da quello che si è appena fatto
    const s = !bozza && getTimerSession();
    const c = salvaCircuito({ id: bozza?.id, nome, cardio, ...(s ? { mode: s.mode, cfg: s.cfg, esercizi: s.esercizi } : { mode, cfg: { ...cfg, ...pronto }, esercizi: pronto.esercizi }) });
    setFoglio(null);
    if (s) setTimerSession(x => ({ ...x, cond: condDelMio(comeWorkout(c)) }));
    if (bozza) setView("conditioning");
    return c;
  };

  // Salva il workout completato nel diario del giorno da cui è partito il timer
  const salvaNelDiario = payload => {
    const s = getTimerSession();
    const dkey = s?.dkey || todayKeyNow();
    // WOD aperto dal timer: salva come risultato del WOD (mantiene lo storico del benchmark)
    if (payload.wod && payload.wodRisultato && logWodResult) {
      logWodResult(dkey, payload.wod, payload.wodRisultato);
    } else {
      logTimerWod(dkey, payload);
    }
    setTimerSession(null);
    setTimerDkey(null);
    setView("calendar");
  };

  // In una riga, cosa sta per succedere
  const perSet = (n, riposo) => (n > 1 ? `, ${n} volte con ${fmtParla(riposo)} di pausa` : "");
  const ogni = s => (s === 60 ? "ogni minuto" : `ogni ${fmtParla(s)}`);
  const frase =
    mode === "amrap"    ? ((cfg.amrapExtra || []).length > 0
      ? `${fmtParla(cfg.amrapMin * 60)}, ${(cfg.amrapExtra || []).map(b => `pausa di ${fmtParla(b.rest)}, altri ${fmtParla(b.min * 60)}`).join(", ")}`
      : `${fmtParla(cfg.amrapMin * 60)}: quanti giri fai?`) :
    mode === "fortime"  ? (cfg.capMin > 0
      ? `Hai ${fmtParla(cfg.capMin * 60)} per finire${perSet(cfg.ftSets, cfg.ftSetRest)}`
      : "Parti, finisci, segna il tempo") :
    mode === "emom"     ? `${cfg.emomRounds} partenze, una ${ogni(cfg.emomIntSec)}${perSet(cfg.emomSets, cfg.emomSetRest)}` :
    mode === "tabata"   ? `${cfg.tabWorkSec}" di lavoro e ${cfg.tabRestSec}" di pausa, ${cfg.tabRounds} volte${cfg.tabSets > 1 ? `. Tutto per ${cfg.tabSets}, con ${fmtParla(cfg.tabSetRest)} in mezzo` : ""}` :
    /* deathby */         `Una ripetizione in più ${ogni(cfg.dbIntSec)}, finché ce la fai`;

  // Definizione dei picker per il campo attivo
  const pickers = {
    amrapMin:  { title: "Durata AMRAP",    custom: "min", options: OPT_MINUTI.map(m => ({ v: m, label: fmtParla(m * 60) })),                                         value: cfg.amrapMin,     set: v => up({ amrapMin: v }) },
    capMin:    { title: "Time cap",        custom: "min", options: [{ v: 0, label: "Nessun cap" }, ...OPT_MINUTI.map(m => ({ v: m, label: fmtParla(m * 60) }))],      value: cfg.capMin,       set: v => up({ capMin: v, ...(v <= 0 ? { ftSets: 1 } : {}) }) },
    ftSets:    { title: "Numero di set",   options: OPT_TAB_SETS.map(n => ({ v: n, label: `${n} set` })),                                             value: cfg.ftSets,       set: v => up({ ftSets: v }) },
    ftSetRst:  { title: "Riposo tra set",  custom: "sec", options: OPT_SET_REST.map(s => ({ v: s, label: fmtParla(s) })),                                            value: cfg.ftSetRest,    set: v => up({ ftSetRest: v }) },
    ftSignal:  { title: "Segnale ogni",    custom: "sec", options: OPT_INTERVALLO.map(s => ({ v: s, label: fmtParla(s) })),                                          value: cfg.ftSignalSec,  set: v => up({ ftSignalSec: v }) },
    emomInt:   { title: "Ogni quanto",     custom: "sec", options: OPT_INTERVALLO.map(s => ({ v: s, label: fmtParla(s) })),                                          value: cfg.emomIntSec,   set: v => up({ emomIntSec: v }) },
    emomTot:   { title: "Durata totale",   options: OPT_ROUND.map(r => ({ v: r, label: `${fmtParla(r * cfg.emomIntSec)} (${r}x)` })),                  value: cfg.emomRounds,   set: v => up({ emomRounds: v }) },
    emomSets:  { title: "Numero di set",   options: OPT_TAB_SETS.map(n => ({ v: n, label: `${n} set` })),                                             value: cfg.emomSets,     set: v => up({ emomSets: v }) },
    emomSetRst:{ title: "Riposo tra set",  custom: "sec", options: OPT_SET_REST.map(s => ({ v: s, label: fmtParla(s) })),                                            value: cfg.emomSetRest,  set: v => up({ emomSetRest: v }) },
    tabWork:   { title: "Lavoro",          custom: "sec", options: OPT_SEC_180.map(s => ({ v: s, label: fmtSecLbl(s) })),                                            value: cfg.tabWorkSec,   set: v => up({ tabWorkSec: v }) },
    tabRest:   { title: "Riposo",          custom: "sec", options: OPT_SEC_180.map(s => ({ v: s, label: fmtSecLbl(s) })),                                            value: cfg.tabRestSec,   set: v => up({ tabRestSec: v }) },
    tabRounds: { title: "Round",           options: OPT_ROUND.map(r => ({ v: r, label: `${r} round` })),                                              value: cfg.tabRounds,    set: v => up({ tabRounds: v }) },
    tabSets:   { title: "Numero di set",   options: OPT_TAB_SETS.map(n => ({ v: n, label: `${n} set` })),                                             value: cfg.tabSets,      set: v => up({ tabSets: v }) },
    tabSetRst: { title: "Riposo tra set",  custom: "sec", options: OPT_SET_REST.map(s => ({ v: s, label: fmtParla(s) })),                                            value: cfg.tabSetRest,   set: v => up({ tabSetRest: v }) },
    dbInt:     { title: "Ogni quanto",     custom: "sec", options: OPT_DB_INT.map(s => ({ v: s, label: s === 60 ? "1 minuto" : s === 120 ? "2 minuti" : `${s}"` })), value: cfg.dbIntSec,     set: v => up({ dbIntSec: v }) },
    dbStart:   { title: "Reps iniziali",   options: OPT_DB_START.map(n => ({ v: n, label: `${n} rep${n !== 1 ? "s" : ""}` })),                        value: cfg.dbStartRep,   set: v => up({ dbStartRep: v }) },
  };
  // Picker dei blocchi AMRAP aggiuntivi: sono variabili di numero, quindi generati qui
  (cfg.amrapExtra || []).forEach((b, i) => {
    const patch = p => up({ amrapExtra: (cfg.amrapExtra || []).map((x, j) => j === i ? { ...x, ...p } : x) });
    pickers[`amRest${i}`] = { title: `Riposo prima del ${i + 2}° AMRAP`, custom: "sec", options: OPT_SET_REST.map(s => ({ v: s, label: fmtParla(s) })), value: b.rest, set: v => patch({ rest: v }) };
    pickers[`amMin${i}`]  = { title: `Durata ${i + 2}° AMRAP`,           custom: "min", options: OPT_MINUTI.map(m => ({ v: m, label: fmtParla(m * 60) })), value: b.min,  set: v => patch({ min: v }) };
  });
  const pk = picker ? pickers[picker] : null;

  return (
    <div style={{ padding: "16px 0 24px" }}>
      {session && !bozza ? (
        <>
          {session.startTs == null && <div style={{ fontSize: 34, fontWeight: 700, color: ui.t1, letterSpacing: "-0.02em", lineHeight: 1.05, textTransform: "uppercase", marginBottom: 18 }}>Timer</div>}
          {session.mode === "tappe" ? (session.cond ? <TimerFasi session={session} /> : <TimerTappe session={session} />) : <RunningTimer session={session} onExit={() => setTimerSession(null)} onSave={salvaNelDiario} onSalvaCircuito={() => setFoglio("salva")} />}
        </>
      ) : (
        <>
          <div style={{ fontSize: 34, fontWeight: 700, color: ui.t1, letterSpacing: "-0.02em", lineHeight: 1.05, textTransform: bozza ? "none" : "uppercase", marginBottom: bozza ? 6 : 16, overflowWrap: "anywhere" }}>{!bozza ? "Timer" : bozza.id ? "Modifica" : "Nuovo circuito"}</div>
          {bozza && <div style={{ fontSize: 15, color: ui.t2, marginBottom: 18 }}>{bozza.id ? bozza.nome : "Scegli il formato e aggiungi gli esercizi."}</div>}
          {!bozza && mieiCircuiti.length > 0 && (
            <button onClick={() => setFoglio("scegli")}
              style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", minHeight: 52, padding: "0 16px", marginBottom: 14, background: ui.card, border: "none", borderRadius: 14, cursor: "pointer", fontFamily: "inherit", fontSize: 15 }}>
              <span style={{ color: ui.t1, fontWeight: 600 }}>I miei circuiti</span>
              <span style={{ color: ui.t2 }}>{mieiCircuiti.length} ›</span>
            </button>
          )}
          {/* Selettore modalità — 2 righe da 3 */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 24 }}>
            {MODI.map(m => {
              const sel = mode === m.id;
              return (
                <button key={m.id} onClick={() => setMode(m.id)}
                  style={{ flex: "1 0 calc(33.33% - 7px)", padding: "13px 2px", borderRadius: 14, border: "none", background: sel ? `${m.colore}22` : ui.card, color: sel ? m.colore : ui.t2, fontWeight: 650, fontSize: 13, cursor: "pointer", fontFamily: "inherit", letterSpacing: 0, transition: "all 150ms ease" }}>
                  {m.label}
                </button>
              );
            })}
          </div>

          {/* Titolo grande + frase descrittiva */}
          <div style={{ textAlign: "center", marginBottom: 20 }}>
            <div style={{ fontSize: 34, fontWeight: 700, color: ui.t1, letterSpacing: "-0.035em", lineHeight: 1 }}>
              {mode === "amrap" && (cfg.amrapExtra || []).length > 0 ? `${(cfg.amrapExtra || []).length + 1} x ${def.label}` : def.label}
            </div>
            <div style={{ fontSize: 15, color: ui.t2, marginTop: 10, lineHeight: 1.5, padding: "0 20px" }}>{frase}</div>
          </div>

          {/* Valori grandi tappabili */}
          <div style={{ marginBottom: 8 }}>
            {mode === "amrap" && (
              <>
                <ValueRow label="Durata" display={fmt(cfg.amrapMin * 60)} onTap={() => setPicker("amrapMin")} colore={def.colore} />
                {/* Blocchi AMRAP aggiuntivi: ognuno con il proprio riposo e la propria durata */}
                {(cfg.amrapExtra || []).map((b, i) => (
                  <div key={i} style={{ marginTop: 14, background: ui.card, border: "none", borderRadius: 18, padding: "14px 14px", position: "relative" }}>
                    <button onClick={() => up({ amrapExtra: (cfg.amrapExtra || []).filter((_, j) => j !== i) })} aria-label={`Rimuovi ${i + 2}° AMRAP`}
                      style={{ position: "absolute", top: 8, left: 10, background: "none", border: "none", color: "#8B9199", fontSize: 15, cursor: "pointer", padding: 2, lineHeight: 1 }}>
                      ✕
                    </button>
                    <div style={{ textAlign: "center", fontSize: 13, fontWeight: 700, color: "#A3A9B1", marginBottom: 4 }}>
                      {i + 2}. AMRAP ({fmtParla(b.min * 60)})
                    </div>
                    <ValueRow label="Riposo" display={fmtParla(b.rest)} onTap={() => setPicker(`amRest${i}`)} colore={def.colore} piccolo />
                    <ValueRow label="Durata" display={fmt(b.min * 60)} onTap={() => setPicker(`amMin${i}`)} colore={def.colore} piccolo />
                  </div>
                ))}
                <button onClick={() => up({ amrapExtra: [...(cfg.amrapExtra || []), { rest: 120, min: cfg.amrapMin }] })}
                  style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, width: "100%", marginTop: 14, padding: "10px", background: "transparent", border: "1px dashed rgba(255,255,255,0.15)", borderRadius: 14, color: ui.t2, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                  <span style={{ fontSize: 17, lineHeight: 1 }}>+</span> Una pausa e un altro blocco
                </button>
                {(cfg.amrapExtra || []).length > 0 && (
                  <div style={{ textAlign: "center", fontSize: 13, color: ui.t3, marginTop: 8 }}>
                    totale {fmt(cfg.amrapMin * 60 + (cfg.amrapExtra || []).reduce((s, b) => s + b.rest + b.min * 60, 0))}
                  </div>
                )}
              </>
            )}
            {mode === "fortime" && (
              <>
                <ValueRow label="Time cap" display={cfg.capMin > 0 ? fmt(cfg.capMin * 60) : "—"} onTap={() => setPicker("capMin")} colore={def.colore} />
                {/* Set: hanno senso solo col time cap, che dà la fine del set */}
                {cfg.capMin > 0 && (cfg.ftSets > 1 ? (
                  <div style={{ marginTop: 14, background: ui.card, border: "none", borderRadius: 18, padding: "14px 14px", position: "relative" }}>
                    <button onClick={() => up({ ftSets: 1 })} aria-label="Rimuovi set"
                      style={{ position: "absolute", top: 8, left: 10, background: "none", border: "none", color: "#8B9199", fontSize: 15, cursor: "pointer", padding: 2, lineHeight: 1 }}>
                      ✕
                    </button>
                    <ValueRow label="Set" display={String(cfg.ftSets)} onTap={() => setPicker("ftSets")} colore={def.colore} piccolo />
                    <ValueRow label="Riposo set" display={fmtParla(cfg.ftSetRest)} onTap={() => setPicker("ftSetRst")} colore={def.colore} piccolo />
                  </div>
                ) : (
                  <button onClick={() => up({ ftSets: 2 })}
                    style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, width: "100%", marginTop: 14, padding: "10px", background: "transparent", border: "1px dashed rgba(255,255,255,0.15)", borderRadius: 14, color: ui.t2, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                    <span style={{ fontSize: 17, lineHeight: 1 }}>+</span> Ripeti tutto più volte
                  </button>
                ))}
                {/* Segnale a intervalli: un bip ogni N per scandire il ritmo */}
                {cfg.ftSignal ? (
                  <div style={{ marginTop: 10 }}>
                    <button onClick={() => up({ ftSignal: false })}
                      style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, width: "100%", padding: "8px", background: "transparent", border: "none", color: def.colore, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                      <span style={{ fontSize: 15, lineHeight: 1 }}>✓</span> Un segnale ogni tot
                    </button>
                    <ValueRow label="Ogni" display={fmtParla(cfg.ftSignalSec)} onTap={() => setPicker("ftSignal")} colore={def.colore} piccolo />
                  </div>
                ) : (
                  <button onClick={() => up({ ftSignal: true })}
                    style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, width: "100%", marginTop: 10, padding: "10px", background: "transparent", border: "1px dashed rgba(255,255,255,0.15)", borderRadius: 14, color: ui.t2, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                    <span style={{ fontSize: 17, lineHeight: 1 }}>+</span> Un segnale ogni tot
                  </button>
                )}
                {cfg.capMin > 0 && cfg.ftSets > 1 && (
                  <div style={{ textAlign: "center", fontSize: 13, color: ui.t3, marginTop: 8 }}>
                    totale {fmt(cfg.ftSets * cfg.capMin * 60 + (cfg.ftSets - 1) * cfg.ftSetRest)}
                  </div>
                )}
              </>
            )}
            {mode === "emom" && (
              <>
                <ValueRow label="Ogni" display={fmt(cfg.emomIntSec)} onTap={() => setPicker("emomInt")} colore={def.colore} />
                <ValueRow label="per" display={fmt(cfg.emomRounds * cfg.emomIntSec)} onTap={() => setPicker("emomTot")} colore={def.colore} />
                <div style={{ textAlign: "center", fontSize: 13, color: ui.t3, marginTop: 2 }}>= {cfg.emomRounds} round</div>
                {/* Set opzionale: ripete il blocco di round con un riposo in mezzo */}
                {cfg.emomSets > 1 ? (
                  <div style={{ marginTop: 14, background: ui.card, border: "none", borderRadius: 18, padding: "14px 14px", position: "relative" }}>
                    <button onClick={() => up({ emomSets: 1 })} aria-label="Rimuovi set"
                      style={{ position: "absolute", top: 8, left: 10, background: "none", border: "none", color: "#8B9199", fontSize: 15, cursor: "pointer", padding: 2, lineHeight: 1 }}>
                      ✕
                    </button>
                    <ValueRow label="Set" display={String(cfg.emomSets)} onTap={() => setPicker("emomSets")} colore={def.colore} piccolo />
                    <ValueRow label="Riposo set" display={fmtParla(cfg.emomSetRest)} onTap={() => setPicker("emomSetRst")} colore={def.colore} piccolo />
                  </div>
                ) : (
                  <button onClick={() => up({ emomSets: 2 })}
                    style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, width: "100%", marginTop: 14, padding: "10px", background: "transparent", border: "1px dashed rgba(255,255,255,0.15)", borderRadius: 14, color: ui.t2, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                    <span style={{ fontSize: 17, lineHeight: 1 }}>+</span> Ripeti tutto più volte
                  </button>
                )}
                {cfg.emomSets > 1 && (
                  <div style={{ textAlign: "center", fontSize: 13, color: ui.t3, marginTop: 8 }}>
                    totale {fmt(cfg.emomSets * cfg.emomRounds * cfg.emomIntSec + (cfg.emomSets - 1) * cfg.emomSetRest)}
                  </div>
                )}
              </>
            )}
            {mode === "tabata" && (
              <>
                <ValueRow label="Serie" display={String(cfg.tabRounds)} onTap={() => setPicker("tabRounds")} colore={def.colore} />
                <ValueRow label="Lavoro" display={fmtSecLbl(cfg.tabWorkSec)} onTap={() => setPicker("tabWork")} colore={def.colore} />
                <ValueRow label="Riposo" display={fmtSecLbl(cfg.tabRestSec)} onTap={() => setPicker("tabRest")} colore={def.colore} />
                {/* Set opzionale */}
                {cfg.tabSets > 1 ? (
                  <div style={{ marginTop: 14, background: ui.card, border: "none", borderRadius: 18, padding: "14px 14px", position: "relative" }}>
                    <button onClick={() => up({ tabSets: 1 })} aria-label="Rimuovi set"
                      style={{ position: "absolute", top: 8, left: 10, background: "none", border: "none", color: "#8B9199", fontSize: 15, cursor: "pointer", padding: 2, lineHeight: 1 }}>
                      ✕
                    </button>
                    <ValueRow label="Set" display={String(cfg.tabSets)} onTap={() => setPicker("tabSets")} colore={def.colore} piccolo />
                    <ValueRow label="Riposo set" display={fmtParla(cfg.tabSetRest)} onTap={() => setPicker("tabSetRst")} colore={def.colore} piccolo />
                  </div>
                ) : (
                  <button onClick={() => up({ tabSets: 2 })}
                    style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, width: "100%", marginTop: 14, padding: "10px", background: "transparent", border: "1px dashed rgba(255,255,255,0.15)", borderRadius: 14, color: ui.t2, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                    <span style={{ fontSize: 17, lineHeight: 1 }}>+</span> Ripeti tutto più volte
                  </button>
                )}
                <div style={{ textAlign: "center", fontSize: 13, color: ui.t3, marginTop: 8 }}>
                  totale {fmt(cfg.tabSets > 1
                    ? cfg.tabSets * cfg.tabRounds * (cfg.tabWorkSec + cfg.tabRestSec) + (cfg.tabSets - 1) * cfg.tabSetRest
                    : cfg.tabRounds * (cfg.tabWorkSec + cfg.tabRestSec))}
                </div>
              </>
            )}
            {mode === "deathby" && (
              <>
                <ValueRow label="Ogni" display={fmtSec(cfg.dbIntSec)} onTap={() => setPicker("dbInt")} colore={def.colore} />
                <ValueRow label="Inizia da" display={`${cfg.dbStartRep} rep`} onTap={() => setPicker("dbStart")} colore={def.colore} />
                <div style={{ textAlign: "center", fontSize: 13, color: ui.t3, marginTop: 2 }}>Si comincia piano: il difficile arriva dopo</div>
              </>
            )}
          </div>

          {/* Esercizi del round — opzionali, entrano nel diario col risultato */}
          <div style={{ borderTop: `1px solid ${ui.hairline}`, marginTop: 14, paddingTop: 12 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: ui.t2, letterSpacing: "-0.01em", marginBottom: 10 }}>
              {mode === "emom" ? "Cosa fai, se vuoi scriverlo" : "Cosa fai in ogni giro, se vuoi scriverlo"}
            </div>
            {mode === "emom"
              ? <EditorMinuti minuti={minutiEdit} cfg={cfg} onChange={m => up(daMinuti(m))} />
              : <EditorEsercizi esercizi={esercizi} onChange={lista => up({ esercizi: lista })} />}
          </div>

          <OpzioniTimer prep={prep} onPrep={v => up({ prepSec: v })} titolo={bozza ? undefined : "Suoni, preparazione e recupero"}>
            {!bozza && <InterruttoreRecupero />}
          </OpzioniTimer>

          {bozza ? (
            <>
              <button onClick={() => setFoglio("salva")}
                style={{ width: "100%", marginTop: 20, background: ui.accent, color: "#0A0A0B", border: "none", borderRadius: 16, padding: "17px", fontWeight: 700, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>
                Continua
              </button>
              <button onClick={() => setView("conditioning")}
                style={{ width: "100%", minHeight: 48, marginTop: 8, background: "transparent", border: "none", color: ui.t2, fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                Annulla
              </button>
            </>
          ) : (
            <>
              <button onClick={() => setFoglio("salva")}
                style={{ width: "100%", minHeight: 48, marginTop: 8, background: ui.card2, color: ui.t1, border: "none", borderRadius: 16, fontWeight: 600, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>
                Salva come circuito
              </button>
              {/* Sempre a portata di pollice, senza scorrere */}
              <div style={{ position: "sticky", bottom: "var(--navbar-h)", zIndex: 5, margin: "8px -4px 0", padding: "8px 4px 10px", background: ui.bg }}>
                <button onClick={avvia}
                  style={{ width: "100%", minHeight: 54, background: def.colore, color: "#0A0A0B", border: "none", borderRadius: 16, fontWeight: 700, fontSize: 17, letterSpacing: "-0.01em", cursor: "pointer", fontFamily: "inherit" }}>
                  Avvia il timer
                </button>
              </div>
            </>
          )}
        </>
      )}

      {foglio === "salva" && (
        <SalvaCircuito iniziale={bozza || {}} onSalva={alSalva} onClose={() => setFoglio(null)}
          sotto={[riassunto(session && !bozza ? session : attuale), (n => n > 0 && `${n} ${n === 1 ? "esercizio" : "esercizi"}`)(((session && !bozza ? session.esercizi : esercizi) || []).length)].filter(Boolean).join(" · ")} />
      )}
      {foglio === "scegli" && (
        <ScegliCircuito circuiti={mieiCircuiti} onClose={() => setFoglio(null)}
          onScegli={c => { sbloccaAudio(); setTimerSession(sessioneTimer(c, { dkey: giorno(), prepSec: prep })); setFoglio(null); }} />
      )}
      {pk && (
        <PickerModal title={pk.title} options={pk.options} value={pk.value} colore={def.colore} custom={pk.custom}
          onPick={v => pk.set(v)} onClose={() => setPicker(null)} />
      )}

    </div>
  );
}
