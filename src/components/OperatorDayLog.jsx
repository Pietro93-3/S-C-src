import { CampoNumero } from "./CampoNumero.jsx";
import { nomeEn } from "../lib/nomiEsercizi.js";
import { useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { IconCopy, IconPlus } from "./icons.jsx";
import { CardioList } from "./CardioList.jsx";

export function OperatorDayLog({ dkey }) {
  const { sessions } = useAppContext();
  const sess = sessions?.[dkey];
  if (!sess) return null;
  if (sess.tipoHybrid === "operator")      return <SessioneOperator dkey={dkey} sess={sess} />;
  if (sess.tipoHybrid === "operator_peak") return <SessioneOperatorPeak dkey={dkey} sess={sess} />;
  return null;
}

// ── Bottoni azione condivisi ──────────────────────────────────────────────────

export function DayActions({ dkey }) {
  const { setExPicker, setCardioModal, setCopyFrom } = useAppContext();
  return (
    <div style={{ marginTop: 16 }}>
      <CardioList dkey={dkey} />
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 4 }}>
        <button onClick={() => setExPicker({ mode: "add", dkey })}
          style={{ flex: "1 1 30%", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, background: "#141416", color: "#CFEF32", border: "1px solid #CFEF32", borderRadius: 10, padding: "12px 8px", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
          <IconPlus size={16} /> Esercizio
        </button>
        <button onClick={() => setCardioModal({ dkey })}
          style={{ flex: "1 1 30%", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, background: "#141416", color: "#F2F3F5", border: "1px solid #3A3A40", borderRadius: 10, padding: "12px 8px", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
          Aerobica
        </button>
        <button onClick={() => setCopyFrom({ toKey: dkey })}
          style={{ flex: "1 1 30%", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, background: "#141416", color: "#F2F3F5", border: "1px solid #3A3A40", borderRadius: 10, padding: "12px 8px", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
          <IconCopy size={16} /> Copia giorno
        </button>
      </div>
    </div>
  );
}

// ── Sessione normale ─────────────────────────────────────────────────────────

function SessioneOperator({ dkey, sess }) {
  const { setSessions } = useAppContext();
  const { settimana, prog, numSerie, rangeLabel, sessione = [], variante, trainingMax = {}, pesoCorporeo } = sess;
  const bw = Number(pesoCorporeo) || 0;
  const [rmOpen, setRmOpen] = useState({});

  const toggleRM = (ei) => setRmOpen(m => ({ ...m, [ei]: !m[ei] }));

  // Tabella nRM da TM usando stessa formula del DayLog
  const computeRMs = (tm, isWbw) =>
    Array.from({ length: 8 }, (_, i) => {
      const tot = Math.round((tm / (1 + (i + 1) / 30)) * 2) / 2;
      return isWbw ? Math.max(0, Math.round((tot - bw) * 2) / 2) : tot;
    });

  const toggleSet = (exIdx, setIdx) => {
    setSessions(prev => {
      const s = prev[dkey];
      if (!s) return prev;
      const newSessione = s.sessione.map((ex, ei) =>
        ei !== exIdx ? ex : {
          ...ex,
          serie: ex.serie.map((sr, si) => si === setIdx ? { ...sr, eseguita: !sr.eseguita } : sr),
        }
      );
      return { ...prev, [dkey]: { ...s, sessione: newSessione } };
    });
  };

  const mainEx = sessione.filter(e => e.isMain !== false);
  const suppEx = sessione.filter(e => e.isMain === false && e.tipo !== "bodyweight");
  const freeEx = sessione.filter(e => e.isMain === false && e.tipo === "bodyweight");
  const isULF = variante === "ulf";
  const isPROv = variante === "pro";

  const exGroups = isULF
    ? [
        { label: null,                    accent: "#CFEF32", list: mainEx,  startIdx: 0 },
        { label: "Lavoro supplementare",  accent: "#A3A9B1", list: suppEx,  startIdx: mainEx.length },
        { label: "Corpo libero",          accent: "#8B9199", list: freeEx,  startIdx: mainEx.length + suppEx.length },
      ]
    : isPROv
    ? [
        { label: "Primario — 2-3RM",       accent: "#CFEF32", list: mainEx,  startIdx: 0 },
        { label: "Secondari — dinamici",   accent: "#A3A9B1", list: suppEx,  startIdx: mainEx.length },
        { label: "Accessori",              accent: "#8B9199", list: freeEx,  startIdx: mainEx.length + suppEx.length },
      ]
    : [{ label: null, accent: "#CFEF32", list: sessione, startIdx: 0 }];

  const totEseguite = sessione.reduce((acc, ex) => acc + (ex.serie || []).filter(s => s.eseguita).length, 0);
  const totSerie    = sessione.reduce((acc, ex) => acc + (ex.serie || []).length, 0);

  const isPRO = variante === "pro";
  const progLabel = isULF
    ? (prog ? `${numSerie}×${prog.reps} @${prog.pct}%` : "Peak")
    : isPRO
      ? `Primario 2-3RM + secondari ${numSerie}×${sess.proIpertrofia ? "8-10" : prog?.reps} @${prog?.pct}%`
      : `${rangeLabel ?? numSerie} × ${prog?.reps} reps @ ${prog?.pct}%`;

  return (
    <div>
      {/* Header */}
      <div style={{ background: "#141416", borderRadius: 12, padding: "14px 16px", marginBottom: 12 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: "#CFEF32", letterSpacing: 1, textTransform: "uppercase" }}>
          Titano 3{isULF ? "/SIT" : variante === "av_step1" ? "/VR-1" : variante === "av_step2" ? "/VR-2" : variante === "vi" ? "/IV" : isPRO ? "/PRO" : ""} · Settimana {settimana}
        </div>
        <div style={{ fontSize: 15, fontWeight: 700, color: "#F2F3F5", marginTop: 4 }}>{progLabel}</div>
        <div style={{ fontSize: 13, color: "#8B9199", marginTop: 4 }}>
          Recupero 2'–5' · {totEseguite}/{totSerie} serie completate
        </div>
      </div>

      {/* Gruppi esercizi */}
      {exGroups.map(({ label, accent, list, startIdx }) =>
        list.length === 0 ? null : (
          <div key={label ?? "main"}>
            {label && (
              <div style={{ fontSize: 13, fontWeight: 700, color: accent, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 8, marginTop: 4, paddingLeft: 4 }}>
                {label}
              </div>
            )}
            {list.map((ex, li) => {
              const ei = startIdx + li;
              const tutteEseguite = (ex.serie || []).every(s => s.eseguita);
              const isFree = ex.tipo === "bodyweight";
              const firstSr = ex.serie?.[0];
              const isRPESr = firstSr?.rpe != null;
              const tm = ex.lift ? (trainingMax[ex.lift] || 0) : 0;
              const isWbw = ex.tipo === "weighted_bodyweight";
              const hasRM = !isFree && !isRPESr && tm > 0;
              const rms = hasRM ? computeRMs(tm, isWbw) : null;
              const isRMOpen = !!rmOpen[ei];

              return (
                <div key={ei} style={{ background: "#141416", borderRadius: 12, overflow: "clip", marginBottom: 10 }}>
                  {/* Nome + serieRange */}
                  <div style={{ padding: "14px 16px 10px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ fontSize: 15, fontWeight: 700, color: tutteEseguite ? accent : "#F2F3F5", flex: 1 }}>
                        {nomeEn(ex.nome)}
                      </div>
                      {ex.serieRange && (
                        <div style={{ fontSize: 13, color: "#8B9199", fontWeight: 600 }}>{ex.serieRange} serie</div>
                      )}
                    </div>
                    {ex.commento && (
                      <div style={{ fontSize: 13, color: "#A3A9B1", marginTop: 4, fontStyle: "italic", lineHeight: 1.5 }}>{ex.commento}</div>
                    )}
                  </div>

                  {/* Carichi di riferimento — collassabile */}
                  {hasRM && (
                    <div style={{ borderTop: "1px solid #1e1e22", borderBottom: "1px solid #1e1e22" }}>
                      <button onClick={() => toggleRM(ei)}
                        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", padding: "7px 16px", background: "#0d0d0f", border: "none", cursor: "pointer", fontFamily: "inherit" }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color: "#CFEF32", letterSpacing: 0.5, textTransform: "uppercase", display: "flex", alignItems: "center", gap: 5 }}>
                          Carichi di riferimento
                          <span style={{ fontWeight: 400, color: "#8B9199", fontSize: 13, textTransform: "none", letterSpacing: 0 }}>
                            · TM {isWbw && bw > 0 ? `· zavorra (bw ${bw} kg)` : `${tm} kg`}
                          </span>
                        </span>
                        <span style={{ color: "#8B9199", fontSize: 13, transform: isRMOpen ? "rotate(180deg)" : "none", display: "inline-block", transition: "transform 0.15s" }}>▼</span>
                      </button>
                      {isRMOpen && (
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", background: "#1a1a1e" }}>
                          {rms.map((kg, i) => (
                            <div key={i} style={{ background: "#0d0d0f", padding: "8px 4px 7px", textAlign: "center", borderTop: i >= 4 ? "1px solid #1a1a1e" : undefined, borderRight: (i + 1) % 4 !== 0 ? "1px solid #1a1a1e" : undefined }}>
                              <div style={{ fontSize: 13, fontWeight: 700, color: "#CFEF32", letterSpacing: 0.3, marginBottom: 3 }}>{i + 1}RM</div>
                              <div style={{ fontSize: 15, fontWeight: 700, color: "#F2F3F5", fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>{kg}</div>
                              <div style={{ fontSize: 13, color: "#8B9199", marginTop: 2 }}>{i === 0 ? "100%" : `${Math.round(3000 / (31 + i))}%`}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Serie */}
                  <div style={{ padding: "10px 16px 14px" }}>
                  {(ex.serie || []).map((sr, si) => {
                    const isRPESr = sr.rpe != null;
                    const kgLabel = isRPESr ? `RPE ${sr.rpe}` : sr.kg ? `${sr.kg} kg` : isFree ? "corpo libero" : "—";
                    return (
                      <div key={si} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
                        <button onClick={() => toggleSet(ei, si)}
                          style={{
                            width: 34, height: 34, borderRadius: "50%", flexShrink: 0,
                            border: `2px solid ${sr.eseguita ? accent : "#3A3A40"}`,
                            background: sr.eseguita ? `${accent}22` : "transparent",
                            cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                            color: sr.eseguita ? accent : "#8B9199", fontSize: 15, fontWeight: 700,
                          }}>
                          {sr.eseguita ? "✓" : si + 1}
                        </button>
                        <div>
                          <span style={{ fontSize: 15, fontWeight: 700, color: sr.eseguita ? "#8B9199" : (isRPESr ? accent : "#F2F3F5"), fontVariantNumeric: "tabular-nums" }}>
                            {kgLabel}
                          </span>
                          <span style={{ fontSize: 13, color: "#8B9199", marginLeft: 8 }}>× {sr.reps}</span>
                          {sr.pct != null && (
                            <span style={{ fontSize: 13, color: sr.eseguita ? "#8B9199" : accent, marginLeft: 8, fontWeight: 700 }}>
                              {sr.pct}%
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      <DayActions dkey={dkey} />
    </div>
  );
}

// ── Sessione Peak ─────────────────────────────────────────────────────────────

const PEAK_TECNICHE = [
  { id: "amrap", titolo: "AMRAP", desc: "Riscaldamento progressivo, poi 2-3 serie @85% da 2-3 reps (pausa 5'); l'ultima serie è AMRAP, più reps possibili oltre le 3. Il nuovo 1RM viene stimato dal risultato." },
  { id: "amsap", titolo: "AMSAP", desc: "Quante più serie possibili da 3 reps @85%, con recupero completo." },
  { id: "peak",  titolo: "Peak",  desc: "Ramping N×3 ripetizioni, ogni serie aumenta di 2,5–5 kg fino ad arrivare a N×1." },
];

function SessioneOperatorPeak({ dkey, sess }) {
  const { setSessions } = useAppContext();
  const { settimana, esercizioFocus, kg85, tecnicaPeak, serieLog = [] } = sess;

  const [inputKg, setInputKg] = useState("");
  const [inputReps, setInputReps] = useState("");

  const scegli = (id) => {
    setSessions(prev => ({
      ...prev,
      [dkey]: { ...prev[dkey], tecnicaPeak: id },
    }));
  };

  // Specchia serieLog dentro sessione: così i Progressi (1RM stimato, PR, volume)
  // vedono anche le serie del Peak, che altrimenti resterebbero fuori dalle statistiche.
  const buildSessione = (log, s) =>
    log.length === 0 ? [] : [{
      nome: s.esercizioFocus?.nome || "Peak",
      lift: s.esercizioFocus?.lift || null,
      tipo: "operator_peak",
      fromHybrid: true,
      serie: log.map(sr => ({
        _id: sr._id, kg: sr.kg, reps: sr.reps,
        tipo: "operator_peak", eseguita: true, note: "",
      })),
    }];

  const aggiungiSerie = () => {
    const kg = inputKg.trim();
    const reps = inputReps.trim();
    if (!kg && !reps) return;
    const nuova = { _id: `pk_${Date.now()}`, kg, reps };
    setSessions(prev => {
      const log = [...(prev[dkey].serieLog || []), nuova];
      return {
        ...prev,
        [dkey]: { ...prev[dkey], serieLog: log, sessione: buildSessione(log, prev[dkey]) },
      };
    });
    setInputKg("");
    setInputReps("");
  };

  const rimuoviSerie = (id) => {
    setSessions(prev => {
      const log = (prev[dkey].serieLog || []).filter(s => s._id !== id);
      return {
        ...prev,
        [dkey]: { ...prev[dkey], serieLog: log, sessione: buildSessione(log, prev[dkey]) },
      };
    });
  };

  const scelta = PEAK_TECNICHE.find(t => t.id === (tecnicaPeak || "amrap"));
  // Ricalcolo del 1RM: miglior stima Epley dalle serie loggate
  const tmRef = sess.trainingMax?.[esercizioFocus?.lift] || null;
  const est1RM = (() => {
    let best = null;
    serieLog.forEach(sr => {
      const kg = Number(sr.kg), reps = Number(sr.reps);
      if (kg > 0 && reps > 0 && reps <= 15) {
        const e = kg * (1 + reps / 30);
        if (!best || e > best) best = e;
      }
    });
    return best ? Math.round(best * 2) / 2 : null;
  })();
  const inputStyle = {
    background: "#242428", border: "1px solid #3A3A40", borderRadius: 8,
    color: "#F2F3F5", fontSize: 15, padding: "10px 12px",
    fontFamily: "inherit", width: "100%", boxSizing: "border-box",
  };

  return (
    <div>
      {/* Header */}
      <div style={{ background: "#141416", borderRadius: 12, padding: "14px 16px", marginBottom: 12, border: "1px solid rgba(207,240,50,0.25)" }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: "#CFEF32", letterSpacing: 1, textTransform: "uppercase" }}>
          Titano 3 · Test — Settimana {settimana}
        </div>
        <div style={{ fontSize: 17, fontWeight: 700, color: "#F2F3F5", marginTop: 4 }}>
          {nomeEn(esercizioFocus?.nome) || ""}
        </div>
        {kg85 != null && (
          <div style={{ fontSize: 13, color: "#A3A9B1", marginTop: 6 }}>
            Serie di lavoro @85% = <span style={{ color: "#CFEF32", fontWeight: 700 }}>{kg85} kg</span> · 2-3 serie × 2-3 reps, pausa 5', ultima AMRAP
          </div>
        )}
        {est1RM != null && (
          <div style={{ marginTop: 10, background: "rgba(207,239,50,0.08)", border: "1px solid rgba(207,239,50,0.35)", borderRadius: 8, padding: "8px 12px" }}>
            <div style={{ fontSize: 13, color: "#F2F3F5" }}>
              Nuovo 1RM stimato: <strong style={{ color: "#F2F3F5" }}>{est1RM} kg</strong>
              {tmRef ? <span style={{ fontSize: 13, color: est1RM >= tmRef ? "#3FB950" : "#F85149" }}> ({est1RM >= tmRef ? "+" : ""}{Math.round((est1RM - tmRef) * 2) / 2} kg vs {tmRef} kg)</span> : null}
            </div>
            <div style={{ fontSize: 13, color: "#8B9199", marginTop: 2 }}>
              Progressione forzata: a fine blocco aggiungi 2,5-5 kg ai massimali. Se non completi tutte le reps entro fine blocco, non forzare — mantieni lo stesso 1RM.
            </div>
          </div>
        )}
      </div>

      {/* Tecniche */}
      <div style={{ fontSize: 13, fontWeight: 700, color: "#CFEF32", marginBottom: 10, textTransform: "uppercase", letterSpacing: 0.5, paddingLeft: 2 }}>
        Scegli la tecnica
      </div>
      {PEAK_TECNICHE.map(t => {
        const attiva = (tecnicaPeak || "amrap") === t.id;
        return (
          <button key={t.id} onClick={() => scegli(t.id)}
            style={{
              width: "100%", textAlign: "left", display: "block",
              background: attiva ? "rgba(207,240,50,0.08)" : "#141416",
              border: `1px solid ${attiva ? "#CFEF32" : "#2A2A2E"}`,
              borderRadius: 10, padding: "12px 14px", marginBottom: 8,
              cursor: "pointer", fontFamily: "inherit",
            }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: attiva ? "#CFEF32" : "#F2F3F5" }}>{t.titolo}</div>
            <div style={{ fontSize: 13, color: "#8B9199", marginTop: 3, lineHeight: 1.5 }}>{t.desc}</div>
          </button>
        );
      })}

      {/* Log serie */}
      <div style={{ background: "#141416", borderRadius: 12, padding: "14px 16px", marginTop: 4 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: "#CFEF32", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 12 }}>
          Serie{scelta ? ` — ${scelta.titolo}` : ""}
        </div>

        {/* Serie già loggiate */}
        {serieLog.length > 0 && (
          <div style={{ marginBottom: 12 }}>
            {serieLog.map((sr, i) => (
              <div key={sr._id} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                <div style={{ width: 28, height: 28, borderRadius: "50%", border: "2px solid #CFEF32", background: "rgba(207,240,50,0.12)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, color: "#CFEF32", flexShrink: 0 }}>
                  {i + 1}
                </div>
                <div style={{ flex: 1, fontSize: 15, fontWeight: 700, color: "#F2F3F5", fontVariantNumeric: "tabular-nums" }}>
                  {sr.kg ? `${sr.kg} kg` : "—"}
                  {sr.reps && <span style={{ fontSize: 13, color: "#8B9199", marginLeft: 8 }}>× {sr.reps}</span>}
                </div>
                <button onClick={() => rimuoviSerie(sr._id)}
                  style={{ background: "none", border: "none", color: "#8B9199", fontSize: 17, cursor: "pointer", lineHeight: 1, padding: "0 4px" }}>
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Input nuova serie */}
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <CampoNumero placeholder="kg"
            value={inputKg} onChange={e => setInputKg(e.target.value)}
            onKeyDown={e => e.key === "Enter" && aggiungiSerie()}
            style={{ ...inputStyle, width: 90, flexShrink: 0 }} />
          <span style={{ color: "#8B9199", fontSize: 13 }}>×</span>
          <input type="number" inputMode="numeric" placeholder="reps"
            value={inputReps} onChange={e => setInputReps(e.target.value)}
            onKeyDown={e => e.key === "Enter" && aggiungiSerie()}
            style={{ ...inputStyle, width: 80, flexShrink: 0 }} />
          <button onClick={aggiungiSerie}
            style={{ flexShrink: 0, background: "#CFEF32", border: "none", borderRadius: 8, padding: "10px 16px", fontWeight: 700, fontSize: 15, color: "#1a1a1a", cursor: "pointer", fontFamily: "inherit" }}>
            +
          </button>
        </div>
      </div>

      <DayActions dkey={dkey} />
    </div>
  );
}
