// ─── CARDIO DEL CIRCUITO ──────────────────────────────────────────────────────
// Dentro la card di un circuito: registra il lavoro come allenamento
// cardiovascolare, col mezzo che si è usato. Il modulo è quello dell'aerobica.
import { useMemo } from "react";
import { recordAttivita } from "../lib/recordCardio.js";
import { RigaRecord } from "./RigaRecord.jsx";
import { useAppContext } from "../store/AppContext.jsx";
import { CARDIO_TYPES, CARDIO_INTENSITIES } from "../data/cardio.js";
import { bozzaCardio, tipoCardio } from "../lib/cardioCircuito.js";
import { oggiChiave } from "../lib/dateKeys.js";
import { fmtClock } from "../lib/runningStats.js";
import { cardioIconMap, IconTrash } from "./icons.jsx";
import { RunningAnalysis } from "./RunningAnalysis.jsx";
import { TrattiSegnati } from "./TrattiSegnati.jsx";
import { TAP_MIN } from "../lib/tokens.js";

const LIME = "#CFEF32";

export function CardioCircuito({ ex, dkey, ei }) {
  const { sessions, cardioLog, timerWodLog, removeTimerWod, setCardioDraft, setCardioModal, salvaCardioEsercizio, conAnnulla } = useAppContext();
  const ultimo = (timerWodLog?.[dkey] || []).filter(e => e.cond?.id && e.cond.id === ex.condData?.condId).at(-1);
  const apri = () => { setCardioDraft(bozzaCardio(ex, sessions, ultimo?.durataSec)); setCardioModal({ dkey, ei }); };
  const rd = ex.runData;
  // Di un cardio a fasi il risultato È questo: togliendolo se ne va anche dallo storico
  const togli = () => conAnnulla("Cardio tolto", dkey, () => {
    salvaCardioEsercizio(dkey, ei, null);
    if (ultimo?.mode === "fasi") removeTimerWod(dkey, ultimo.id);
  });
  const record = useMemo(() => (ex.runData?.km > 0 ? recordAttivita(cardioLog, sessions, dkey)[`ex-${ei}`] : null), [ex, cardioLog, sessions, dkey, ei]);

  if (!rd?.sec) {
    // Un giorno che deve arrivare si programma, non si registra
    if (dkey > oggiChiave()) return null;
    return (
      <button onClick={apri}
        style={{ flex: "1 1 110px", marginTop: 12, padding: "0 4px", width: "100%", minHeight: TAP_MIN, background: "rgba(207,239,50,0.14)", border: `1px solid ${LIME}80`, borderRadius: 10, color: LIME, fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
        {ex.previsto ? "Com'è andata?" : "Registra cardio"}
      </button>
    );
  }

  const tipo = CARDIO_TYPES.find(t => t.id === tipoCardio(rd)) || { label: rd.tipo, icon: "activity" };
  const intensita = CARDIO_INTENSITIES.find(i => i.id === rd.intensita);
  const Ic = cardioIconMap[tipo.icon];
  const dettagli = [
    rd.sec % 60 ? fmtClock(rd.sec) : `${rd.sec / 60} min`,
    rd.km > 0 && `${String(rd.km).replace(".", ",")} km`,
    rd.dislivello > 0 && `${rd.dislivello} m di dislivello`,
    rd.luogo,
    rd.bpm > 0 && `${rd.bpm} battiti`,
    rd.nota,
  ].filter(Boolean).join(" · ");
  return (
    <div style={{ flex: "1 0 100%", minWidth: 0 }}>
      <div style={{ marginTop: 2, display: "flex", alignItems: "center", background: "rgba(207,239,50,0.10)", borderRadius: 10 }}>
        <button onClick={apri} aria-label={`Modifica cardio: ${tipo.label}`}
          style={{ flex: 1, minWidth: 0, minHeight: 44, display: "flex", alignItems: "center", gap: 12, padding: "4px 0 4px 12px", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
          {Ic && <Ic size={20} color={LIME} />}
          <span style={{ minWidth: 0 }}>
            <span style={{ display: "block", fontSize: 15, fontWeight: 700, color: "#F2F3F5" }}>
              {tipo.label}{intensita && <span style={{ color: intensita.color, fontWeight: 600 }}> · {intensita.label}</span>}
            </span>
            <span style={{ display: "block", fontSize: 13, color: "#A3A9B1", marginTop: 2 }}>{dettagli}</span>
            <RigaRecord testo={record} />
          </span>
        </button>
        <button onClick={togli} aria-label={ex.previsto ? "Segna come da fare" : "Rimuovi cardio dal circuito"}
          style={{ width: TAP_MIN, height: TAP_MIN, background: "transparent", border: "none", color: "#A3A9B1", cursor: "pointer", flexShrink: 0 }}>
          <IconTrash size={17} />
        </button>
      </div>
      <TrattiSegnati tratti={rd.tratti} mezzo={tipoCardio(rd)} />
      {tipoCardio(rd) === "corsa" && rd.km > 0 && <RunningAnalysis km={rd.km} totalSec={rd.sec} cbi={ex.condData?.categoria !== "cai"} />}
    </div>
  );
}
