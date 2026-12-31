// ─── CRONOMETRO DI UN CARDIO A FASI ───────────────────────────────────────────
// Riscaldamento, veloce, lento… Avvisa a ogni cambio e alla fine si registra da
// solo nel diario, coi minuti fatti davvero.
import { useEffect } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { getTimerSession, setTimerSession } from "../lib/timerStore.js";
import { finisciQui } from "../lib/afterburner.js";
import { nomeMezzo, nomeFase, riassuntoFasi, testoDurata, testoMetri, testoMisura, trattiSegnati, kmFatti } from "../lib/fasi.js";
import { bozzaCardio } from "../lib/cardioCircuito.js";
import { CARDIO_TYPES } from "../data/cardio.js";
import { useCronometroTappe, tasto, fmtTappa } from "./useCronometroTappe.js";
import { BattitiAFine } from "./Battiti.jsx";
import { ProfiloFasi } from "./FormFasi.jsx";
import { TrattiSegnati } from "./TrattiSegnati.jsx";
import { su, useSchermoFase } from "./SchermoFase.jsx";
import { schermoPieno } from "../lib/preferenze.js";
import { tabularNums, ui } from "../lib/tokens.js";

const EVENTI = { forte: "veloce", medio: "medio", lento: "lento", fermo: "riposo", defaticamento: "lento" };
const RIPENSARCI = 10;   // secondi per annullare un "Fatto" toccato per sbaglio

