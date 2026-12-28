// Il motore comune ai cronometri a tappe (Afterburner e cardio a fasi): tempo,
// avvisi a ogni cambio, pausa e salto. `eventi`: { tipo di fase: evento da segnalare }, "via" se manca.
import { useEffect, useRef, useState } from "react";
import { setTimerSession } from "../lib/timerStore.js";
import { fraseFase } from "../lib/voceGuida.js";
import { sbloccaAudio, segnala, dici } from "../lib/suonoTimer.js";
import { posizione, saltaTappa, segnaTappa, riapriTappa, allungaTappa } from "../lib/afterburner.js";
import { useSchermoAcceso } from "./useSchermoAcceso.js";

export const fmtTappa = s => { const n = Math.max(0, Math.ceil(s)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`; };
const vibra = p => { try { navigator.vibrate?.(p); } catch { /* facoltativa */ } };
export const tasto = (sfondo, colore) => ({ flex: 1, minHeight: 52, border: "none", borderRadius: 12, background: sfondo, color: colore, fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" });

export function useCronometroTappe({ tappe, startTs, pausedAt }, { eventi }) {
  const [, setTick] = useState(0);
  const t = pausedAt != null ? pausedAt : (Date.now() - startTs) / 1000;
  const { i, inFase, resta, finito } = posizione(tappe, t);
  const inPausa = pausedAt != null && !finito;
  const corre = !inPausa && !finito;

  useEffect(() => {
    if (!corre) return;
    const batti = () => setTick(x => x + 1);
    const id = setInterval(batti, 200);
    document.addEventListener("visibilitychange", batti);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", batti); };
  }, [corre]);

  useSchermoAcceso(corre);

  // Segnali: tre colpi prima del cambio, uno lungo al cambio
  const prima = useRef(i);
  const avviso = useRef(null);
  const restaSec = Math.ceil(resta);
  useEffect(() => {
    if (i !== prima.current) {
      prima.current = i;
      if (finito) { segnala("fine"); vibra([200, 100, 200, 100, 400]); }
      else {
        const evento = eventi[tappe[i]?.tipo] || "via";
        segnala(evento);
        dici(fraseFase(tappe, i));
        vibra(evento === "riposo" || evento === "lento" ? 200 : [300, 100, 300]);
      }
      return;
    }
    if (corre && restaSec <= 3 && restaSec > 0 && avviso.current !== `${i}:${restaSec}`) {
      avviso.current = `${i}:${restaSec}`;
      segnala("conta", restaSec);
    }
  }, [i, restaSec, corre, finito, tappe]); // eslint-disable-line react-hooks/exhaustive-deps

  const adesso = () => (Date.now() - startTs) / 1000;
  const pausa = () => setTimerSession(s => ({ ...s, pausedAt: adesso() }));
  const riprendi = () => { setTimerSession(s => ({ ...s, startTs: Date.now() - s.pausedAt * 1000, pausedAt: null })); sbloccaAudio(); };
  const salta = () => {
    if (i < 0) setTimerSession(s => ({ ...s, startTs: Date.now() }));
    else setTimerSession(s => ({ ...s, tappe: saltaTappa(s.tappe, adesso()) }));
  };
  // Le tappe a metri o a tocco le chiude chi si allena
  const segna = () => setTimerSession(s => ({ ...s, tappe: segnaTappa(s.tappe, adesso()) }));
  const riapri = () => setTimerSession(s => ({ ...s, tappe: riapriTappa(s.tappe, adesso()) }));
  const allunga = sec => setTimerSession(s => ({ ...s, tappe: allungaTappa(s.tappe, adesso(), sec) }));
  return { i, inFase, resta, finito, inPausa, pausa, riprendi, salta, segna, riapri, allunga };
}
