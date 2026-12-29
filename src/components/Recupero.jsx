// ─── RECUPERO FRA LE SERIE: CONTEGGIO E PANNELLO ──────────────────────────────
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useAppContext } from "../store/AppContext.jsx";
import { nomeEn } from "../lib/nomiEsercizi.js";
import { fraseSerie } from "../lib/voceGuida.js";
import { segnala, dici, sbloccaAudio } from "../lib/suonoTimer.js";
import { getRecupero, subscribeRecupero, restaRecupero, fermaRecupero, cambiaRecupero, prossimaSerie, prefRecupero, accendiRecupero, cambiaPrefRecupero, durataRecupero, impostaRecupero, gruppoSuperset, avviaRecuperoAMano, PASSO } from "../lib/recupero.js";
import { useSchermoAcceso } from "./useSchermoAcceso.js";
import { getTimerSession, subscribeTimerSession } from "../lib/timerStore.js";
import { timerOccupato } from "../lib/etichettaTimer.js";
import { oggiChiave } from "../lib/dateKeys.js";
import { Foglio } from "./Foglio.jsx";
import { IconChevron } from "./icons.jsx";
import { testoDurata } from "../lib/fasi.js";
import { tabularNums, ui, TAP_MIN } from "../lib/tokens.js";

const fmt = s => { const n = Math.max(0, Math.ceil(s)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`; };

const vibra = () => { try { navigator.vibrate?.([500, 150, 500, 150, 500]); } catch { /* facoltativa */ } };

// Va usato una volta sola, nella barra: è lui che suona e che spegne il recupero.
// `cede`: è partito un cronometro vero, che ha la precedenza.
export function useRecupero(cede) {
  const r = useSyncExternalStore(subscribeRecupero, getRecupero);
  const [, batti] = useState(0);
  const { sessions } = useAppContext();
  const diario = useRef(sessions); diario.current = sessions;
  const detto = useRef(null);
  useEffect(() => {
    if (!r) return;
    if (cede) { fermaRecupero(); return; }
    const controlla = () => {
      const resta = restaRecupero(getRecupero());
      if (resta > 0) {
        batti(x => x + 1);
        // A 10 secondi dalla fine: cosa c'è da fare, in tempo per caricare i dischi
        if (resta <= 10 && detto.current !== r.startTs) {
          detto.current = r.startTs;
          const sess = diario.current?.[r.dkey], p = prossimaSerie(sess, r.ei), ex = p && sess.sessione[p.ei];
          if (ex) dici(fraseSerie(ex.nome, p.si, ex.serie[p.si], p.ei === r.ei));
        }
        return;
      }
      // Riaprendo l'app molto dopo, un avviso scaduto sarebbe solo un disturbo
      if (resta > -10) {
        const pref = prefRecupero();
        if (!pref.muto) segnala("recupero");
        if (!pref.fermo) vibra();
      }
      fermaRecupero();
    };
    controlla();
    const id = setInterval(controlla, 250);
    document.addEventListener("visibilitychange", controlla);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", controlla); };
  }, [r, cede]);
  useSchermoAcceso(!!r && !cede);
  const resta = restaRecupero(r);
  return r && !cede && resta > 0 ? { ...r, resta, tempo: fmt(resta) } : null;
}

const kg = v => String(v).replace(".", ",");

export function PannelloRecupero({ recupero, onChiudi, onTimer }) {
  const { sessions } = useAppContext();
  const sess = sessions?.[recupero.dkey];
  const p = prossimaSerie(sess, recupero.ei);
  const ex = p && sess.sessione[p.ei], s = ex?.serie[p.si];
  const carico = s && [Number(s.kg) > 0 && `${kg(s.kg)} kg`, s.reps && (Number(s.kg) > 0 ? `× ${s.reps}` : `${s.reps} ripetizioni`)].filter(Boolean).join(" ");
  const poi = p && `Poi ${p.ei === recupero.ei ? "" : `${nomeEn(ex.nome)}, `}serie ${p.si + 1}${carico ? `: ${carico}` : ""}`;
  const tasto = { flex: 1, minHeight: 50, border: "none", borderRadius: 13, background: "#26282D", color: ui.t1, fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" };
  const corto = recupero.resta <= PASSO;
  const [fermo, setFermo] = useState(() => prefRecupero().fermo);
  const sotto = { flex: 1, minHeight: 46, border: "none", background: "transparent", color: ui.t2, fontSize: 13, cursor: "pointer", fontFamily: "inherit" };
  return createPortal(
    <>
      <div onClick={onChiudi} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 340 }} />
      <div role="dialog" aria-label="Recupero" style={{ position: "fixed", left: 0, right: 0, bottom: "calc(78px + env(safe-area-inset-bottom, 0px))", maxWidth: 480, margin: "0 auto", zIndex: 341, padding: "0 12px", boxSizing: "border-box" }}>
        <div style={{ background: ui.card2, borderRadius: 22, padding: "20px 16px 8px", textAlign: "center", boxShadow: "0 20px 60px rgba(0,0,0,0.6)" }}>
          <div style={{ fontSize: 15, color: ui.t2 }}>Recupero, {nomeEn(recupero.nome)}</div>
          <div role="timer" style={{ fontSize: 88, lineHeight: 1.15, fontWeight: 700, letterSpacing: "-0.04em", color: ui.t1, ...tabularNums }}>{recupero.tempo}</div>
          {poi && <div style={{ fontSize: 15, color: ui.t2 }}>{poi}</div>}
          <div style={{ display: "flex", gap: 8, marginTop: 18 }}>
            <button onClick={() => cambiaRecupero(-PASSO)} disabled={corto} aria-label="Meno 30 secondi" style={{ ...tasto, opacity: corto ? 0.35 : 1 }}>−30 s</button>
            <button onClick={() => cambiaRecupero(PASSO)} aria-label="Più 30 secondi" style={tasto}>+30 s</button>
            <button onClick={() => { fermaRecupero(); onChiudi(); }} style={tasto}>Salta</button>
          </div>
          <div style={{ display: "flex", marginTop: 4 }}>
            <button role="switch" aria-checked={!fermo} aria-label="Vibrazione" onClick={() => { cambiaPrefRecupero({ fermo: !fermo }); if (fermo) vibra(); setFermo(!fermo); }} style={sotto}>Vibrazione: <span style={{ color: fermo ? ui.t2 : ui.accent, fontWeight: 650 }}>{fermo ? "no" : "sì"}</span></button>
            <button onClick={onTimer} style={sotto}>Apri il cronometro</button>
          </div>
        </div>
      </div>
    </>,
    document.body
  );
}

// ── Il tempo di un esercizio, dalla sua scheda ────────────────────────────────
const PRONTI = [0, 60, 90, 120, 150, 180, 240, 300];
const testo = sec => (sec > 0 ? testoDurata(sec) : "nessuno");
const tondo = { width: 52, height: 52, borderRadius: 14, border: "none", background: "#26282D", color: ui.t1, fontSize: 20, cursor: "pointer", fontFamily: "inherit" };

export function RigaRecupero({ sess, ei, dkey }) {
  const [aperto, setAperto] = useState(false);
  const r = useSyncExternalStore(subscribeRecupero, getRecupero);   // ±30 s dal pannello cambia anche questo
  const occupato = timerOccupato(useSyncExternalStore(subscribeTimerSession, getTimerSession));
  const ex = sess.sessione[ei], oggi = dkey === oggiChiave(), nome = nomeEn(ex.nome);
  const corre = oggi && !occupato && r?.dkey === dkey && r.ei === ei;
  if (prefRecupero().off && !oggi) return null;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 2, padding: "0 13px 8px 12px" }}>
      <button onClick={() => setAperto(true)} aria-label={`Recupero di ${nome}: ${testo(durataRecupero(ex))}`}
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flex: 1, minWidth: 0, minHeight: TAP_MIN, padding: 4, background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left", fontSize: 13 }}>
        <span style={{ fontWeight: 600, color: ui.t1 }}>Recupero</span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 10, color: ui.t1, fontWeight: 600, ...tabularNums }}>
          {testo(durataRecupero(ex))}<span style={{ display: "inline-flex", color: ui.t2, transform: "rotate(-90deg)" }}><IconChevron size={13} /></span>
        </span>
      </button>
      {oggi && !occupato && (
        <button onClick={() => { if (corre) { fermaRecupero(); return; } sbloccaAudio(); avviaRecuperoAMano(ex, dkey, ei); }}
          aria-label={corre ? `Ferma il recupero di ${nome}` : `Avvia il recupero di ${nome}`}
          style={{ width: TAP_MIN, height: TAP_MIN, flexShrink: 0, padding: 0, display: "flex", alignItems: "center", justifyContent: "center", border: "none", background: "transparent", cursor: "pointer" }}>
          {/* Il tempo sta già nella barra in basso: qui solo parti e ferma */}
          <span style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(207,239,50,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="12" height="12" viewBox="0 0 12 12" fill={ui.accent} aria-hidden="true">{corre ? <rect x="1.5" y="1.5" width="9" height="9" rx="1.5" /> : <path d="M2.5 1.2v9.6L10.8 6z" />}</svg>
          </span>
        </button>
      )}
      {aperto && <FoglioRecupero sess={sess} ei={ei} onClose={() => setAperto(false)} />}
    </div>
  );
}

function FoglioRecupero({ sess, ei, onClose }) {
  const ex = sess.sessione[ei];
  const [sec, setSec] = useState(() => durataRecupero(ex));
  const [tutti, setTutti] = useState(false);
  // In superset si riposa a giro finito: il tempo è del gruppo
  const [da, a] = gruppoSuperset(sess.sessione, ei);
  const salva = () => { impostaRecupero(tutti ? sess.sessione : sess.sessione.slice(da, a + 1), sec); onClose(); };
  const chip = on => ({ minHeight: TAP_MIN, padding: "0 15px", borderRadius: 999, border: "none", background: on ? ui.accent : "#26282D", color: on ? "#1A1A00" : ui.t1, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" });
  return (
    <Foglio titolo="Recupero fra le serie" sotto={da < a ? "Vale per tutto il superset" : nomeEn(ex.nome)} onClose={onClose}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", margin: "18px 0" }}>
        <button onClick={() => setSec(Math.max(0, sec - 15))} disabled={sec <= 0} aria-label="Meno 15 secondi" style={{ ...tondo, opacity: sec <= 0 ? 0.35 : 1 }}>−</button>
        <span aria-live="polite" style={{ fontSize: 34, fontWeight: 700, color: ui.t1, ...tabularNums }}>{testo(sec)}</span>
        <button onClick={() => setSec(Math.min(900, sec + 15))} aria-label="Più 15 secondi" style={tondo}>+</button>
      </div>
      <div role="radiogroup" aria-label="Tempi pronti" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {PRONTI.map(p => <button key={p} role="radio" aria-checked={sec === p} onClick={() => setSec(p)} style={chip(sec === p)}>{p ? testoDurata(p) : "Nessuno"}</button>)}
      </div>
      <div style={{ fontSize: 13, color: ui.t2, margin: "20px 0 8px" }}>Vale per</div>
      <div role="radiogroup" aria-label="Vale per" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        <button role="radio" aria-checked={!tutti} onClick={() => setTutti(false)} style={chip(!tutti)}>{da < a ? "Questo superset" : "Questo esercizio"}</button>
        <button role="radio" aria-checked={tutti} onClick={() => setTutti(true)} style={chip(tutti)}>Tutti quelli di oggi</button>
      </div>
      <button onClick={salva} style={{ width: "100%", minHeight: 50, marginTop: 20, borderRadius: 14, border: "none", background: ui.accent, color: "#1A1A00", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Salva</button>
    </Foglio>
  );
}

// ── Impostazioni nella pagina Timer ───────────────────────────────────────────
export function Interruttore({ nome, sotto, on, onClick }) {
  return (
    <button role="switch" aria-checked={on} aria-label={nome} onClick={onClick}
      style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 60, padding: "8px 0", border: "none", borderTop: `1px solid ${ui.hairline}`, background: "transparent", textAlign: "left", cursor: "pointer", fontFamily: "inherit" }}>
      <span style={{ flex: 1 }}>
        <span style={{ display: "block", fontSize: 15, fontWeight: 550, color: ui.t1 }}>{nome}</span>
        {sotto && <span style={{ display: "block", fontSize: 13, color: ui.t2, marginTop: 2 }}>{sotto}</span>}
      </span>
      <span aria-hidden="true" style={{ width: 48, height: 28, borderRadius: 14, background: on ? ui.accent : "#3A3A40", padding: 3, boxSizing: "border-box", flexShrink: 0 }}>
        <span style={{ display: "block", width: 22, height: 22, borderRadius: "50%", background: on ? "#14160A" : "#B8BCC3", transform: on ? "translateX(20px)" : "none", transition: "transform 150ms ease" }} />
      </span>
    </button>
  );
}

export function InterruttoreRecupero() {
  const [pref, setPref] = useState(prefRecupero);
  const up = p => { cambiaPrefRecupero(p); setPref(prefRecupero()); };
  return (
    <div style={{ marginTop: 20 }}>
      <Interruttore nome="Recupero automatico" sotto="Parte quando spunti una serie. A mano si avvia dalla scheda" on={!pref.off} onClick={() => { accendiRecupero(pref.off); setPref(prefRecupero()); }} />
      <div style={{ display: "flex", alignItems: "center", gap: 4, minHeight: 68, borderTop: `1px solid ${ui.hairline}` }}>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 15, fontWeight: 550, color: ui.t1 }}>Durata di base</span>
          <span style={{ display: "block", fontSize: 13, color: ui.t2, marginTop: 2 }}>Se l'esercizio non ne ha una sua</span>
        </span>
        <button onClick={() => up({ base: pref.base - 15 })} disabled={pref.base <= 15} aria-label="Durata di base: meno" style={{ ...tondo, width: TAP_MIN, height: TAP_MIN, flexShrink: 0 }}>−</button>
        <span aria-live="polite" style={{ minWidth: 62, textAlign: "center", fontSize: 17, fontWeight: 600, color: ui.t1, ...tabularNums }}>{testoDurata(pref.base)}</span>
        <button onClick={() => up({ base: pref.base + 15 })} disabled={pref.base >= 900} aria-label="Durata di base: più" style={{ ...tondo, width: TAP_MIN, height: TAP_MIN, flexShrink: 0 }}>+</button>
      </div>
      <Interruttore nome="Vibrazione a fine recupero" on={!pref.fermo} onClick={() => { if (pref.fermo) vibra(); up({ fermo: !pref.fermo }); }} />
      <Interruttore nome="Suono a fine recupero" on={!pref.muto} onClick={() => up({ muto: !pref.muto })} />
    </div>
  );
}