export function TimerFasi({ session }) {
  const { sessions, logTimerWod, setView, setTimerDkey, setSelectedDay, setCardioDraft, setCardioModal } = useAppContext();
  const { tappe, dkey, cond, esito, pausedAt } = session;
  const { i, inFase, resta, finito, inPausa, pausa, riprendi, salta, segna, riapri, allunga } = useCronometroTappe(session, { eventi: EVENTI });
  const largo = schermoPieno();
  const pieno = useSchermoFase(finito || inPausa ? null : i < 0 ? "preparati" : { forte: "sforzo", medio: "lavoro", lento: "riposo", fermo: "riposo" }[tappe[i].tipo]);
  const { timer, ...suo } = cond;   // il catalogo porta le fasi in `timer`, che nel diario non serve
  const cfg = (cond.mio?.timer || timer).cfg;
  const fatti = Math.round(tappe.reduce((s, x) => s + (x.sec || 0), 0));
  const tratti = trattiSegnati(tappe);
  const conDistanza = CARDIO_TYPES.find(t => t.id === cfg.mezzo)?.hasDist;
  const km = finito && conDistanza ? kmFatti(tappe) : null;

  useEffect(() => {
    if (!finito || esito || getTimerSession()?.esito) return;
    logTimerWod(dkey, { mode: "fasi", sub: riassuntoFasi(cfg), esercizi: null, risultato: testoDurata(fatti), giri: [], cond: suo, durataSec: fatti, km, tratti: trattiSegnati(tappe) });
    setTimerSession(s => (s ? { ...s, esito: "salvato" } : s));
  }, [finito, esito, dkey, cond, cfg, fatti, km, tappe, logTimerWod]); // eslint-disable-line react-hooks/exhaustive-deps

  const alDiario = () => { setTimerSession(null); setTimerDkey(null); setSelectedDay?.(dkey); setView("calendar"); };
  const scatola = { background: ui.card, borderRadius: 24, padding: "24px 20px 20px", textAlign: "center" };

  if (finito) {
    const lista = sessions?.[dkey]?.sessione || [];
    const ei = lista.findLastIndex(ex => ex.condData?.condId === cond.id && ex.runData?.sec);
    const conKm = conDistanza && !km && ei >= 0;
    return (
      <div style={scatola}>
        <h1 style={{ margin: 0, fontSize: 26, fontWeight: 700, letterSpacing: "-0.02em", color: ui.t1, overflowWrap: "anywhere" }}>Finito: {cond.nome}</h1>
        <p style={{ margin: "10px 0 24px", fontSize: 15, lineHeight: 1.5, color: ui.t2 }}>{nomeMezzo(cfg.mezzo)}, {km ? `${testoMetri(km * 1000)} in ` : ""}{testoDurata(fatti)}. È già nel diario.</p>
        <TrattiSegnati tratti={tratti} mezzo={cfg.mezzo} sotto={24} />
        {esito === "salvato" && ei >= 0 && <BattitiAFine dkey={dkey} ei={ei} />}
        <button onClick={alDiario} style={{ ...tasto(ui.accent, "#1A1A00"), width: "100%", fontWeight: 700 }}>Vai al diario</button>
        {conKm && (
          <button onClick={() => { setCardioDraft(bozzaCardio(lista[ei], sessions)); setCardioModal({ dkey, ei }); alDiario(); }}
            style={{ ...tasto("#24262B", ui.t1), width: "100%", marginTop: 8 }}>Aggiungi i chilometri</button>
        )}
      </div>
    );
  }

  const tappa = tappe[i], poi = tappe[i + 1];
  const nome = t => (t.tot > 1 ? `${nomeFase(t)} ${t.n} di ${t.tot}` : nomeFase(t));
  const misura = t => (t.sec == null && !t.m ? "finché non tocchi Fatto" : testoMisura(t));
  const libera = i >= 0 && tappa.sec == null;
  const prima = tappe[i - 1];
  const forte = tappa?.tipo === "forte";
  const cifre = fmtTappa(libera ? Math.floor(inFase) : resta);
  return (
    <div style={{ ...scatola, ...(largo ? { background: "transparent", padding: "10px 6px 20px" } : null) }}>
      <div style={{ fontSize: 15, color: su(ui.t2), overflowWrap: "anywhere" }}>{cond.nome}</div>
      <h1 style={{ margin: "16px 0 0", fontSize: 26, fontWeight: 700, color: su(i < 0 || forte ? "#F5A268" : ui.accent) }}>{i < 0 ? "Preparati" : nome(tappa)}</h1>
      {libera && tappa.m && <div style={{ marginTop: 4, fontSize: 20, fontWeight: 650, color: su(ui.t1), ...tabularNums }}>{testoMetri(tappa.m)}</div>}
      <div role="timer" style={{ fontSize: cifre.length > 5 ? "min(24vw, 96px)" : largo ? "min(35vw, 150px)" : "min(29vw, 118px)", lineHeight: 1.15, fontWeight: 700, letterSpacing: "-0.05em", color: su(inPausa ? ui.t2 : ui.t1), ...tabularNums }}>{cifre}</div>
      <div style={{ marginTop: 4, marginBottom: 32, fontSize: largo ? 17 : 15, color: su(ui.t2) }}>
        {inPausa ? "In pausa" : i < 0 ? `Si parte: ${nome(tappe[0]).toLowerCase()}, ${misura(tappe[0])}` : poi ? `Poi ${nome(poi).toLowerCase()}, ${misura(poi)}` : "È l'ultima fase"}
      </div>
      <div style={largo ? { background: ui.card, borderRadius: 14, padding: "16px 14px" } : null}><ProfiloFasi tappe={tappe} mezzo={cfg.mezzo} attiva={i} altezza={48} /></div>
      {tratti.length > 0 && <div style={{ marginTop: 14, fontSize: 13, lineHeight: 1.5, color: su(ui.t2), ...tabularNums }}>Segnati: {tratti.slice(-6).map(x => testoDurata(x.sec)).join(" · ")}</div>}
      {/* Il primo secondo non conta: un doppio tocco chiuderebbe anche la fase dopo */}
      {libera && !inPausa && <button onClick={() => { if (inFase >= 1) segna(); }} style={{ ...tasto(pieno ? ui.card : ui.accent, pieno ? ui.t1 : "#1A1A00"), width: "100%", minHeight: 76, marginTop: 26, fontSize: 20, fontWeight: 700 }}>Fatto</button>}
      {prima?.fatta && !inPausa && inFase < RIPENSARCI && <button onClick={riapri} style={{ ...tasto("transparent", su(ui.t2)), width: "100%", minHeight: 44, marginTop: 8, fontSize: 13 }}>Annulla l'ultimo Fatto</button>}
      <div style={{ display: "flex", gap: 8, marginTop: libera && !inPausa ? 8 : 26 }}>
        {inPausa
          ? <button onClick={riprendi} style={{ ...tasto(ui.accent, "#1A1A00"), fontWeight: 700 }}>Riprendi</button>
          : <button onClick={pausa} style={tasto("#24262B", ui.t1)}>Pausa</button>}
        {!inPausa && !libera && ["fermo", "lento"].includes(tappa?.tipo) && <button onClick={() => allunga(30)} style={tasto("#24262B", ui.t1)}>+30 s</button>}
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
