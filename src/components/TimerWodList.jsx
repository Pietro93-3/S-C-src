// ─── TIMERWODLIST ─────────────────────────────────────────────────────────
// Card nel diario per i workout a timer (AMRAP/EMOM/...) salvati dal timer.
// Stessa struttura visiva di CardioList.
import { testoEn } from "../lib/nomiEsercizi.js";
import { useMemo } from "react";
import { recordCircuiti } from "../lib/recordCardio.js";
import { RigaRecord } from "./RigaRecord.jsx";
import { useAppContext } from "../store/AppContext.jsx";
import { IconTimer, IconTrash } from "./icons.jsx";
import { ui } from "../lib/tokens.js";

export function TimerWodList({ dkey }) {
  const { timerWodLog, removeTimerWod, conAnnulla, sessions } = useAppContext();

  // Il risultato di un circuito in programma si vede già nella sua scheda
  const inScheda = new Set((sessions?.[dkey]?.sessione || []).map(ex => ex.condData?.condId));
  const list = (timerWodLog?.[dkey] || []).filter(w => !(w.cond?.id && inScheda.has(w.cond.id)));
  const record = useMemo(() => recordCircuiti(timerWodLog, dkey), [timerWodLog, dkey]);
  if (!list.length) return null;
  return (
    <div style={{ marginBottom: 12 }}>
      {list.map(w => {
        const col = ui.accent;
        return (
          <div key={w.id} style={{ background: "#141416", borderRadius: 12, padding: "12px 14px", border: "1px solid #2A2A2E", marginBottom: 8, display: "flex", alignItems: "center", gap: 12 }}>
            <IconTimer size={20} color={col} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span style={{ color: "#F2F3F5", fontSize: 15, fontWeight: 700 }}>{w.cond?.nome ? testoEn(w.cond.nome) : w.sub}</span>
                {w.risultato && (
                  <span style={{ background: col, color: "#0A0A0B", borderRadius: 4, padding: "1px 7px", fontSize: 13, fontWeight: 700 }}>{w.risultato}</span>
                )}
              </div>
              <RigaRecord testo={record[w.id]} />
              {w.esercizi?.length > 0 && (
                <div style={{ color: "#A3A9B1", fontSize: 13, marginTop: 2 }}>
                  {w.esercizi.map(e => `${e.reps ? `${e.reps} ` : ""}${testoEn(e.nome)}`).join(" · ")}
                </div>
              )}
            </div>
            <button onClick={() => conAnnulla("Risultato tolto", dkey, () => removeTimerWod(dkey, w.id))} aria-label="Rimuovi workout" className="tocco"
              style={{ background: "transparent", border: "none", color: "#8B9199", cursor: "pointer", padding: 6 }}>
              <IconTrash size={17} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
