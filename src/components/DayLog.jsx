// ─── DAYLOG ───────────────────────────────────────────────────────────
import { nomeEn, testoEn } from "../lib/nomiEsercizi.js";
import { createPortal } from "react-dom";
import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { isWeightedLift, zavorraSuggerita, zavorraFromTotal, latestBodyweight } from "../lib/weightedLifts.js";
import { useAppContext } from "../store/AppContext.jsx";
import { IconCopy, IconDots, IconPlus, IconMoon, IconChevron, IconSwap } from "../components/icons.jsx";
import { ui } from "../lib/tokens.js";
import { COND_WORKOUTS, COND_CATEGORIE, GRUPPO_PER_CATEGORIA, schemaDi } from "../data/conditioning.js";
import { AfterburnerCard } from "./Afterburner.jsx";
import { eAfterburner } from "../lib/afterburner.js";
import { CardioCircuito } from "./CardioCircuito.jsx";
import { siRegistraComeCardio, bozzaCardio } from "../lib/cardioCircuito.js";
import { getProtocollo } from "../data/protocols.js";
import { incrementoEvat, recuperoEvat } from "../lib/metodoEvat.js";
import { tabellaMetodo } from "../lib/tabelleMetodi.js";
import { getTimerSession, setTimerSession } from "../lib/timerStore.js";
import { timerDelCircuito, GIRI_CIRCUITO_MAX } from "../lib/fasiCatalogo.js";
import { etichettaTimer } from "../lib/timerDaCondizionamento.js";
import { risultatiDiCircuito, miglioreConfrontabile, confrontoUltimo, valoreRisultato } from "../lib/storicoCondizionamento.js";
import { RisultatoCircuito } from "../components/RisultatoCircuito.jsx";
import { confrontabile, stessaProva, testoValore } from "../lib/recordCardio.js";
import { statisticheGiri, fmtGiro } from "../lib/giri.js";
import { stima6RM } from "../lib/metodo605.js";
import { TabellaMetodo } from "./TabellaMetodo.jsx";
import { FinisherCard, StrisciaFinisher } from "./FinisherCard.jsx";
import { eFinisher, FINISHER_FONDO } from "../lib/finisher.js";
import { PannelloCarichi } from "./PannelloCarichi.jsx";
import { Riscaldamento } from "./Riscaldamento.jsx";
import { RigaRecupero } from "./Recupero.jsx";
import { conSerie } from "../lib/recupero.js";
import { recordDelGiorno } from "../lib/recordSerie.js";
import { sbloccaAudio } from "../lib/suonoTimer.js";
import { comeWorkout, condDelMio, sessioneTimer } from "../lib/mieiCircuiti.js";
import { riscaldamento } from "../lib/riscaldamento.js";

