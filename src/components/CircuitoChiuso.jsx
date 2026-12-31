// ─── UN CIRCUITO FATTO, CHIUSO ────────────────────────────────────────────────
// Finito il lavoro, di un finisher o di un circuito resta il risultato: giri, dosi e
// descrizione tornano con un tocco.
import { useMemo } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { ui, tabularNums } from "../lib/tokens.js";
import { CARDIO_TYPES, CARDIO_INTENSITIES } from "../data/cardio.js";
import { eAfterburner, testoSprint } from "../lib/afterburner.js";
import { eFinisher, leggiFinisher, totaliFinisher } from "../lib/finisher.js";
import { tipoCardio } from "../lib/cardioCircuito.js";
import { recordCircuiti, valoreRisultato, testoValore } from "../lib/recordCardio.js";
import { fmtClock } from "../lib/runningStats.js";
import { oggiChiave } from "../lib/dateKeys.js";
import { IconChevron } from "./icons.jsx";

const quantiGiri = n => `${n} ${n === 1 ? "giro" : "giri"}`;

export function etichettaRisultato(r) {
  const v = valoreRisultato(r);
  if (!v) return r.mode === "fasi" ? r.risultato : "Fatto"; // EMOM e Tabata: finiti, senza un numero
  const giri = r.mode === "fortime" ? (r.giri || []).filter(g => g.completo).length : 0;
  return `${testoValore(v)}${giri ? ` · ${quantiGiri(giri)}` : ""}`;
}

// Oggi un finisher segnato a mano è finito solo ai giri minimi: a metà lavoro, tornando
// dal timer o da un'altra sezione, deve restare aperto.
export function circuitoFinito(ex, dkey) {
  if (!ex?.condData) return false;
  if (ex.fatto || ex.runData?.sec > 0) return true;
  const fatti = eFinisher(ex) ? ex.finisher?.fatti || 0 : 0;
  return fatti > 0 && (dkey < oggiChiave() || fatti >= (leggiFinisher(ex.condData)?.giriMin || 1));
}

export function CircuitoChiuso({ ex, dkey, onApri }) {
  const { timerWodLog } = useAppContext();
  const r = (timerWodLog?.[dkey] || []).filter(e => e?.cond?.id && e.cond.id === ex.condData.condId && e.mode !== "fasi").at(-1);
  const record = useMemo(() => (r ? recordCircuiti(timerWodLog, dkey)[r.id] : null), [timerWodLog, dkey, r]);
  const rd = ex.runData?.sec > 0 ? ex.runData : null;
  const durata = rd && (rd.sec % 60 ? fmtClock(rd.sec) : `${rd.sec / 60} min`);
  const fatti = ex.finisher?.fatti || 0;
  const forte = r ? etichettaRisultato(r) : durata || (fatti ? quantiGiri(fatti) : "Fatto");
  const intensita = rd && CARDIO_INTENSITIES.find(i => i.id === rd.intensita)?.label.toLowerCase();
  const resto = [
    r && durata,
    rd && [CARDIO_TYPES.find(t => t.id === tipoCardio(rd))?.label || rd.tipo, !eAfterburner(ex) && intensita].filter(Boolean).join(" "),
    eAfterburner(ex) && rd?.sprint?.n > 0 && testoSprint(rd.sprint),
    rd?.km > 0 && `${String(rd.km).replace(".", ",")} km`,
    rd?.bpm > 0 && `${rd.bpm} battiti`,
    fatti > 0 && `${totaliFinisher(ex).serie} serie`,
  ].filter(Boolean).join(" · ");
  return (
    <button onClick={onApri} aria-label={`Apri la scheda: ${forte}`}
      style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", minHeight: 40, marginTop: -8, padding: "0 12px 6px", background: "transparent", border: "none", textAlign: "left", cursor: "pointer", fontFamily: "inherit", fontSize: 13, lineHeight: 1.4, color: ui.t2, ...tabularNums }}>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ color: ui.green, fontSize: 15, fontWeight: 700 }}>{forte}</span>
        {record && <span role="note" aria-label={`Nuovo record: ${record}`} style={{ color: ui.accent, fontWeight: 700 }}> ★ {record.replace(/^[^,]*, /, "")}</span>}
        {resto && ` · ${resto}`}
      </span>
      <IconChevron size={13} />
    </button>
  );
}
