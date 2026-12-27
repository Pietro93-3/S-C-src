// ─── CRONOMETRO A TAPPE ───────────────────────────────────────────────────────
// Per l'Afterburner: Zona 2, sprint, riposo, sprint… Conta alla rovescia, avvisa a
// ogni cambio e alla fine registra il cardio da solo. Come gli altri timer il
// tempo deriva dall'orologio: cambiare schermata o chiudere l'app non lo ferma.
import { useEffect, useRef, useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { setTimerSession } from "../lib/timerStore.js";
import { sbloccaAudio, beep } from "../lib/suonoTimer.js";
import { eAfterburner, posizione, saltaTappa, finisciQui, risultatoTappe, testoRiposo, nomeMezzo, minuti } from "../lib/afterburner.js";
import { ProfiloAfterburner } from "./Afterburner.jsx";
import { tabularNums, ui } from "../lib/tokens.js";

const fmt = s => { const n = Math.max(0, Math.ceil(s)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`; };
const vibra = p => { try { navigator.vibrate?.(p); } catch { /* facoltativa */ } };
const tasto = (sfondo, colore) => ({ flex: 1, minHeight: 52, border: "none", borderRadius: 12, background: sfondo, color: colore, fontSize: 16, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" });

export function TimerTappe({ session }) {
  const { sessions, salvaCardioEsercizio, setView, setTimerDkey, setSelectedDay } = useAppContext();
  const { tappe, startTs, pausedAt, piano, dkey, ei, esito } = session;
  const [, setTick] = useState(0);
  const t = pausedAt != null ? pausedAt : (Date.now() - startTs) / 1000;
  const { i, resta, finito } = posizione(tappe, t);
  const inPausa = pausedAt != null && !finito;
  const corre = !inPausa && !finito;

  useEffect(() => {
    if (!corre) return;
    const batti = () => setTick(x => x + 1);
    const id = setInterval(batti, 200);
    document.addEventListener("visibilitychange", batti);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", batti); };
  }, [corre]);

  // Schermo acceso: con il telefono bloccato i segnali non suonerebbero.
  useEffect(() => {
    if (!corre) return;
    let blocco = null, chiuso = false;
    const chiedi = async () => {
      try {
        if (document.visibilityState !== "visible" || !navigator.wakeLock) return;
        const b = await navigator.wakeLock.request("screen");
        if (chiuso) b.release(); else blocco = b;
      } catch { /* batteria scarica o non supportato: si va avanti lo stesso */ }
    };
    chiedi();
    document.addEventListener("visibilitychange", chiedi);
    return () => { chiuso = true; document.removeEventListener("visibilitychange", chiedi); blocco?.release?.().catch?.(() => {}); };
  }, [corre]);

  // Segnali: tre colpi prima del cambio, uno lungo al cambio
  const prima = useRef(i);
  const avviso = useRef(null);
  const restaSec = Math.ceil(resta);
  useEffect(() => {
    if (i !== prima.current) {
      prima.current = i;
      if (finito) { beep(440, 600); vibra([200, 100, 200, 100, 400]); }
      else if (tappe[i]?.tipo === "riposo") { beep(660, 350); vibra(200); }
      else { beep(880, 450); vibra([300, 100, 300]); }
      return;
    }
    if (corre && restaSec <= 3 && restaSec > 0 && avviso.current !== `${i}:${restaSec}`) {
      avviso.current = `${i}:${restaSec}`;
      beep(1100, 120);
    }
  }, [i, restaSec, corre, finito, tappe]);

  // Alla fine si registra da solo, una volta. L'esercizio può essere stato spostato.
  useEffect(() => {
    if (!finito || esito) return;
    const lista = sessions?.[dkey]?.sessione || [];
    const dove = eAfterburner(lista[ei]) ? ei : lista.findIndex(eAfterburner);
    const { sec, sprint } = risultatoTappe(tappe);
    const ok = dove >= 0 && salvaCardioEsercizio(dkey, dove, {
      tipo: piano.tipo, durataMin: Math.floor(sec / 60), durataSec: sec % 60, intensita: "facile", distanzaKm: "", nota: "", sprint,
    });
    setTimerSession(s => (s ? { ...s, esito: ok ? "salvato" : "no" } : s));
  }, [finito, esito, sessions, dkey, ei, tappe, piano, salvaCardioEsercizio]);

  const alDiario = () => { setTimerSession(null); setTimerDkey(null); setSelectedDay?.(dkey); setView("calendar"); };
  const adesso = () => (Date.now() - startTs) / 1000;
  const pausa = () => setTimerSession(s => ({ ...s, pausedAt: adesso() }));
  const riprendi = () => { setTimerSession(s => ({ ...s, startTs: Date.now() - s.pausedAt * 1000, pausedAt: null })); sbloccaAudio(); };
  const salta = () => {
    if (i < 0) setTimerSession(s => ({ ...s, startTs: Date.now() }));
    else setTimerSession(s => ({ ...s, tappe: saltaTappa(s.tappe, adesso()) }));
  };

  const scatola = { background: ui.card, borderRadius: 24, padding: "24px 20px 20px", textAlign: "center" };

  if (finito) {
    const r = risultatoTappe(tappe);
    return (
      <div style={scatola}>
        <h1 style={{ margin: 0, fontSize: 25, fontWeight: 700, letterSpacing: "-0.02em", color: ui.t1 }}>Afterburner finito</h1>
        <p style={{ margin: "10px 0 24px", fontSize: 16, lineHeight: 1.5, color: ui.t2 }}>
          {nomeMezzo(piano.tipo)}, {r.sec >= 60 ? `${minuti(r.sec)} min` : `${r.sec} s`}{r.sprint ? ` e ${r.sprint.n} sprint da ${r.sprint.sec} s` : ""}.
          {esito === "salvato" && " È già nel diario."}
          {esito === "no" && " Non l'ho potuto registrare: Afterburner non è più in quel giorno."}
        </p>
        <button onClick={alDiario} style={{ ...tasto("#2DD4BF", "#04211E"), width: "100%", fontWeight: 700 }}>Vai al diario</button>
      </div>
    );
  }

  const tappa = tappe[i], poi = tappe[i + 1];
  const nSprint = tappe.filter(x => x.tipo === "sprint").length;
  const titolo = i < 0 ? "Preparati" : tappa.tipo === "zona2" ? "Zona 2" : tappa.tipo === "sprint" ? `Sprint ${tappa.n} di ${nSprint}` : "Riposo";
  const colore = i >= 0 && tappa.tipo !== "sprint" ? "#2DD4BF" : "#F5A268";
  const dopo = i < 0 ? `Si parte con la Zona 2, ${nomeMezzo(piano.tipo).toLowerCase()}`
    : !poi ? "È l'ultimo" : poi.tipo === "riposo" ? `Poi ${testoRiposo(poi.sec)} di riposo` : `Poi sprint da ${poi.sec} s`;
  const cifre = fmt(resta);

  return (
    <div style={scatola}>
      <div style={{ fontSize: 15, color: ui.t2 }}>Afterburner</div>
      <h1 style={{ margin: "16px 0 0", fontSize: 24, fontWeight: 700, color: colore }}>{titolo}</h1>
      <div role="timer" style={{ fontSize: cifre.length > 5 ? "min(24vw, 96px)" : "min(29vw, 118px)", lineHeight: 1.15, fontWeight: 700, letterSpacing: "-0.05em", color: inPausa ? ui.t2 : ui.t1, ...tabularNums }}>{cifre}</div>
      <div style={{ marginTop: 4, marginBottom: 32, fontSize: 16, color: ui.t2 }}>{inPausa ? "In pausa" : dopo}</div>
      <ProfiloAfterburner tappe={tappe} attiva={i} altezza={44} />
      <div style={{ display: "flex", gap: 8, marginTop: 26 }}>
        {inPausa
          ? <button onClick={riprendi} style={{ ...tasto("#2DD4BF", "#04211E"), fontWeight: 700 }}>Riprendi</button>
          : <button onClick={pausa} style={tasto("#24262B", ui.t1)}>Pausa</button>}
        {!inPausa && <button onClick={salta} style={tasto("#24262B", ui.t1)}>{tappa?.tipo === "zona2" && poi ? "Passa agli sprint" : "Salta"}</button>}
      </div>
      {inPausa && (
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          {i >= 0 && <button onClick={() => setTimerSession(s => ({ ...s, tappe: finisciQui(s.tappe, s.pausedAt) }))} style={tasto("#24262B", ui.t1)}>Finisci qui e salva</button>}
          <button onClick={() => { setTimerSession(null); setView("calendar"); }} style={tasto("transparent", ui.red)}>Esci senza salvare</button>
        </div>
      )}
    </div>
  );
}
