// ─── CRONOMETRO DI UN CARDIO A FASI ───────────────────────────────────────────
// Riscaldamento, veloce, lento… Avvisa a ogni cambio e alla fine si registra da
// solo nel diario, coi minuti fatti davvero.
import { useEffect } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { getTimerSession, setTimerSession } from "../lib/timerStore.js";
import { finisciQui } from "../lib/afterburner.js";
import { nomeMezzo, riassuntoFasi, testoDurata } from "../lib/fasi.js";
import { bozzaCardio } from "../lib/cardioCircuito.js";
import { CARDIO_TYPES } from "../data/cardio.js";
import { useCronometroTappe, tasto, fmtTappa } from "./useCronometroTappe.js";
import { ProfiloFasi } from "./FormFasi.jsx";
import { tabularNums, ui } from "../lib/tokens.js";

const NOMI = { riscaldamento: "Riscaldamento", lento: "Lento", costante: "Ritmo costante", defaticamento: "Defaticamento" };

const EVENTI = { forte: "veloce", lento: "lento", defaticamento: "lento" };

export function TimerFasi({ session }) {
  const { sessions, logTimerWod, setView, setTimerDkey, setSelectedDay, setCardioDraft, setCardioModal } = useAppContext();
  const { tappe, dkey, cond, esito, pausedAt } = session;
  const { i, resta, finito, inPausa, pausa, riprendi, salta } = useCronometroTappe(session, { eventi: EVENTI });
  const cfg = cond.mio.timer.cfg;
  const fatti = Math.round(tappe.reduce((s, x) => s + x.sec, 0));

  useEffect(() => {
    if (!finito || esito || getTimerSession()?.esito) return;
    logTimerWod(dkey, { mode: "fasi", sub: riassuntoFasi(cfg), esercizi: null, risultato: testoDurata(fatti), giri: [], cond, durataSec: fatti });
    setTimerSession(s => (s ? { ...s, esito: "salvato" } : s));
  }, [finito, esito, dkey, cond, cfg, fatti, logTimerWod]);

  const alDiario = () => { setTimerSession(null); setTimerDkey(null); setSelectedDay?.(dkey); setView("calendar"); };
  const scatola = { background: ui.card, borderRadius: 24, padding: "24px 20px 20px", textAlign: "center" };

  if (finito) {
    const lista = sessions?.[dkey]?.sessione || [];
    const ei = lista.findLastIndex(ex => ex.condData?.condId === cond.id && ex.runData?.sec);
    const conKm = CARDIO_TYPES.find(t => t.id === cfg.mezzo)?.hasDist && ei >= 0;
    return (
      <div style={scatola}>
        <h1 style={{ margin: 0, fontSize: 26, fontWeight: 700, letterSpacing: "-0.02em", color: ui.t1, overflowWrap: "anywhere" }}>Finito: {cond.nome}</h1>
        <p style={{ margin: "10px 0 24px", fontSize: 15, lineHeight: 1.5, color: ui.t2 }}>{nomeMezzo(cfg.mezzo)}, {testoDurata(fatti)}. È già nel diario.</p>
        <button onClick={alDiario} style={{ ...tasto(ui.accent, "#1A1A00"), width: "100%", fontWeight: 700 }}>Vai al diario</button>
        {conKm && (
          <button onClick={() => { setCardioDraft(bozzaCardio(lista[ei], sessions)); setCardioModal({ dkey, ei }); alDiario(); }}
            style={{ ...tasto("#24262B", ui.t1), width: "100%", marginTop: 8 }}>Aggiungi i chilometri</button>
        )}
      </div>
    );
  }

  const tappa = tappe[i], poi = tappe[i + 1];
  const nome = t => (t.tipo === "forte" ? `Veloce ${t.n} di ${t.tot}` : NOMI[t.tipo]);
  const forte = tappa?.tipo === "forte";
  const cifre = fmtTappa(resta);
  return (
    <div style={scatola}>
      <div style={{ fontSize: 15, color: ui.t2, overflowWrap: "anywhere" }}>{cond.nome}</div>
      <h1 style={{ margin: "16px 0 0", fontSize: 26, fontWeight: 700, color: i < 0 || forte ? "#F5A268" : ui.accent }}>{i < 0 ? "Preparati" : nome(tappa)}</h1>
      <div role="timer" style={{ fontSize: cifre.length > 5 ? "min(24vw, 96px)" : "min(29vw, 118px)", lineHeight: 1.15, fontWeight: 700, letterSpacing: "-0.05em", color: inPausa ? ui.t2 : ui.t1, ...tabularNums }}>{cifre}</div>
      <div style={{ marginTop: 4, marginBottom: 32, fontSize: 15, color: ui.t2 }}>
        {inPausa ? "In pausa" : i < 0 ? `Si parte: ${nome(tappe[0]).toLowerCase()}, ${testoDurata(tappe[0].sec)}` : poi ? `Poi ${nome(poi).toLowerCase()}, ${testoDurata(poi.sec)}` : "È l'ultima fase"}
      </div>
      <ProfiloFasi tappe={tappe} attiva={i} altezza={48} />
      <div style={{ display: "flex", gap: 8, marginTop: 26 }}>
        {inPausa
          ? <button onClick={riprendi} style={{ ...tasto(ui.accent, "#1A1A00"), fontWeight: 700 }}>Riprendi</button>
          : <button onClick={pausa} style={tasto("#24262B", ui.t1)}>Pausa</button>}
        {!inPausa && <button onClick={salta} style={tasto("#24262B", ui.t1)}>Salta</button>}
      </div>
      {inPausa && (
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          {i >= 0 && <button onClick={() => setTimerSession(s => ({ ...s, tappe: finisciQui(s.tappe, pausedAt) }))} style={tasto("#24262B", ui.t1)}>Finisci qui e salva</button>}
          <button onClick={() => { setTimerSession(null); setView("calendar"); }} style={tasto("transparent", ui.red)}>Esci senza salvare</button>
        </div>
      )}
    </div>
  );
}
