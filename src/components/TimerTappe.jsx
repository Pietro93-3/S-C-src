// ─── CRONOMETRO A TAPPE ───────────────────────────────────────────────────────
// Per l'Afterburner: Zona 2, sprint, riposo, sprint… Conta alla rovescia, avvisa a
// ogni cambio e alla fine registra il cardio da solo. Come gli altri timer il
// tempo deriva dall'orologio: cambiare schermata o chiudere l'app non lo ferma.
import { useEffect } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { setTimerSession } from "../lib/timerStore.js";
import { eAfterburner, finisciQui, risultatoTappe, testoRiposo, fraseSprint, testoPause, nomeMezzo, minuti } from "../lib/afterburner.js";
import { useCronometroTappe, tasto, fmtTappa } from "./useCronometroTappe.js";
import { BattitiAFine } from "./Battiti.jsx";
import { ProfiloAfterburner } from "./Afterburner.jsx";
import { su, useSchermoFase } from "./SchermoFase.jsx";
import { schermoPieno } from "../lib/preferenze.js";
import { tabularNums, ui } from "../lib/tokens.js";

export function TimerTappe({ session }) {
  const { sessions, salvaCardioEsercizio, setView, setTimerDkey, setSelectedDay } = useAppContext();
  const { tappe, piano, dkey, ei, esito } = session;
  const { i, resta, finito, inPausa, pausa, riprendi, salta, allunga } = useCronometroTappe(session, { eventi: { riposo: "riposo" } });
  const largo = schermoPieno();
  const pieno = useSchermoFase(finito || inPausa ? null : i < 0 ? "preparati" : { sprint: "sforzo", riposo: "riposo" }[tappe[i].tipo]);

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

  const scatola = { background: ui.card, borderRadius: 24, padding: "24px 20px 20px", textAlign: "center" };

  if (finito) {
    const r = risultatoTappe(tappe), lista = sessions?.[dkey]?.sessione || [];
    const dove = eAfterburner(lista[ei]) ? ei : lista.findIndex(eAfterburner);
    return (
      <div style={scatola}>
        <h1 style={{ margin: 0, fontSize: 26, fontWeight: 700, letterSpacing: "-0.02em", color: ui.t1 }}>Afterburner finito</h1>
        <p style={{ margin: "10px 0 24px", fontSize: 15, lineHeight: 1.5, color: ui.t2 }}>
          {nomeMezzo(piano.tipo)}, {r.sec >= 60 ? `${minuti(r.sec)} min` : `${r.sec} s`}{r.sprint ? ` e ${fraseSprint(r.sprint)}${testoPause(r.sprint) ? `, ${testoPause(r.sprint)}` : ""}` : ""}.
          {esito === "salvato" && " È già nel diario."}
          {esito === "no" && " Non l'ho potuto registrare: Afterburner non è più in quel giorno."}
        </p>
        {esito === "salvato" && dove >= 0 && <BattitiAFine dkey={dkey} ei={dove} nome="Battiti medi in Zona 2" />}
        <button onClick={alDiario} style={{ ...tasto("#CFEF32", "#1A1A00"), width: "100%", fontWeight: 700 }}>Vai al diario</button>
      </div>
    );
  }

  const tappa = tappe[i], poi = tappe[i + 1];
  const nSprint = tappe.filter(x => x.tipo === "sprint").length;
  const titolo = i < 0 ? "Preparati" : tappa.tipo === "zona2" ? "Zona 2" : tappa.tipo === "sprint" ? `Sprint ${tappa.n} di ${nSprint}` : "Riposo";
  const colore = i >= 0 && tappa.tipo !== "sprint" ? "#CFEF32" : "#F5A268";
  const dopo = i < 0 ? `Si parte con la Zona 2, ${nomeMezzo(piano.tipo).toLowerCase()}`
    : !poi ? "È l'ultimo" : poi.tipo === "riposo" ? `Poi ${testoRiposo(poi.sec)} di riposo` : `Poi sprint da ${poi.sec} s`;
  const cifre = fmtTappa(resta);

  return (
    <div style={{ ...scatola, ...(largo ? { background: "transparent", padding: "10px 6px 20px" } : null) }}>
      <div style={{ fontSize: 15, color: su(ui.t2) }}>Afterburner</div>
      <h1 style={{ margin: "16px 0 0", fontSize: 26, fontWeight: 700, color: su(colore) }}>{titolo}</h1>
      <div role="timer" style={{ fontSize: cifre.length > 5 ? "min(24vw, 96px)" : largo ? "min(35vw, 150px)" : "min(29vw, 118px)", lineHeight: 1.15, fontWeight: 700, letterSpacing: "-0.05em", color: su(inPausa ? ui.t2 : ui.t1), ...tabularNums }}>{cifre}</div>
      <div style={{ marginTop: 4, marginBottom: 32, fontSize: largo ? 17 : 15, color: su(ui.t2) }}>{inPausa ? "In pausa" : dopo}</div>
      <div style={largo ? { background: ui.card, borderRadius: 14, padding: "16px 14px" } : null}><ProfiloAfterburner tappe={tappe} attiva={i} altezza={44} /></div>
      <div style={{ display: "flex", gap: 8, marginTop: 26 }}>
        {inPausa
          ? <button onClick={riprendi} style={{ ...tasto("#CFEF32", "#1A1A00"), fontWeight: 700 }}>Riprendi</button>
          : <button onClick={pausa} style={tasto("#24262B", ui.t1)}>Pausa</button>}
        {!inPausa && tappa?.tipo === "riposo" && <button onClick={() => allunga(30)} style={tasto("#24262B", ui.t1)}>+30 s</button>}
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
