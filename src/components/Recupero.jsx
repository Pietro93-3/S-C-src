// ─── RECUPERO FRA LE SERIE: CONTEGGIO E PANNELLO ──────────────────────────────
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useAppContext } from "../store/AppContext.jsx";
import { nomeEn } from "../lib/nomiEsercizi.js";
import { beep } from "../lib/suonoTimer.js";
import { getRecupero, subscribeRecupero, restaRecupero, fermaRecupero, cambiaRecupero, prossimaSerie, prefRecupero, accendiRecupero, PASSO } from "../lib/recupero.js";
import { useSchermoAcceso } from "./useSchermoAcceso.js";
import { tabularNums, ui } from "../lib/tokens.js";

const fmt = s => { const n = Math.max(0, Math.ceil(s)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`; };

// Va usato una volta sola, nella barra: è lui che suona e che spegne il recupero.
// `cede`: è partito un cronometro vero, che ha la precedenza.
export function useRecupero(cede) {
  const r = useSyncExternalStore(subscribeRecupero, getRecupero);
  const [, batti] = useState(0);
  useEffect(() => {
    if (!r) return;
    if (cede) { fermaRecupero(); return; }
    const controlla = () => {
      const resta = restaRecupero(getRecupero());
      if (resta > 0) { batti(x => x + 1); return; }
      // Riaprendo l'app molto dopo, un avviso scaduto sarebbe solo un disturbo
      if (resta > -10) {
        beep(880, 250);
        setTimeout(() => beep(1100, 350), 300);
        try { navigator.vibrate?.([300, 120, 300]); } catch { /* facoltativa */ }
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
  const tasto = { flex: 1, minHeight: 50, border: "none", borderRadius: 13, background: "#26282D", color: ui.t1, fontSize: 16, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" };
  const corto = recupero.resta <= PASSO;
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
          <button onClick={onTimer} style={{ width: "100%", minHeight: 46, marginTop: 4, border: "none", background: "transparent", color: ui.t2, fontSize: 14.5, cursor: "pointer", fontFamily: "inherit" }}>Apri il cronometro</button>
        </div>
      </div>
    </>,
    document.body
  );
}

// Interruttore nella pagina Timer
export function InterruttoreRecupero() {
  const [on, setOn] = useState(() => !prefRecupero().off);
  const cambia = () => { accendiRecupero(!on); setOn(!on); };
  return (
    <button role="switch" aria-checked={on} onClick={cambia}
      style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 60, marginTop: 20, padding: "8px 0", border: "none", borderTop: `1px solid ${ui.hairline}`, background: "transparent", textAlign: "left", cursor: "pointer", fontFamily: "inherit" }}>
      <span style={{ flex: 1 }}>
        <span style={{ display: "block", fontSize: 15.5, fontWeight: 550, color: ui.t1 }}>Recupero fra le serie</span>
        <span style={{ display: "block", fontSize: 13, color: ui.t2, marginTop: 2 }}>Parte quando spunti una serie</span>
      </span>
      <span aria-hidden="true" style={{ width: 48, height: 28, borderRadius: 14, background: on ? ui.accent : "#3A3A40", padding: 3, boxSizing: "border-box", flexShrink: 0 }}>
        <span style={{ display: "block", width: 22, height: 22, borderRadius: "50%", background: on ? "#14160A" : "#B8BCC3", transform: on ? "translateX(20px)" : "none", transition: "transform 150ms ease" }} />
      </span>
    </button>
  );
}
