// ─── ZULU DAY LOG ─────────────────────────────────────────────────────────────
// Sessione Zulu nel diario: prescrizione della settimana, kg modificabili per
// serie (per registrare il carico reale usato) e spunta di completamento.

import { nomeEn } from "../lib/nomiEsercizi.js";
import { useAppContext } from "../store/AppContext.jsx";
import { DayActions } from "./OperatorDayLog.jsx";

const TIPI_SCHEMA = ["zulu", "schema_fighter", "schema_gladiator"];

export function ZuluDayLog({ dkey }) {
  const { sessions, setSessions } = useAppContext();
  const sess = sessions?.[dkey];
  if (!sess || !TIPI_SCHEMA.includes(sess.tipoHybrid)) return null;

  const { settimana, sessLabel, versione, prescrizione, serieLabel, riferimenti = {}, sessione = [] } = sess;
  const isFlex = prescrizione?.serie_min != null;
  const protoLabel = sess.protoLabel || `Titano 4${versione && versione !== "standard" ? ` (${versione})` : ""}`;

  const patchSerie = (exIdx, setIdx, patch) => {
    setSessions(prev => {
      const s = prev[dkey];
      if (!s) return prev;
      const newSessione = s.sessione.map((ex, ei) =>
        ei !== exIdx ? ex : {
          ...ex,
          serie: ex.serie.map((sr, si) => si === setIdx ? { ...sr, ...patch } : sr),
        }
      );
      return { ...prev, [dkey]: { ...s, sessione: newSessione } };
    });
  };

  const toggleSet = (ei, si, curr) => patchSerie(ei, si, { eseguita: !curr });
  const setKg = (ei, si, val) => patchSerie(ei, si, { kg: val });

  const totEseguite = sessione.reduce((acc, ex) => acc + (ex.serie || []).filter(s => s.eseguita).length, 0);
  const totSerie    = sessione.reduce((acc, ex) => acc + (ex.serie || []).length, 0);

  const progLabel = `${serieLabel} × ${prescrizione?.reps} reps @ ${prescrizione?.perc}%`;

  return (
    <div>
      {/* Header */}
      <div style={{ background: "#141416", borderRadius: 12, padding: "14px 16px", marginBottom: 12 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: "#CFEF32", letterSpacing: 1, textTransform: "uppercase" }}>
          {protoLabel} · Settimana {settimana} · Sessione {sessLabel}
        </div>
        <div style={{ fontSize: 16, fontWeight: 800, color: "#fff", marginTop: 4 }}>{progLabel}</div>
        <div style={{ fontSize: 12, color: "#71717A", marginTop: 4 }}>
          Recupero 2'–5' · {totEseguite}/{totSerie} serie completate
        </div>
        {isFlex && (
          <div style={{ fontSize: 11, color: "#58A6FF", marginTop: 6, lineHeight: 1.5 }}>
            Serie flessibili: fai almeno {prescrizione?.serie_min}, fino a {prescrizione?.serie_max} se ti senti bene.
          </div>
        )}
      </div>

      {/* Esercizi */}
      {sessione.map((ex, ei) => {
        const tutteEseguite = (ex.serie || []).every(s => s.eseguita);
        const ref = riferimenti[ex.nome];
        return (
          <div key={ei} style={{ background: "#141416", borderRadius: 12, overflow: "clip", marginBottom: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "14px 16px 10px" }}>
              <div style={{ fontSize: 15, fontWeight: 800, color: tutteEseguite ? "#CFEF32" : "#fff", flex: 1 }}>
                {nomeEn(ex.nome)}
              </div>
              {ref ? (
                <div style={{ fontSize: 11, color: "#71717A", fontWeight: 600 }}>rif. {ref} kg</div>
              ) : (
                <div style={{ fontSize: 11, color: "#F0883E", fontWeight: 600 }}>nessun riferimento</div>
              )}
            </div>

            <div style={{ padding: "4px 16px 14px" }}>
              {(ex.serie || []).map((sr, si) => (
                <div key={sr._id || si} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
                  <button onClick={() => toggleSet(ei, si, sr.eseguita)}
                    style={{
                      width: 34, height: 34, borderRadius: "50%", flexShrink: 0,
                      border: `2px solid ${sr.eseguita ? "#CFEF32" : "#3A3A40"}`,
                      background: sr.eseguita ? "rgba(207,240,50,0.13)" : "transparent",
                      cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                      color: sr.eseguita ? "#CFEF32" : "#666", fontSize: 14, fontWeight: 900,
                    }}>
                    {sr.eseguita ? "✓" : si + 1}
                  </button>
                  <input type="number" inputMode="decimal" placeholder="kg"
                    value={sr.kg}
                    onChange={e => setKg(ei, si, e.target.value)}
                    style={{
                      width: 74, background: "#242428", border: "1px solid #3A3A40",
                      borderRadius: 8, color: sr.eseguita ? "#888" : "#fff", fontSize: 15, fontWeight: 700,
                      padding: "8px 10px", fontFamily: "inherit", boxSizing: "border-box", textAlign: "right",
                    }} />
                  <span style={{ fontSize: 13, color: "#555" }}>kg × {sr.reps}</span>
                  <span style={{ fontSize: 11, color: sr.eseguita ? "#444" : "#CFEF32", fontWeight: 700, marginLeft: "auto" }}>
                    {prescrizione?.perc}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      <DayActions dkey={dkey} />
    </div>
  );
}