// ── Modal di sostituzione workout di condizionamento (per il singolo giorno) ──
function CondSwapModal({ currentId, onPick, onClose }) {
  const { mieiCircuiti } = useAppContext();
  const miei = mieiCircuiti.map(comeWorkout);
  const [q, setQ] = useState("");
  const ql = q.trim().toLowerCase();
  return createPortal(
    <div onClick={onClose}
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 1000 }}>
      <div onClick={e => e.stopPropagation()}
        style={{ background: "#141416", borderRadius: "16px 16px 0 0", padding: 18, width: "100%", maxWidth: 480, border: "1px solid #3A3A40", maxHeight: "85vh", display: "flex", flexDirection: "column", boxSizing: "border-box" }}>
        <div style={{ color: "#F2F3F5", fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Sostituisci workout — solo per questo giorno</div>
        <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Cerca un workout…"
          style={{ width: "100%", background: "#242428", border: "1px solid #3A3A40", borderRadius: 8, color: "#F2F3F5", fontSize: 15, padding: "10px 12px", fontFamily: "inherit", boxSizing: "border-box", marginBottom: 12 }} />
        <div style={{ overflowY: "auto", flex: 1 }}>
          {[["mio", { sigla: "Miei" }], ...Object.entries(COND_CATEGORIE)].map(([cat, meta]) => {
            const items = [...miei, ...COND_WORKOUTS].filter(w => w.categoria === cat && (!ql || w.nome.toLowerCase().includes(ql)));
            if (!items.length) return null;
            return (
              <div key={cat} style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 13, color: "#CFEF32", fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 4 }}>{meta.sigla}</div>
                {items.map(w => (
                  <div key={w.id} onClick={() => onPick(w)}
                    style={{ padding: "10px 8px", borderRadius: 8, cursor: "pointer", color: w.id === currentId ? "#CFEF32" : "#F2F3F5", fontWeight: w.id === currentId ? 700 : 400, fontSize: 13, borderBottom: "1px solid #1C1C1F" }}>
                    {w.nome}{w.id === currentId ? "  · attuale" : ""}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
        <button onClick={onClose}
          style={{ background: "#2A2A2E", color: "#A3A9B1", border: "none", borderRadius: 8, padding: "11px", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit", marginTop: 8 }}>Chiudi</button>
      </div>
    </div>,
    document.body
  );
}


// Suggerimento swipe: lo scorrimento orizzontale tra i giorni non si scopre da solo,
// quindi lo mostriamo sotto lo stato vuoto solo per le prime aperture dell'app.
// Le altre sezioni dell'app, raggiungibili dal diario invece che da un menu:
// il diario è la schermata da cui si parte, e da lì si arriva ovunque. Compare
// sia nei giorni con allenamento sia nei giorni di riposo.
// Niente cornici: icona sopra, etichetta sotto, dopo una riga di stacco. Così
// smettono di competere con le azioni del giorno (Esercizi, Timer…), che sono i
// comandi che si usano mentre ci si allena. Questo è un piede di pagina, non una
// tastiera. WOD/Benchmark non è qui: vive dentro Condizionamento, perché risponde
// alla stessa domanda ("che lavoro metabolico faccio oggi?").

// Le volte precedenti che questo stesso circuito è stato fatto. Compare solo
// quando c'è davvero uno storico: al primo tentativo non c'è niente da
// confrontare, e dirlo comunque sarebbe rumore.
function GiriCircuito({ giri, onCambia }) {
  const tasto = (segno, n, nome) => {
    const spento = n < 1 || n > GIRI_CIRCUITO_MAX;
    return (
      <button onClick={() => onCambia(n)} disabled={spento} aria-label={nome}
        style={{ width: 44, height: 44, borderRadius: 10, border: "none", background: "#24262B", color: spento ? "#6B7178" : "#F2F3F5", fontSize: 20, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>{segno}</button>
    );
  };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 10 }}>
      <span style={{ flex: 1, fontSize: 13, color: "#A3A9B1" }}>Giri sul cronometro</span>
      {tasto("−", giri - 1, "Un giro in meno")}
      <span style={{ minWidth: 34, textAlign: "center", fontSize: 17, fontWeight: 700, color: "#F2F3F5", fontVariantNumeric: "tabular-nums" }}>{giri}</span>
      {tasto("+", giri + 1, "Un giro in più")}
    </div>
  );
}

function StoricoCircuito({ condId, dkey }) {
  const { timerWodLog, removeTimerWod } = useAppContext();
  const tutti = useMemo(() => risultatiDiCircuito(timerWodLog, condId).filter(r => r.data <= dkey), [timerWodLog, condId, dkey]);
  const record = useMemo(() => recordCircuiti(timerWodLog, dkey), [timerWodLog, dkey]);
  if (!tutti.length) return null;

  // Quelli del giorno si possono togliere da qui. I risultati a mano e il cardio a
  // fasi si vedono già sopra, nella stessa scheda.
  const delGiorno = tutti.filter(r => r.data === dkey && !r.aMano && r.mode !== "fasi");
  const prima = tutti.filter(r => r.data < dkey);
  const migliore = miglioreConfrontabile(tutti);
  // Meglio o peggio solo rispetto alla stessa prova
  const confronto = confrontabile(tutti[0]) ? confrontoUltimo(tutti.filter(r => stessaProva(r, tutti[0]))) : null;
  const etichetta = (r) => {
    const v = valoreRisultato(r);
    if (!v) return r.mode === "fasi" ? r.risultato : "fatto"; // EMOM e Tabata: finiti, senza un numero
    const giri = r.mode === "fortime" ? (r.giri || []).filter(g => g.completo).length : 0;
    return `${testoValore(v)}${giri ? ` · ${giri} ${giri === 1 ? "giro" : "giri"}` : ""}`;
  };
  const dataBreve = (d) => { const [, m, g] = d.split("-"); return `${Number(g)}/${Number(m)}`; };
  const titolo = { fontSize: 13, fontWeight: 700, color: "#8B9199", textTransform: "uppercase", letterSpacing: 0.6, whiteSpace: "nowrap" };
  const riga = (r, i, oggi) => {
    const eIlMigliore = migliore && r.ts === migliore.ts && r.data === migliore.data;
    const giri = r.giri?.filter(g => g.completo).length || 0;
    return (
      <div key={r.id || i} style={{ display: "flex", alignItems: "center", gap: 8, padding: oggi ? 0 : "3px 0" }}>
        {!oggi && <span style={{ fontSize: 13, color: "#8B9199", width: 40, flexShrink: 0 }}>{dataBreve(r.data)}</span>}
        <span style={{ fontSize: oggi ? 17 : 13, color: oggi ? "#3FB950" : eIlMigliore ? "#CFEF32" : "#F2F3F5", fontWeight: oggi || eIlMigliore ? 700 : 400, fontVariantNumeric: "tabular-nums" }}>
          {oggi ? "✓ " : eIlMigliore ? "★ " : ""}{etichetta(r)}
          {oggi && <RigaRecord testo={record[r.id]} />}
        </span>
        {giri > 1 && (
          <span style={{ fontSize: 13, color: "#8B9199", marginLeft: "auto", textAlign: "right" }}>
            giro medio {fmtGiro(statisticheGiri(r.giri).media)}
          </span>
        )}
        {oggi && (
          <button onClick={() => removeTimerWod(dkey, r.id)} aria-label="Rimuovi il risultato"
            style={{ width: 44, height: 44, flexShrink: 0, marginLeft: giri > 1 ? 0 : "auto", marginRight: -12, padding: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "transparent", border: "none", color: "#8B9199", cursor: "pointer" }}><IconTrash size={17} /></button>
        )}
      </div>
    );
  };

  return (
    <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid rgba(255,255,255,0.06)" }}>
      {(delGiorno.length > 0 || confronto?.migliorato != null) && (
        <div style={{ display: "flex", alignItems: "baseline", flexWrap: "wrap", justifyContent: "space-between", columnGap: 10 }}>
          <span style={titolo}>{delGiorno.length ? (dkey === oggiChiave() ? "Oggi" : dataBreve(dkey)) : ""}</span>
          {confronto?.migliorato != null && (
            <span style={{ fontSize: 13, whiteSpace: "nowrap", color: confronto.migliorato ? "#3FB950" : "#F0883E" }}>
              {confronto.migliorato ? "meglio" : "sotto"} della volta scorsa · {confronto.giorniDaAllora} giorni fa
            </span>
          )}
        </div>
      )}
      {delGiorno.map((r, i) => riga(r, i, true))}
      {prima.length > 0 && <div style={{ ...titolo, margin: `${delGiorno.length ? 8 : 0}px 0 6px` }}>Le volte precedenti</div>}
      {prima.slice(0, 4).map((r, i) => riga(r, i, false))}
    </div>
  );
}

function SwipeHint() {
  const [visible] = useState(() => {
    try {
      const n = Number(localStorage.getItem("pb_swipe_hint") || 0);
      if (n >= 5) return false;
      localStorage.setItem("pb_swipe_hint", String(n + 1));
      return true;
    } catch { return true; }
  });
  if (!visible) return null;
  return (
    <div style={{ textAlign: "center", fontSize: 13, color: "#8B9199", marginTop: 10 }}>
      ← scorri per cambiare giorno →
    </div>
  );
}
import { InlineSetCard } from "../components/InlineSetCard.jsx";
import { CardioList } from "../components/CardioList.jsx";
import { RigaRecord } from "../components/RigaRecord.jsx";
import { IconTrash } from "../components/icons.jsx";
import { recordCircuiti } from "../lib/recordCardio.js";
import { TimerWodList } from "../components/TimerWodList.jsx";
import { GROUP_COLORS, isTimedExercise, groupLabel } from "../data/exercises.jsx";
import { epley, recalcSession, totaliSeduta, lastTimeForExercise, calcolaCaricoKg, calcolaAutoregolazione } from "../lib/calc.js";
import { serieDaMostrareFatta, carichiRiferimento, riferimentiTutti, indiceEsercizi, pannelloCarichi } from "../lib/carichiRiferimento.js";
import { oggiChiave } from "../lib/dateKeys.js";
import { ricorda } from "../lib/memoria.js";

const rifDi = ricorda((sessions, profile, bwLog) => carichiRiferimento(sessions, profile, { dettaglio: true, bwLog }));
const rmsDi = ricorda((sessions, profile, bwLog) => riferimentiTutti(sessions, profile, { bwLog }));
const indiceDi = ricorda((sessions, profile, bwLog) => indiceEsercizi(sessions, { profile, bwLog }));
const recordDi = ricorda((sessions, dkey, profile, bwLog) => recordDelGiorno(sessions, dkey, { profile, bwLog }), 4);

  export function DayLog({ dkey }) {
  const {
    addSetToEx,
    cardioLog,
    exMenu,
    profile,
    bwLog,
    sessions,
    setCopyFrom,
    setExMenu,
    setExNote,
    setExPicker,
    setLastTimeView,
    toggleSuperset,
    removeDayExercise,
    reorderDayExercises,
    protocolState,
    setSixRM,
    setView,
    setTimerDkey,
    timerWodLog,
    setSessions,
  } = useAppContext();


  // Timer già impostato sul formato del circuito: AMRAP, EMOM, Tabata, death by
  // o cronometro vengono dedotti dal testo del lavoro, così partire è un tocco
  // invece di riconfigurare la modalità a mano ogni volta.
  const timerDi = (ex) => timerDelCircuito(ex, ex.condData?.categoria === "cai" ? bozzaCardio(ex, sessions).tipo : undefined);
  const apriTimerCond = (ex) => {
    const conf = timerDi(ex);
    // Identità e SCHEDA del circuito. L'identità serve allo storico ('GC#22
    // oggi contro GC#22 fra un anno'); lo schema serve mentre ci si allena, ed
    // è il motivo per cui viaggia anche quando il parser non ha capito il
    // formato: meglio un cronometro semplice con la scheda sotto gli occhi che
    // un cronometro perfetto e nessuna idea di cosa fare.
    const cond = ex.condData?.mio ? condDelMio({ id: ex.condData.condId, nome: ex.nome, mio: ex.condData.mio }) : {
      id: ex.condData?.condId || null,
      nome: ex.nome,
      categoria: ex.condData?.categoria || null,
      schema: schemaDi(ex.condData),
      versione: ex.condData?.versioneLabel || null,
      testo: ex.condData?.versioneTesto || null,
    };
    setTimerDkey(dkey);
    if (conf?.mode === "fasi") {
      // Se è già in corso si torna lì, invece di ripartire da capo
      const s = getTimerSession();
      if (!(s?.mode === "tappe" && s.cond?.id === cond.id && s.dkey === dkey && !s.esito)) {
        const sessione = sessioneTimer({ id: cond.id, nome: ex.nome, cardio: ex.condData.mio?.cardio, ...conf }, { dkey });
        setTimerSession(ex.condData.mio ? sessione : { ...sessione, cond: { ...cond, timer: { cfg: conf.cfg } } });
      }
      sbloccaAudio();
      setView("timer");
      return;
    }
    if (!conf) {
      // Formato non riconosciuto: cronometro libero, ma con la scheda.
      setTimerSession({
        mode: "fortime", cfg: { prepSec: 10, capMin: 0 }, esercizi: null, cond, dkey,
        startTs: null, pausedAt: null, marks: [], fermato: null,
      });
      setView("timer");
      return;
    }
    setTimerSession({
      mode: conf.mode,
      cfg: { prepSec: 10, ...conf.cfg },
      ...(conf.durate ? { durate: conf.durate } : {}),
      esercizi: conf.esercizi.length ? conf.esercizi : null,
      cond,
      dkey,
      startTs: null, pausedAt: null, marks: [], fermato: null,
    });
    setView("timer");
  };

  // ── Sostituzione del workout di condizionamento per il singolo giorno ────
  const [swapCond, setSwapCond] = useState(null); // indice esercizio | null
  const sostituisciCond = (ei, w) => {
    setSessions(prev => {
      const sess = prev[dkey];
      if (!sess?.sessione?.[ei]) return prev;
      const old = sess.sessione[ei];
      const nuovo = {
        ...old, nome: w.nome, commento: "", aft: undefined, giriCircuito: undefined, fatto: undefined,
        gruppo: GRUPPO_PER_CATEGORIA[w.categoria] || null,
        // I giri segnati erano del vecchio circuito
        finisher: w.categoria === "finisher" ? { fatti: 0 } : undefined,
        condData: {
          condId: w.id, categoria: w.categoria, schema: w.schema || [],
          versione: "classica", versioneLabel: "Classica",
          versioneTesto: (w.corpo || []).join(" "),
          ...(w.mio ? { mio: w.mio, versioneLabel: null } : {}),
        },
      };
      // Se il titolo della sessione cita il vecchio workout, aggiornalo
      const titolo = sess.titolo && old.nome && sess.titolo.includes(old.nome)
        ? sess.titolo.replace(old.nome, w.nome)
        : sess.titolo;
      return { ...prev, [dkey]: { ...sess, titolo, sessione: sess.sessione.map((e, i) => (i === ei ? nuovo : e)) } };
    });
    setSwapCond(null);
  };

  // Quanti giri farà il cronometro a fasi di un circuito del catalogo
  const cambiaGiri = (ei, n) => setSessions(prev => {
    const sess = prev[dkey];
    if (!sess?.sessione?.[ei]) return prev;
    return { ...prev, [dkey]: { ...sess, sessione: sess.sessione.map((e, i) => (i === ei ? { ...e, giriCircuito: n } : e)) } };
  });

  // Giri e correzioni di un finisher: recalcSession aggiorna i totali del giorno
  const salvaFinisher = (ei, finisher) => {
    setSessions(prev => {
      const sess = prev[dkey];
      if (!sess?.sessione?.[ei]) return prev;
      const dato = { ...finisher, ts: Date.now() };
      return { ...prev, [dkey]: recalcSession({ ...sess, sessione: sess.sessione.map((e, i) => (i === ei ? { ...e, finisher: dato } : e)) }) };
    });
  };

  // ── Carichi di riferimento ───────────────────────────────────────────────
  // Un solo numero per alzata, usato ovunque: nel pannello 100–65%, nelle tabelle
  // dei metodi e nei banner dei protocolli. Viene dagli ultimi 30 giorni di
  // allenamento, col massimale del profilo come riserva (vedi carichiRiferimento).
  // `dettaglio` porta anche la fonte, così la UI può dirlo invece di lasciar
  // credere che sia sempre il valore inserito a mano.
  const riferimenti = useMemo(
    () => rifDi(sessions, profile, bwLog),
    [sessions, profile, bwLog]
  );
  // La stessa cosa in forma piatta, per i metodi che vogliono { squat: 140, … }.
  const rmsRiferimento = useMemo(() => rmsDi(sessions, profile, bwLog), [sessions, profile, bwLog]);

  // Per tutti gli altri esercizi: una passata sola sul diario, solo per il pannello.
  const indiceCarichi = useMemo(
    () => indiceDi(sessions, profile, bwLog),
    [sessions, profile, bwLog]
  );

  const recordOggi = useMemo(() => recordDi(sessions, dkey, profile, bwLog), [sessions, dkey, profile, bwLog]);

  const [rmOpenMap, setRmOpenMap] = useState({});
  const [riscOpenMap, setRiscOpenMap] = useState({});
  const [tabOpenMap, setTabOpenMap] = useState({});
  // Esecuzione della sessione: aperta la 1ª settimana (la leggi), poi collassata di default
  const [esecOpen, setEsecOpen] = useState(null); // null = usa il default per settimana

  // ── Drag-to-reorder ──────────────────────────────────────────────────────
  const [drag, setDrag] = useState(null);
  // drag = { activeIdx, targetIdx, startY, currentY, cardHeight } | null
  const cardRefs = useRef({});
  const longPressTimer = useRef(null);
  const pointerStart = useRef(null); // { ei, startX, startY }
  const dragRef = useRef(null);      // mirror of drag state for window listeners
  const reorderRef = useRef(reorderDayExercises);
  const dkeyRef = useRef(dkey);
  const cleanupDragListeners = useRef(null);
  const LONG_PRESS_MS = 450;
  const CANCEL_PX = 10;

  useEffect(() => { reorderRef.current = reorderDayExercises; }, [reorderDayExercises]);
  useEffect(() => { dkeyRef.current = dkey; }, [dkey]);

  const setDragSync = useCallback((val) => {
    const next = typeof val === "function" ? val(dragRef.current) : val;
    dragRef.current = next;
    setDrag(next);
  }, []);

  const onCardDown = useCallback((ei, e) => {
    if (e.button != null && e.button !== 0) return;
    pointerStart.current = { ei, startX: e.clientX, startY: e.clientY };

    longPressTimer.current = setTimeout(() => {
      const ref = pointerStart.current;
      if (!ref) return;
      pointerStart.current = null;

      const cardEl = cardRefs.current[ref.ei];
      const cardHeight = cardEl ? (cardEl.getBoundingClientRect().height + 13) : 90;
      setDragSync({ activeIdx: ref.ei, targetIdx: ref.ei, startY: ref.startY, currentY: ref.startY, cardHeight });

      // Non-passive touchmove so preventDefault() actually stops scroll on mobile
      const handleMove = (ev) => {
        ev.preventDefault();
        const clientY = ev.touches ? ev.touches[0]?.clientY : ev.clientY;
        if (clientY == null) return;
        const d = dragRef.current;
        if (!d) return;
        const n = Object.keys(cardRefs.current).length;
        const dy = clientY - d.startY;
        const newTarget = Math.max(0, Math.min(n - 1, Math.round(d.activeIdx + dy / d.cardHeight)));
        setDragSync(prev => prev ? { ...prev, currentY: clientY, targetIdx: newTarget } : null);
      };

      const handleEnd = () => {
        const d = dragRef.current;
        if (d && d.activeIdx !== d.targetIdx) {
          reorderRef.current(dkeyRef.current, d.activeIdx, d.targetIdx);
        }
        setDragSync(null);
        if (cleanupDragListeners.current) { cleanupDragListeners.current(); cleanupDragListeners.current = null; }
      };

      window.addEventListener('touchmove', handleMove, { passive: false });
      window.addEventListener('touchend', handleEnd);
      window.addEventListener('touchcancel', handleEnd);
      window.addEventListener('mousemove', handleMove);
      window.addEventListener('mouseup', handleEnd);

      cleanupDragListeners.current = () => {
        window.removeEventListener('touchmove', handleMove);
        window.removeEventListener('touchend', handleEnd);
        window.removeEventListener('touchcancel', handleEnd);
        window.removeEventListener('mousemove', handleMove);
        window.removeEventListener('mouseup', handleEnd);
      };
    }, LONG_PRESS_MS);
  }, [setDragSync]);

  // Pre-drag only: cancel long press if finger moved too much
  const onCardMove = useCallback((ei, e) => {
    if (!pointerStart.current || pointerStart.current.ei !== ei) return;
    const dx = Math.abs(e.clientX - pointerStart.current.startX);
    const dy = Math.abs(e.clientY - pointerStart.current.startY);
    if (dx > CANCEL_PX || dy > CANCEL_PX) {
      clearTimeout(longPressTimer.current);
      pointerStart.current = null;
    }
  }, []);

  const onCardUp = useCallback(() => {
    clearTimeout(longPressTimer.current);
    pointerStart.current = null;
  }, []);

  const onCardCancel = useCallback(() => {
    clearTimeout(longPressTimer.current);
    pointerStart.current = null;
    if (dragRef.current) {
      setDragSync(null);
      if (cleanupDragListeners.current) { cleanupDragListeners.current(); cleanupDragListeners.current = null; }
    }
  }, [setDragSync]);

 const sess = sessions[dkey];

 if (!sess || !sess.sessione || sess.sessione.length === 0) {
   const dayCardio = cardioLog[dkey] || [];
   const dayTimerWods = timerWodLog?.[dkey] || [];
   const hasExtra = dayCardio.length > 0 || dayTimerWods.length > 0;
   return (
     <div>
       {dayTimerWods.length > 0 && <TimerWodList dkey={dkey} />}
       {dayCardio.length > 0 && <CardioList dkey={dkey} />}
       <div style={{ background: "#141416", borderRadius: 12, padding: "20px 14px", border: `1px ${hasExtra ? "solid #2A2A2E" : "dashed #2A2A2E"}`, textAlign: "center" }}>
         {hasExtra ? (
           <div style={{ color: "#A3A9B1", fontSize: 13, marginBottom: 14 }}>Aggiungi altro a questa giornata</div>
         ) : (
           <div style={{ marginBottom: 14 }}>
             <div style={{ display: "flex", justifyContent: "center", marginBottom: 6 }}><IconMoon size={22} color="#3A3A40" /></div>
             <div style={{ fontSize: 13, color: "#A3A9B1", fontWeight: 600 }}>Giorno di riposo</div>
             <div style={{ fontSize: 13, color: "#8B9199", marginTop: 2 }}>Nessun allenamento in programma</div>
           </div>
         )}
         <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
           <button onClick={() => setExPicker({ mode: "add", dkey })}
             style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", minHeight: 48, gap: 6, background: "#CFEF32", color: "#1A1A1E", border: "none", borderRadius: 10, padding: "0 16px", fontWeight: 700, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>
             <IconPlus size={14} /> Aggiungi
           </button>
         </div>
         <button className="tocco" onClick={() => setCopyFrom({ toKey: dkey })}
           style={{ display: "inline-flex", alignItems: "center", gap: 5, margin: "12px auto 0", background: "transparent", color: "#A3A9B1", border: "none", padding: "4px 8px", fontWeight: 500, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
           <IconCopy size={14} /> Copia da un altro giorno
         </button>
       </div>
       <SwipeHint />
     </div>
   );
 }

 return (
   <div>
     {/* La barra azioni (calendario/Oggi/Sposta/cestino) è renderizzata in modo
         fisso in CalendarView, fuori dal track traslabile, così resta ancorata
         in alto anche col calendario aperto. Qui non va più duplicata. */}

     {/* Modal sostituzione condizionamento (solo questo giorno) */}
     {swapCond != null && (
       <CondSwapModal
         currentId={sess?.sessione?.[swapCond]?.condData?.condId}
         onPick={w => sostituisciCond(swapCond, w)}
         onClose={() => setSwapCond(null)}
       />
     )}

     {/* Banner sessione schema (Titano 2 / varianti) */}
     {sess.titolo && sess.fromHybrid && (() => {
       // Default: aperta la settimana 1, collassata dopo (l'esecuzione la conosci già)
       const aperta = esecOpen != null ? esecOpen : (sess.settimana ? sess.settimana <= 1 : true);
       return (
       <div style={{ background: sess.isCircuito ? "rgba(207,240,50,0.08)" : "rgba(255,255,255,0.05)", border: `1px solid ${sess.isCircuito ? "rgba(207,240,50,0.3)" : "rgba(255,255,255,0.14)"}`, borderRadius: 10, padding: "10px 14px", marginBottom: 10 }}>
         <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
           <div style={{ flex: 1, fontSize: 13, fontWeight: 700, color: sess.isCircuito ? "#CFEF32" : "#F2F3F5", letterSpacing: 0.3 }}>
             {sess.titolo}
           </div>
           {sess.esecuzione && (
             <button onClick={() => setEsecOpen(!aperta)} aria-label={aperta ? "Nascondi esecuzione" : "Mostra esecuzione"}
               style={{ flexShrink: 0, background: "transparent", border: "none", color: "#8B9199", fontSize: 13, cursor: "pointer", padding: 0, fontFamily: "inherit", display: "flex", alignItems: "center", gap: 3 }}>
               {aperta ? "meno" : "come si esegue"}
               <span style={{ display: "inline-flex", transform: aperta ? "rotate(180deg)" : "none", transition: "transform 0.15s" }}><IconChevron size={14} /></span>
             </button>
           )}
         </div>
         {sess.esecuzione && aperta && (
           <div style={{ fontSize: 13, color: "#A3A9B1", marginTop: 6, lineHeight: 1.5 }}>{sess.esecuzione}</div>
         )}
       </div>
       );
     })()}

     {/* Statistiche di riepilogo: secondarie, da rivedere a fine sessione (non il focus durante l'allenamento) */}
     <div style={{ display: "flex", gap: 7, color: "#8B9199", fontSize: 13, fontWeight: 600, flexWrap: "wrap", marginBottom: 10, padding: "0 4px", justifyContent: "center" }}>
       {(t => <><span>{t.exs} {t.exs === 1 ? "esercizio" : "esercizi"}</span><span>·</span><span>{t.sets} serie</span><span>·</span><span>{t.kg.toLocaleString("it-IT")} kg</span></>)(totaliSeduta(sess, dkey > oggiChiave()))}
      </div>
     <div style={{ display: "flex", justifyContent: "center", gap: 14, marginBottom: 14 }}>
       {(sess.groups || []).map(g => <span key={g} style={{ fontSize: 13, fontWeight: 700, color: GROUP_COLORS[g] || "#A3A9B1" }}>{groupLabel(g)}</span>)}
     </div>

     {/* Esercizi con serie e pallini di sforzo */}
     {(sess.sessione || []).map((ex, ei) => {
       const linkedNext = !!ex.superset && ei < sess.sessione.length - 1;
       const linkedPrev = ei > 0 && !!sess.sessione[ei - 1].superset;
       const inSS = linkedNext || linkedPrev;

       const isDragging = drag?.activeIdx === ei;
       const dragDy = isDragging ? (drag.currentY - drag.startY) : 0;
       let displaceDy = 0;
       if (drag && !isDragging) {
         const { activeIdx, targetIdx, cardHeight } = drag;
         if (targetIdx > activeIdx && ei > activeIdx && ei <= targetIdx) displaceDy = -cardHeight;
         if (targetIdx < activeIdx && ei >= targetIdx && ei < activeIdx) displaceDy = cardHeight;
       }

       return (
       <div key={ei}
         ref={el => { if (el) cardRefs.current[ei] = el; else delete cardRefs.current[ei]; }}
         onPointerDown={e => onCardDown(ei, e)}
         onPointerMove={e => onCardMove(ei, e)}
         onPointerUp={onCardUp}
         onPointerCancel={onCardCancel}
         onContextMenu={e => { if (dragRef.current) e.preventDefault(); }}
         style={{
           background: eFinisher(ex) ? FINISHER_FONDO : "#141416", borderRadius: 12, marginBottom: linkedNext ? 3 : 10,
           border: isDragging ? "1px solid #CFEF32" : (inSS ? "3px solid #4A5A2E" : "1px solid #2A2A2E"),
           borderLeft: !isDragging && inSS ? "3px solid #4A5A2E" : undefined,
           opacity: isDragging ? 0.88 : 1,
           transform: isDragging
             ? `translateY(${dragDy}px) scale(1.02)`
             : displaceDy ? `translateY(${displaceDy}px)` : undefined,
           boxShadow: isDragging ? '0 12px 40px rgba(0,0,0,0.75), 0 0 0 1px rgba(207,239,50,0.3)' : undefined,
           transition: isDragging ? 'opacity 150ms, box-shadow 150ms' : 'transform 200ms ease, opacity 150ms',
           position: 'relative',
           zIndex: isDragging ? 20 : 'auto',
           willChange: isDragging ? 'transform' : undefined,
           touchAction: 'auto',
         }}>
         {eFinisher(ex) && <StrisciaFinisher />}
         <div style={{ padding: "12px 16px 8px" }}>
           {inSS && <div style={{ fontSize: 13, fontWeight: 700, color: "#A3A9B1", letterSpacing: 1, textTransform: "uppercase", marginBottom: 4 }}>Superset</div>}
           <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
             {eAfterburner(ex) && ex.runData?.sec > 0 && (
               <svg width="24" height="24" viewBox="0 0 22 22" role="img" aria-label="Fatto" style={{ flexShrink: 0, marginRight: 10 }}><circle cx="11" cy="11" r="10" fill="#3FB950" /><path d="M6.8 11.4l2.9 2.9 5.6-6.2" fill="none" stroke="#08200E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
             )}
             <span style={{ flex: 1, color: "#F2F3F5", fontSize: 20, fontWeight: 700, letterSpacing: -0.3, lineHeight: 1.15 }}>{eAfterburner(ex) ? "Afterburner" : ex.condData ? testoEn(eFinisher(ex) ? ex.nome.replace(/^Finisher — /, "") : ex.nome) : nomeEn(ex.nome)}</span>
             <div style={{ display: "flex", alignItems: "center", gap: 2, position: "relative" }}>
               {!eFinisher(ex) && !eAfterburner(ex) && <button onClick={() => addSetToEx(dkey, ei)} aria-label="Aggiungi serie"
                 style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 38, height: 38, background: "transparent", border: "none", color: "#CFEF32", cursor: "pointer", borderRadius: 9 }}>
                 <IconPlus size={20} />
               </button>}
               <button onClick={(e) => {
                 if (exMenu && exMenu.dkey === dkey && exMenu.ei === ei) { setExMenu(null); return; }
                 const r = e.currentTarget.getBoundingClientRect();
                 setExMenu({ dkey, ei, top: r.bottom + 4, right: Math.max(8, window.innerWidth - r.right) });
               }} aria-label="Opzioni esercizio"
                 style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 38, height: 38, background: "transparent", border: "none", color: "#A3A9B1", cursor: "pointer", borderRadius: 9 }}>
                 <IconDots size={18} />
               </button>
               {exMenu && exMenu.dkey === dkey && exMenu.ei === ei && createPortal(
                 <>
                   {/* Overlay intero (backdrop + pannello) in portal su body: dentro il track
                       trasformato, position:fixed avrebbe come containing block il track e lo
                       stacking context del transform terrebbe il pannello SOTTO il backdrop
                       (i tap colpivano il backdrop → il menu si chiudeva senza agire). */}
                   <div onClick={() => setExMenu(null)} style={{ position: "fixed", inset: 0, zIndex: 350 }} />
                   <div style={{ position: "fixed", top: exMenu.top, right: exMenu.right, background: ui.card2, border: "none", borderRadius: 18, padding: 7, zIndex: 351, minWidth: 210, boxShadow: "0 16px 44px rgba(0,0,0,0.6)" }}>
                     {[
                       ...(eAfterburner(ex) ? [] : [{ lbl: "Ultima volta", fn: () => { setLastTimeView({ name: ex.nome, beforeKey: dkey }); setExMenu(null); } }]),
                       { lbl: "Commento", fn: () => { setExNote({ dkey, ei, text: ex.commento || "" }); setExMenu(null); } },
                       ...(ei < sess.sessione.length - 1 ? [{ lbl: ex.superset ? "Togli superset" : "Superset col successivo", fn: () => { toggleSuperset(dkey, ei); setExMenu(null); } }] : []),
                       { lbl: "Sostituisci", fn: () => { eAfterburner(ex) ? setSwapCond(ei) : setExPicker({ mode: "replace", dkey, ei }); setExMenu(null); } },
                       { lbl: "Rimuovi", danger: true, fn: () => { removeDayExercise(dkey, ei); setExMenu(null); } },
                     ].map(it => (
                       <div key={it.lbl} onClick={it.fn}
                         style={{ padding: "12px 13px", borderRadius: 12, cursor: "pointer", color: it.danger ? ui.red : ui.t1, fontSize: 15, fontWeight: 550, letterSpacing: "-0.01em" }}>
                         {it.lbl}
                       </div>
                     ))}
                   </div>
                 </>,
                 document.body
               )}
             </div>
           </div>
           {(() => {
             // Se c'è un commento generato (schemi Titano), serie/reps/recupero sono già lì:
             // la riga info mostra solo il carico (kg · %) per non ripetere le stesse cose due volte.
             const hasCommento = !!ex.commento && ex.fromHybrid;
             const hasRec = !hasCommento && ex.rec != null && ex.rec !== "";
             const hasRir = ex.rir != null && ex.rir !== "";
             const serieNote = ex.serie?.[0]?.note || "";
             const hasNote = serieNote && ex.fromHybrid;
             const parts = [];
             if (ex.serieRange && !hasCommento) parts.push(`${ex.serieRange}×${ex.serie?.[0]?.reps || "?"}`);
             if (hasNote) parts.push(serieNote);
             if (hasRec) parts.push(`rec ${ex.rec}`);
             if (hasRir) parts.push("RIR " + ex.rir);
             if (ex.isComplementare && !hasCommento) parts.push("complementare");
             if (!parts.length) return null;
             return <div style={{ color: "#A3A9B1", fontSize: 13, marginTop: 3, letterSpacing: 0.1 }}>{parts.join(" · ")}</div>;
           })()}
           {(() => {
             if (!ex.commento) return null;
             // Per l'EMOM il banner dice già tutto: il commento sarebbe un doppione.
             if (ex.serie?.some(s => s.tipo === "emom")) return null;
             // Per il 605 i carichi si ricalcolano dal 6RM corrente: le righe salvate
             // alla generazione possono essere vecchie, e banner e tabella le
             // sostituiscono con i valori aggiornati.
             const testo = ex.tipo === "605"
               ? ex.commento.split("\n").filter(r => !/^(Allenamento \d+:|6RM (di partenza|stimato):|Recupero:|−?\d)/.test(r.trim())).join("\n")
               : ex.commento;
             if (!testo.trim()) return null;
             return <div style={{ color: "#9aa", fontSize: 13, marginTop: 3, fontStyle: "italic", whiteSpace: "pre-line" }}>{testo}</div>;
           })()}
         </div>
         {/* ── Carichi di riferimento: 100–65% per ogni esercizio con un carico ── */}
         <PannelloCarichi
           dati={pannelloCarichi(ex, { riferimenti, indice: indiceCarichi, pesoCorporeo: latestBodyweight(bwLog, profile) })}
           pesoCorporeo={latestBodyweight(bwLog, profile)}
           aperto={!!rmOpenMap[ei]}
           onToggle={() => setRmOpenMap(m => ({ ...m, [ei]: !m[ei] }))}
         />
         {/* ── Come arrivare al carico: solo se è ancora da fare ── */}
         {dkey >= oggiChiave() && (
           <Riscaldamento dati={riscaldamento(ex, sess)} aperto={!!riscOpenMap[ei]}
             onToggle={() => setRiscOpenMap(m => ({ ...m, [ei]: !m[ei] }))} />
         )}
         {dkey >= oggiChiave() && conSerie(ex) && <RigaRecupero sess={sess} ei={ei} />}
         {/* ── Tabella del metodo: progressione completa, riga corrente evidenziata ── */}
         {(() => {
           const dati = tabellaMetodo({
             ex,
             rms: rmsRiferimento,
             profile,
             settimanaIdx: ex.ciclo ? (Number(sess?.settimana) || 0) % ex.ciclo : Number(sess?.settimana) || 0,
             protocolState,
           });
           if (!dati) return null;
           return <TabellaMetodo dati={dati} aperta={!!tabOpenMap[ei]} onToggle={() => setTabOpenMap(m => ({ ...m, [ei]: !m[ei] }))} />;
         })()}
         {ex.hicData ? (
           <div style={{ padding: "0 16px 14px" }}>
             <div style={{ background: "#12140C", border: "1px solid rgba(240,136,62,0.25)", borderRadius: 8, padding: 12 }}>
               <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                 <div style={{ color: "#F0883E", fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.6 }}>
                   HIC #{ex.hicData.hicId}
                 </div>
                 {ex.hicData.versione && ex.hicData.versione !== "classica" && (
                   <div style={{ fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, padding: "2px 6px", borderRadius: 4,
                     background: "rgba(255,255,255,0.07)",
                     color: "#A3A9B1",
                     border: `1px solid transparent`,
                   }}>
                     {ex.hicData.versioneLabel || ex.hicData.versione}
                   </div>
                 )}
               </div>
               {(ex.hicData.schema || []).map((r, ri) => (
                 <div key={ri} style={{ fontSize: 13, color: ri === 0 ? "#F2F3F5" : "#A3A9B1", fontWeight: ri === 0 ? 700 : 400, lineHeight: 1.7 }}>{testoEn(r)}</div>
               ))}
               {ex.hicData.versioneTesto && (
                 <div style={{ fontSize: 13, color: "#A3A9B1", lineHeight: 1.5, marginTop: 8, paddingTop: 8, borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                   {testoEn(ex.hicData.versioneTesto)}
                 </div>
               )}
               {ex.commento ? (
                 <div style={{ color: "#CFEF32", fontSize: 13, fontWeight: 700, marginTop: 8 }}>✓ {ex.commento}</div>
               ) : (
                 <div style={{ color: "#8B9199", fontSize: 13, marginTop: 8 }}>Premi ⋮ per aggiungere un risultato o note.</div>
               )}
             </div>
           </div>
         ) : eFinisher(ex) ? (
           <FinisherCard ex={ex} onSalva={fin => salvaFinisher(ei, fin)} onTimer={() => apriTimerCond(ex)} onSostituisci={() => setSwapCond(ei)}>
             <StoricoCircuito condId={ex.condData.condId} dkey={dkey} />
           </FinisherCard>
         ) : eAfterburner(ex) ? (
           <AfterburnerCard ex={ex} dkey={dkey} ei={ei} />
         ) : ex.condData ? (
           <div style={{ padding: "0 16px 14px" }}>
             <div style={{ background: "#12140C", border: "1px solid rgba(207,239,50,0.25)", borderRadius: 8, padding: 12 }}>
               <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                 <div style={{ color: "#CFEF32", fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.6 }}>
                   {ex.condData.mio ? ex.condData.mio.timer.cfg.tipo || "Mio" : COND_CATEGORIE[ex.condData.categoria]?.sigla || "Work Capacity"}
                 </div>
                 <div style={{ display: "flex", gap: 6 }}>
                   {(() => {
                     const conf = timerDi(ex);
                     return (
                       <button className="tocco" onClick={() => apriTimerCond(ex)}
                         style={{ background: "rgba(207,239,50,0.14)", border: "1px solid rgba(207,239,50,0.5)", borderRadius: 6, color: "#CFEF32", fontSize: 13, fontWeight: 700, padding: "3px 8px", cursor: "pointer", fontFamily: "inherit", display: "inline-flex", alignItems: "center", gap: 4 }}>
                         ▶ {etichettaTimer(conf)}
                       </button>
                     );
                   })()}
                   <button className="tocco" onClick={() => setSwapCond(ei)}
                     style={{ background: "transparent", border: "1px solid rgba(207,239,50,0.4)", borderRadius: 6, color: "#CFEF32", fontSize: 13, fontWeight: 700, padding: "3px 8px", cursor: "pointer", fontFamily: "inherit", display: "inline-flex", alignItems: "center", gap: 4 }}>
                     <IconSwap size={13} /> Sostituisci
                   </button>
                 </div>
               </div>
               {schemaDi(ex.condData).map((r, ri) => (
                 <div key={ri} style={{ fontSize: 13, color: ri === 0 ? "#F2F3F5" : "#A3A9B1", fontWeight: ri === 0 ? 700 : 400, lineHeight: 1.7 }}>{testoEn(r)}</div>
               ))}
               {ex.condData.versioneTesto && (
                 <div style={{ fontSize: 13, color: "#A3A9B1", lineHeight: 1.5, marginTop: 8, paddingTop: 8, borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                   {testoEn(ex.condData.versioneTesto)}
                 </div>
               )}
               {timerDi(ex).giri > 0 && !ex.fatto && <GiriCircuito giri={timerDi(ex).giri} onCambia={n => cambiaGiri(ei, n)} />}
               {ex.commento ? (
                 <div style={{ color: "#CFEF32", fontSize: 13, fontWeight: 700, marginTop: 8 }}>✓ {ex.commento}</div>
               ) : null}
               <RisultatoCircuito ex={ex} dkey={dkey} conf={timerDi(ex)} />
               {siRegistraComeCardio(ex) && <CardioCircuito ex={ex} dkey={dkey} ei={ei} />}
               <StoricoCircuito condId={ex.condData.condId} dkey={dkey} />
             </div>
           </div>
         ) : ex.enduranceData ? (
           <div style={{ padding: "0 16px 14px" }}>
             <div style={{ background: "#0D1A0D", border: "1px solid rgba(207,240,50,0.2)", borderRadius: 8, padding: 12 }}>
               <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                 <div style={{ color: "#CFEF32", fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.6 }}>
                   Endurance
                 </div>
                 {ex.enduranceData.versione && ex.enduranceData.versione !== "classica" && (
                   <div style={{ fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, padding: "2px 6px", borderRadius: 4,
                     background: "rgba(255,255,255,0.07)",
                     color: "#A3A9B1",
                     border: `1px solid transparent`,
                   }}>
                     {ex.enduranceData.versioneLabel || ex.enduranceData.versione}
                   </div>
                 )}
               </div>
               {(ex.enduranceData.schema || []).map((r, ri) => (
                 <div key={ri} style={{ fontSize: 13, color: ri === 0 ? "#F2F3F5" : "#A3A9B1", fontWeight: ri === 0 ? 700 : 400, lineHeight: 1.7 }}>{testoEn(r)}</div>
               ))}
               {ex.enduranceData.versioneTesto && (
                 <div style={{ fontSize: 13, color: "#A3A9B1", lineHeight: 1.5, marginTop: 8, paddingTop: 8, borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                   {testoEn(ex.enduranceData.versioneTesto)}
                 </div>
               )}
               {ex.commento ? (
                 <div style={{ color: "#CFEF32", fontSize: 13, fontWeight: 700, marginTop: 8 }}>✓ {ex.commento}</div>
               ) : (
                 <div style={{ color: "#8B9199", fontSize: 13, marginTop: 8 }}>Premi ⋮ per aggiungere un risultato o note.</div>
               )}
               <CardioCircuito ex={ex} dkey={dkey} ei={ei} />
             </div>
           </div>
         ) : ex.seData ? (
           <div style={{ padding: "0 16px 14px" }}>
             <div style={{ background: "#12140C", border: `1px solid ${"#CFEF32"}33`, borderRadius: 8, padding: 12 }}>
               <div style={{ color: "#CFEF32", fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 8 }}>
                 Forza-Resistenza FR
               </div>
               {(ex.seData.esercizi || []).map((e, ei) => (
                 <div key={ei} style={{ fontSize: 13, color: "#A3A9B1", lineHeight: 1.7 }}>
                   <span style={{ color: "#CFEF32", fontWeight: 700, marginRight: 5 }}>{ei + 1}.</span>{testoEn(e)}
                 </div>
               ))}
               {ex.commento ? (
                 <div style={{ color: "#CFEF32", fontSize: 13, fontWeight: 700, marginTop: 8 }}>✓ {ex.commento}</div>
               ) : (
                 <div style={{ color: "#8B9199", fontSize: 13, marginTop: 8 }}>Premi ⋮ per aggiungere un risultato o note.</div>
               )}
             </div>
           </div>
         ) : ex.wodData ? (
           <div style={{ padding: "0 16px 14px" }}>
             <div style={{ background: "#242428", borderRadius: 8, padding: 12 }}>
               <div style={{ color: "#A3A9B1", fontSize: 13, fontWeight: 700, textTransform: "uppercase", marginBottom: 6 }}>
                 {ex.wodData.tipo}{ex.wodData.durataMin != null ? ` · ~${ex.wodData.durataMin} min` : ""} · <span style={{ color: "#A3A9B1" }}>{ex.wodData.scaling === "rx" ? "RX" : "Scaled"}</span>
               </div>
               {ex.wodData.movimenti && ex.wodData.scaling !== "scaled" ? (
                 <div style={{ color: "#F2F3F5", fontSize: 13, lineHeight: 1.6 }}>
                   {ex.wodData.movimenti.map((m, i) => <div key={i}>• {testoEn(m)}</div>)}
                 </div>
               ) : (
                 <div style={{ color: "#F2F3F5", fontSize: 13, lineHeight: 1.6 }}>{testoEn(ex.wodData.scaling === "rx" ? ex.wodData.rx : ex.wodData.scaled)}</div>
               )}
               {ex.wodData.risultato ? (
                 <div style={{ color: "#CFEF32", fontSize: 13, fontWeight: 700, marginTop: 8 }}>
                   ✓ {ex.wodData.risultato.tipo === "time" ? `${ex.wodData.risultato.min}:${String(ex.wodData.risultato.sec).padStart(2, "0")}` : `${ex.wodData.risultato.rounds} round${ex.wodData.risultato.reps ? ` +${ex.wodData.risultato.reps}` : ""}`}
                 </div>
               ) : (
                 <div style={{ color: "#8B9199", fontSize: 13, marginTop: 8 }}>Risultato non ancora registrato — aprilo da Altro › Condizionamento › WOD per salvarlo.</div>
               )}
             </div>
           </div>
         ) : (
         <div style={{ display: "flex", flexWrap: "wrap", gap: 8, padding: "0 16px 14px" }}>
           {(() => {
             const lastEx = lastTimeForExercise(sessions, ex.nome, dkey);
             const lastSerie = lastEx?.serie || null;
             const serie = ex.serie || [];
             const cards = serie.map((s, si) => {
               const isAmrap = s.amrap || ex.amrap;
               const prev = lastSerie ? (lastSerie[si] || lastSerie[lastSerie.length - 1]) : null;
               return <InlineSetCard key={s._id ?? si} s={s} si={si} dkey={dkey} ei={ei} isAmrap={isAmrap} prev={prev} timed={isTimedExercise(ex.nome)}
                 fatta={serieDaMostrareFatta(s, ex, sess)} futuro={dkey > oggiChiave()} record={recordOggi[`${ei}-${si}`]} />;
             });

             // ── Banner Test AMRAP (Titano 2/4): ricalcolo del 1RM dal risultato ──
             if (ex.testAmrap) {
               // La serie AMRAP è l'ultima (le prime sono 2-3 reps di lavoro @85%)
               const sAmrap = serie[serie.length - 1];
               const kgT = Number(sAmrap?.kg), repsT = Number(sAmrap?.reps);
               const est = kgT > 0 && repsT > 0 ? Math.round(epley(kgT, repsT) * 2) / 2 : null;
               const ref = ex.testAmrap.ref;
               const delta = est != null && ref ? Math.round((est - ref) * 2) / 2 : null;
               cards.unshift(
                 <div key="bannerAmrap" style={{ width: "100%", background: "rgba(207,239,50,0.08)", border: "1px solid rgba(207,239,50,0.4)", borderRadius: 10, padding: "10px 14px", marginBottom: 4 }}>
                   <div style={{ fontSize: 13, fontWeight: 700, color: "#CFEF32", marginBottom: 3 }}>
                     Test AMRAP @85% — più reps possibili
                   </div>
                   {est != null ? (
                     <>
                       <div style={{ fontSize: 13, color: "#F2F3F5" }}>
                         Nuovo 1RM stimato: <strong style={{ color: "#F2F3F5" }}>{est} kg</strong>
                         {ref ? <span style={{ fontSize: 13, color: delta >= 0 ? "#3FB950" : "#F85149" }}> ({delta >= 0 ? "+" : ""}{delta} kg vs {ref} kg)</span> : null}
                       </div>
                       <div style={{ fontSize: 13, color: "#8B9199", marginTop: 3 }}>
                         Usalo come 1RM di riferimento per il prossimo blocco; per il massimale reale, testa un singolo con questo carico.
                       </div>
                     </>
                   ) : (
                     <div style={{ fontSize: 13, color: "#A3A9B1" }}>Nell'ultima serie fai più reps possibili (AMRAP) con {kgT > 0 ? `${kgT} kg` : "il carico @85%"} e inseriscile: il nuovo 1RM viene stimato automaticamente.</div>
                   )}
                 </div>
               );
             }
             // Banner informativo P3: mostra schema settimana e kg calcolato dal 1RM
             if (ex.tipo === "percentuale_p3" && ex.settimaneData?.pct != null) {
               const sd = ex.settimaneData;
               // Il carico di riferimento dell'alzata: gli ultimi 30 giorni, col
               // massimale del profilo come riserva. Prima si prendeva il maggiore
               // fra profilo e stima su TUTTO lo storico, e bastava un vecchio PR
               // per tenere la percentuale ancorata a una forma che non c'era più.
               const rm1 = Number(rmsRiferimento[ex.lift]) || null;
               const kgCalc = rm1 ? calcolaCaricoKg(rm1, sd.pct) : null;
               cards.unshift(
                 <div key="p3banner" style={{ width: "100%", background: "rgba(52,152,219,0.1)", border: "1px solid rgba(52,152,219,0.4)", borderRadius: 10, padding: "10px 14px", marginBottom: 4 }}>
                   <div style={{ fontSize: 13, fontWeight: 700, color: "#F2F3F5", marginBottom: 3 }}>
                     {sd.serie}×{sd.reps} @ {sd.pct}% 1RM · recupero {sd.rec}
                   </div>
                   {kgCalc
                     ? <div style={{ fontSize: 13, color: "#F2F3F5" }}>{isWeightedLift(ex.lift) ? "Zavorra suggerita" : "Carico suggerito"}: <strong style={{ color: "#F2F3F5" }}>{isWeightedLift(ex.lift) ? zavorraFromTotal(kgCalc, latestBodyweight(bwLog, profile)) : kgCalc} kg</strong> <span style={{ fontSize: 13, color: "#8B9199" }}>(riferimento {rm1} kg)</span></div>
                     : <div style={{ fontSize: 13, color: "#A3A9B1" }}>Logga qualche serie pesante per calcolare il carico automaticamente.</div>
                   }
                 </div>
               );
             }
             // ── Banner 5/3/1: Training Max + evidenziazione AMRAP ──
             if (ex.tipo === "531" || ex.tipo === "percentuale_531") {
               const tm = protocolState?.trainingMax?.[ex.lift];
               const amrapS = serie.find(s => s.amrap);
               cards.unshift(
                 <div key="banner531" style={{ width: "100%", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.14)", borderRadius: 10, padding: "10px 14px", marginBottom: 4 }}>
                   <div style={{ fontSize: 13, fontWeight: 700, color: "#F2F3F5", marginBottom: 3 }}>
                     5/3/1 · carichi sul Training Max
                   </div>
                   {tm
                     ? <div style={{ fontSize: 13, color: "#F2F3F5" }}>TM: <strong style={{ color: "#F2F3F5" }}>{tm} kg</strong> <span style={{ fontSize: 13, color: "#8B9199" }}>(90% del 1RM)</span></div>
                     : <div style={{ fontSize: 13, color: "#A3A9B1" }}>Avvia il protocollo per calcolare il Training Max dal 1RM.</div>
                   }
                   {amrapS && <div style={{ fontSize: 13, color: "#F2F3F5", marginTop: 3, fontWeight: 700 }}>⚡ Ultima serie AMRAP: spingi al massimo — aggiorna il TM.</div>}
                 </div>
               );
             }
             // ── Banner EVAt: base 70% del carico di riferimento ──
             if (ex.tipo === "evat") {
               const rm = Number(rmsRiferimento[ex.lift]) || 0;
               const base = rm > 0 ? Math.round((rm * 0.70) * 2) / 2 : null;
               // Incremento e recupero si leggono sulla fascia del carico di lavoro
               const incE = rm > 0 ? incrementoEvat(rm) : null;
               const recE = rm > 0 ? recuperoEvat(rm) : (ex.recupero || null);
               cards.unshift(
                 <div key="bannerEvat" style={{ width: "100%", background: "rgba(207,239,50,0.08)", border: "1px solid rgba(207,239,50,0.35)", borderRadius: 10, padding: "10px 14px", marginBottom: 4 }}>
                   <div style={{ fontSize: 13, fontWeight: 700, color: "#CFEF32", marginBottom: 3 }}>
                     EVAt · 6×6 progressivo
                   </div>
                   {base
                     ? <>
                         <div style={{ fontSize: 13, color: "#F2F3F5" }}>Base 70% del riferimento ({rm} kg): <strong style={{ color: "#F2F3F5" }}>{base} kg</strong>. <span style={{ fontSize: 13, color: "#8B9199" }}>Se non chiudi le 6×6, scala al 67%.</span></div>
                         <div style={{ fontSize: 13, color: "#A3A9B1", marginTop: 4 }}>
                           Recupero <strong style={{ color: "#F2F3F5" }}>{recE}</strong> · incremento <strong style={{ color: "#F2F3F5" }}>+{incE} kg</strong>
                           <span style={{ color: "#8B9199" }}> (fascia {base} kg)</span>
                         </div>
                       </>
                     : <div style={{ fontSize: 13, color: "#A3A9B1" }}>Logga una serie pesante — o inserisci il massimale nel profilo — per calcolare la base al 70%.</div>
                   }
                 </div>
               );
             }
             // ── Banner EMOM: spiegazione + avvio del timer già configurato ──
             if (ex.serie?.some(s => s.tipo === "emom")) {
               const minuti = ex.serie.filter(s => s.tipo === "emom").length;
               const repsMin = Number(ex.serie.find(s => s.tipo === "emom")?.reps) || 0;
               cards.unshift(
                 <div key="bannerEmom" style={{ width: "100%", background: "rgba(207,239,50,0.09)", border: "1px solid rgba(207,239,50,0.4)", borderRadius: 10, padding: "10px 14px", marginBottom: 4 }}>
                   <div style={{ fontSize: 13, fontWeight: 700, color: "#CFEF32", marginBottom: 4 }}>
                     EMOM {minuti}' · {repsMin} reps ogni minuto
                   </div>
                   <div style={{ fontSize: 13, color: "#F2F3F5", lineHeight: 1.5 }}>
                     Allo scoccare di ogni minuto esegui <strong style={{ color: "#F2F3F5" }}>{repsMin} ripetizioni</strong>; il tempo che avanza è il recupero.
                     <span style={{ color: "#8B9199" }}> Totale {minuti * repsMin} reps in {minuti} minuti.</span>
                   </div>
                   <button
                     onClick={() => {
                       setTimerSession({
                         mode: "emom",
                         cfg: { prepSec: 10, emomRounds: minuti, emomIntSec: 60, emomSets: 1, emomSetRest: 60 },
                         esercizi: [{ nome: ex.nome, reps: repsMin }],
                         dkey,
                         startTs: null, pausedAt: null, marks: [], fermato: null,
                       });
                       setTimerDkey(dkey);
                       setView("timer");
                     }}
                     style={{ marginTop: 9, background: "transparent", border: "1px solid #CFEF32", borderRadius: 9, color: "#CFEF32", padding: "8px 14px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                     ▶ Avvia col timer
                   </button>
                 </div>
               );
             }
             // ── Banner 605: input inline del 6RM + progressione ──
             if (ex.tipo === "605") {
               const six = protocolState?.sixRM?.[ex.lift] || "";
               cards.unshift(
                 // Serve solo a inserire il 6RM, da cui dipendono tutti i carichi:
                 // la progressione e i parametri del metodo li mostra la tabella.
                 <div key="banner605" style={{ width: "100%", background: "rgba(240,136,62,0.1)", border: "1px solid rgba(240,136,62,0.4)", borderRadius: 10, padding: "9px 14px", marginBottom: 4, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                   {(() => {
                     // Il 6RM misurato è più affidabile di qualsiasi stima, ma il campo
                     // non resta vuoto: si precompila dal carico di riferimento, così
                     // basta confermarlo o correggerlo dopo la prima seduta.
                     const rm1_605 = Number(rmsRiferimento[ex.lift]) || 0;
                     const stimato = stima6RM(rm1_605);
                     const misurato = Number(six) > 0;
                     return (
                       <>
                         <span style={{ fontSize: 13, fontWeight: 700, color: "#F0883E" }}>6RM</span>
                         <input
                           type="text" inputMode="decimal" defaultValue={String(misurato ? six : (stimato || "")).replace(".", ",")} placeholder="kg"
                           onBlur={(e) => setSixRM(ex.lift, e.target.value.replace(",", "."))}
                           style={{ width: 80, background: "#1A1A1D", color: misurato ? "#F2F3F5" : "#A3A9B1", border: `1px solid ${misurato ? "#3A3A3E" : "#F0883E66"}`, borderRadius: 8, padding: "6px 10px", fontSize: 15, fontFamily: "inherit" }}
                         />
                         <span style={{ fontSize: 13, color: "#8B9199", flex: 1, minWidth: 150, lineHeight: 1.45 }}>
                           {misurato
                             ? "il carico che chiudi per 6 ripetizioni: da qui nascono tutte le serie"
                             : stimato
                               ? `stimato dal riferimento di ${rm1_605} kg — correggilo col valore reale dopo la prima seduta`
                               : "inserisci il carico che chiudi per 6 ripetizioni"}
                         </span>
                       </>
                     );
                   })()}
                 </div>
               );
             }
             // ── Banner Pyr7 / Wave6: metodo + front squat derivato ──
             if (ex.tipo === "pyr7" || ex.tipo === "wave6") {
               const isPyr = ex.tipo === "pyr7";
               const isFront = ex.lift === "frontSquat";
               const rmSquatRif = Number(rmsRiferimento.squat) || 0;
               const rmFront = isFront && rmSquatRif > 0 ? Math.round((rmSquatRif * 0.75) * 2) / 2 : null;
               cards.unshift(
                 <div key="bannerPW" style={{ width: "100%", background: isPyr ? "rgba(155,89,182,0.12)" : "rgba(52,152,219,0.12)", border: `1px solid ${isPyr ? "rgba(155,89,182,0.4)" : "rgba(52,152,219,0.4)"}`, borderRadius: 10, padding: "10px 14px", marginBottom: 4 }}>
                   <div style={{ fontSize: 13, fontWeight: 700, color: isPyr ? "#F2F3F5" : "#F2F3F5", marginBottom: 3 }}>
                     {isPyr ? "Pyr7 · piramide 7 serie" : "Wave6 · wave loading 7 serie"}
                   </div>
                   {isFront
                     ? (rmFront
                         ? <div style={{ fontSize: 13, color: "#F2F3F5" }}>Riferimento front squat: <strong style={{ color: "#F2F3F5" }}>{rmFront} kg</strong> <span style={{ fontSize: 13, color: "#8B9199" }}>(≈75% dello squat)</span></div>
                         : <div style={{ fontSize: 13, color: "#A3A9B1" }}>Logga una serie pesante di squat — o inserisci il massimale nel profilo — per derivare il front squat.</div>)
                     : <div style={{ fontSize: 13, color: "#A3A9B1" }}>Carichi sul riferimento degli ultimi 30 giorni. Nello scarico si passa a 2×6-8.</div>
                   }
                 </div>
               );
             }
             // ── Banner Russian Bear: money set + serie dinamiche ──
             if (ex.tipo === "russianBear") {
               cards.unshift(
                 <div key="bannerRB" style={{ width: "100%", background: "rgba(240,136,62,0.1)", border: "1px solid rgba(240,136,62,0.4)", borderRadius: 10, padding: "10px 14px", marginBottom: 4 }}>
                   <div style={{ fontSize: 13, fontWeight: 700, color: "#F0883E", marginBottom: 3 }}>
                     Russian Bear · money set + back-off
                   </div>
                   <div style={{ fontSize: 13, color: "#A3A9B1" }}>Money set a RIR 2-3. Dopo il back-off −20%, continua con serie da 5 allo stesso carico finché non caleresti a 4 reps — aggiungile con “+”.</div>
                 </div>
               );
             }
             // ── Banner TS-BO: top set + back-off ──
             if (ex.tipo === "tsbo") {
               const rmB = Number(rmsRiferimento.bench) || 0;
               cards.unshift(
                 <div key="bannerTSBO" style={{ width: "100%", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.14)", borderRadius: 10, padding: "10px 14px", marginBottom: 4 }}>
                   <div style={{ fontSize: 13, fontWeight: 700, color: "#F2F3F5", marginBottom: 3 }}>
                     TS-BO · top set + 4×5 back-off
                   </div>
                   <div style={{ fontSize: 13, color: "#A3A9B1" }}>
                     {rmB > 0 ? `Una serie pesante, poi quattro più leggere. Percentuali su ${String(rmB).replace(".", ",")} kg di bench press.` : "Inserisci il massimale di bench press per calcolare i carichi."}
                   </div>
                 </div>
               );
             }
             // ── A.P.R.E.E. (percentuale): autoregolazione dopo la serie top ──
             // quando l'utente ha loggato le reps di quella serie.
             if (ex.tipo === "percentuale") {
               // Riferimento = PRIMA serie top della settimana (ref A in sett.1/4, B in
               // sett.2/5, C in sett.3/6): dalle sue reps si autoregola ogni settimana.
               const topAIdx = serie.findIndex(s => s.tipo === "top");
               const topA = topAIdx >= 0 ? serie[topAIdx] : null;
               const repsLoggati = topA && topA.reps !== "" && topA.reps != null && !isNaN(Number(topA.reps));
               // ── Back-off: pct% di B, dove B = carico della serie 4 (riga 80-85, col E del file).
               // Esatto quando la serie 4 ha un kg reale; range dall'autoregolazione altrimenti.
               // Lift zavorrati: le % si applicano al TOTALE (corpo+zavorra), poi si sottrae il corpo.
               {
                 const s4 = serie.find((s, i) => s.tipo === "top" && i > topAIdx);
                 const s4kg = s4 && s4.kg !== "" && s4.kg != null && !isNaN(Number(s4.kg)) ? Number(s4.kg) : null;
                 const kgA = topA && topA.kg !== "" && topA.kg != null ? Number(topA.kg) : null;
                 const adjB = repsLoggati ? calcolaAutoregolazione(Number(topA.reps), ex.settimaneData?.blocco || "6RM") : null;
                 const pesato = isWeightedLift(ex.lift);
                 const bw = pesato ? latestBodyweight(bwLog, profile) : 0;
                 const suggerisci = (refKg, pct) => {
                   if (pesato && bw > 0) {
                     const r = zavorraSuggerita(bw + refKg, pct, bw);
                     return r.corpoLibero ? "corpo libero" : `${r.zavorra} kg`;
                   }
                   return `${Math.round(refKg * pct / 100 * 2) / 2} kg`;
                 };
                 const hintIdx = [];
                 serie.forEach((s, i) => { if (s.tipo === "backoff" && s.pct) hintIdx.push(i); });
                 if (hintIdx.length && (s4kg != null || (kgA != null && adjB))) {
                   for (let k = hintIdx.length - 1; k >= 0; k--) {
                     const i = hintIdx[k];
                     const s = serie[i];
                     let testo;
                     if (s4kg != null) {
                       testo = suggerisci(s4kg, s.pct);
                     } else {
                       const lo = suggerisci(kgA + adjB.adj[0], s.pct);
                       const hi = suggerisci(kgA + adjB.adj[1], s.pct);
                       testo = lo === hi ? lo : `${lo} – ${hi}`;
                     }
                     cards.splice(i + 1, 0,
                       <div key={`bo-hint-${i}`} style={{ width: "100%", fontSize: 13, color: "#A3A9B1", padding: "2px 6px 0", marginTop: -2 }}>
                         ↳ Suggerito: <strong style={{ color: "#F2F3F5" }}>{testo}</strong>
                         <span style={{ color: "#8B9199" }}> ({s.pct}% di {s.ref}{ex.recupero ? ` · rec ${ex.recupero}` : ""})</span>
                       </div>
                     );
                   }
                 }
               }
               if (repsLoggati) {
                 const blocco = ex.settimaneData?.blocco || "6RM";
                 const adj = calcolaAutoregolazione(Number(topA.reps), blocco);
                 if (adj) {
                   const colBg = adj.colore === "green" ? "rgba(39,174,96,0.15)" : adj.colore === "red" ? "rgba(231,76,60,0.15)" : "rgba(245,166,35,0.15)";
                   const colBorder = adj.colore === "green" ? "#3FB950" : adj.colore === "red" ? "#F85149" : "#F0883E";
                   const colText = adj.colore === "green" ? "#3FB950" : adj.colore === "red" ? "#F85149" : "#F0883E";
                   const kgTopA = topA.kg !== "" && topA.kg != null ? Number(topA.kg) : null;
                   cards.splice(topAIdx + 1, 0,
                     <div key="autoreg" style={{ width: "100%", background: colBg, border: `1px solid ${colBorder}`, borderRadius: 10, padding: "10px 14px", marginTop: 4 }}>
                       <div style={{ fontSize: 13, fontWeight: 700, color: colText, textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 4 }}>
                         {adj.colore === "green" ? "↑" : adj.colore === "red" ? "↓" : "→"} Autoregolazione
                       </div>
                       <div style={{ fontSize: 13, color: "#F2F3F5" }}>
                         {Number(topA.reps)} reps → <strong style={{ color: colText }}>{adj.label}</strong>
                       </div>
                       {kgTopA && (
                         <div style={{ fontSize: 13, color: "#A3A9B1", marginTop: 3 }}>
                           Prossima serie suggerita:{" "}
                           <strong style={{ color: "#F2F3F5" }}>
                             {adj.adj[0] !== adj.adj[1]
                               ? `${(kgTopA + adj.adj[0]).toFixed(1)} – ${(kgTopA + adj.adj[1]).toFixed(1)} kg`
                               : adj.adj[0] === 0 ? `${kgTopA} kg` : `${(kgTopA + adj.adj[0]).toFixed(1)} kg`}
                           </strong>
                         </div>
                       )}
                     </div>
                   );
                 }
               }
             }
             return cards;
           })()}
         </div>
         )}
       </div>
       );
     })}

     {/* Attività aerobiche aggiunte a questa giornata di allenamento */}
     <TimerWodList dkey={dkey} />
     <CardioList dkey={dkey} />

     {/* Nota di fine protocollo (es. settimana di scarico): solo nell'ultima settimana */}
     {(() => {
       if (!sess?.fromProtocol || !sess.protocolloId) return null;
       const p = getProtocollo(sess.protocolloId);
       if (!p?.note_fine) return null;
       if (Number(sess.settimana) !== p.settimane - 1) return null;
       return (
         <div style={{ marginTop: 12, background: "rgba(240,136,62,0.07)", border: "1px solid rgba(240,136,62,0.3)", borderRadius: 10, padding: "11px 13px" }}>
           <div style={{ fontSize: 13, fontWeight: 700, color: "#F0883E", textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 4 }}>Fine protocollo</div>
           <div style={{ fontSize: 13, color: "#A3A9B1", lineHeight: 1.55 }}>{p.note_fine}</div>
         </div>
       );
     })()}

     {/* Azioni a livello di giornata. Un solo accento pieno: "Aggiungi" è quello
         che si tocca a ogni esercizio, e deve trovarsi senza leggere. Il verbo al
         posto del sostantivo perché un pulsante promette un esito, non un posto.
         "Copia" scende a link: si usa quando si ripete una scheda, non durante
         l'allenamento, ed è utile che dica da dove copia. */}
     <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
       <button onClick={() => setExPicker({ mode: "add", dkey })}
         style={{ flex: 2, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, background: "#CFEF32", color: "#1A1A1E", border: "none", borderRadius: 10, padding: "13px 8px", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
         <IconPlus size={16} /> Aggiungi
       </button>
     </div>
     <button className="tocco" onClick={() => setCopyFrom({ toKey: dkey })}
       style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, width: "100%", marginTop: 10, background: "transparent", color: "#A3A9B1", border: "none", padding: "4px 8px", fontWeight: 500, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
       <IconCopy size={14} /> Copia da un altro giorno
     </button>

   </div>
 );
  };

  // ── Popup inserimento serie ──
