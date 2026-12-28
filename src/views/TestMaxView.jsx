// ─── TEST INDIRETTO DEI MASSIMALI ───────────────────────────────────────────
import { CampoNumero } from "../components/CampoNumero.jsx";
import { nomeEn } from "../lib/nomiEsercizi.js";
import { useState, useCallback, useMemo } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { color, tabularNums } from "../lib/tokens.js";
import { epley, recalcSession } from "../lib/calc.js";
import { latestBodyweight } from "../lib/weightedLifts.js";
import { newSerieId } from "../lib/storage.js";

const ACCENT = color.accent;

const ESERCIZI = [
  { id: "squat",      nome: "Squat",               profileKey: "squat1rm" },
  { id: "bench",      nome: "Panca Piana",          profileKey: "bench1rm" },
  { id: "dead",       nome: "Stacco da Terra",      profileKey: "dead1rm" },
  { id: "trazioni",   nome: "Trazioni Zavorrate",   profileKey: null, zavorra: true },
  { id: "dip",        nome: "Dip Zavorrate",        profileKey: null, zavorra: true },
  { id: "military",   nome: "Military Press",       profileKey: "military1rm" },
];

function rmProjection(oneRM, reps) {
  if (!oneRM || reps < 1) return 0;
  if (reps === 1) return oneRM;
  return Math.round(oneRM / (1 + reps / 30) * 2) / 2;
}

const zavorra = (totale, corpo) => Math.max(0, Math.round((totale - corpo) * 2) / 2);

// Con `corpo` > 0 il massimale è il totale e la tabella mostra la zavorra: le
// ripetizioni si calcolano sul totale e il corpo si toglie alla fine.
function ResultTable({ oneRM, corpo = 0 }) {
  const rows = [1, 2, 3, 4, 5, 6].map(r => ({ reps: r, kg: Math.max(0, Math.round((rmProjection(oneRM, r) - corpo) * 2) / 2) }));
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 0, marginTop: 10 }}>
      {rows.map(r => (
        <div key={r.reps} style={{
          display: "flex", justifyContent: "space-between", padding: "8px 12px",
          borderBottom: `1px solid ${color.divider}`,
          background: r.reps === 1 ? "rgba(207,240,50,0.06)" : "transparent",
        }}>
          <span style={{ fontSize: 13, color: r.reps === 1 ? ACCENT : "#A3A9B1", fontWeight: r.reps === 1 ? 700 : 600 }}>
            {r.reps}RM
          </span>
          <span style={{ fontSize: 15, fontWeight: 700, color: r.reps === 1 ? "#F2F3F5" : "#F2F3F5", ...tabularNums }}>
            {r.kg} kg
          </span>
        </div>
      ))}
    </div>
  );
}

function TestPerEsercizio({ esercizio, corpo, onComplete, onSkip }) {
  const [serie, setSerie] = useState([]);
  const [kg, setKg] = useState("");
  const [reps, setReps] = useState("3");
  const [done, setDone] = useState(false);

  const addSerie = () => {
    if (String(kg).trim() === "") return;
    const k = Number(String(kg).replace(",", "."));
    const r = Number(reps);
    // Zavorra zero è una serie valida: si è sollevato il corpo
    if (!(corpo > 0 ? k >= 0 : k > 0) || !(r > 0 && r <= 20)) return;
    const est = epley(k + corpo, r);
    setSerie(prev => [...prev, { kg: k, reps: r, est }]);
    setKg("");
    setReps("3");
  };

  const bestSet = useMemo(() => {
    if (!serie.length) return null;
    return serie.reduce((best, s) => s.est > best.est ? s : best, serie[0]);
  }, [serie]);

  const oneRM = bestSet ? Math.round(bestSet.est * 2) / 2 : 0;

  const finish = () => setDone(true);

  if (done && oneRM > 0) {
    return (
      <div>
        <div style={{ fontSize: 17, fontWeight: 700, color: "#F2F3F5", marginBottom: 4 }}>{nomeEn(esercizio.nome)}</div>
        <div style={{ fontSize: 13, color: "#8B9199", marginBottom: 12 }}>
          Serie migliore: {corpo > 0 ? "+" : ""}{bestSet.kg} kg × {bestSet.reps} reps
        </div>
        <div style={{ background: "#141416", borderRadius: 12, padding: 16, border: `1px solid ${ACCENT}33` }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: ACCENT, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 6 }}>
            Stima massimali
          </div>
          <div style={{ fontSize: 34, fontWeight: 700, color: ACCENT, ...tabularNums, lineHeight: 1 }}>
            {corpo > 0 ? `+${zavorra(oneRM, corpo)}` : oneRM} <span style={{ fontSize: 15, color: "#A3A9B1" }}>{corpo > 0 ? `kg di zavorra · ${oneRM} kg col corpo` : "kg (1RM)"}</span>
          </div>
          <ResultTable oneRM={oneRM} corpo={corpo} />
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
          <button onClick={() => onComplete(esercizio, oneRM, serie)}
            style={{ flex: 1, background: ACCENT, color: "#1a1a00", border: "none", borderRadius: 10, padding: "12px 0", fontWeight: 700, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>
            Conferma e prosegui
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ fontSize: 17, fontWeight: 700, color: "#F2F3F5", marginBottom: 4 }}>{nomeEn(esercizio.nome)}</div>
      <div style={{ fontSize: 13, color: "#A3A9B1", lineHeight: 1.6, marginBottom: 16 }}>
        Esegui serie da <strong style={{ color: "#F2F3F5" }}>3 ripetizioni</strong> aumentando il carico progressivamente.
        Pause libere — allungale (2-5') quando il peso diventa impegnativo.
        Quando fallisci la tripletta (1-2 reps) o la chiudi a RIR 0, inserisci l'ultima serie e premi "Fine".
      </div>

      {serie.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#8B9199", textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 6 }}>Serie registrate</div>
          {serie.map((s, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: `1px solid ${color.divider}` }}>
              <span style={{ fontSize: 13, color: "#A3A9B1" }}>Serie {i + 1}</span>
              <span style={{ fontSize: 13, color: "#F2F3F5", ...tabularNums }}>
                {corpo > 0 ? "+" : ""}{s.kg} kg × {s.reps} → <span style={{ fontWeight: 700, color: s === bestSet ? ACCENT : "#F2F3F5" }}>{corpo > 0 ? `+${zavorra(s.est, corpo)}` : Math.round(s.est)}</span>
              </span>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <div style={{ flex: 2 }}>
          <label style={{ fontSize: 13, fontWeight: 700, color: "#8B9199", textTransform: "uppercase", display: "block", marginBottom: 4 }}>{corpo > 0 ? "Zavorra kg" : "Kg"}</label>
          <CampoNumero step="0.5" value={kg}
            placeholder={corpo > 0 ? "es. 20, 0 a corpo libero" : "es. 100"} onChange={e => setKg(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") addSerie(); }}
            style={{ width: "100%", background: "#242428", border: "1px solid #3A3A40", borderRadius: 8, color: "#F2F3F5", fontSize: 15, padding: "10px 12px", fontFamily: "inherit", boxSizing: "border-box" }} />
        </div>
        <div style={{ flex: 1 }}>
          <label style={{ fontSize: 13, fontWeight: 700, color: "#8B9199", textTransform: "uppercase", display: "block", marginBottom: 4 }}>Reps</label>
          <input type="number" inputMode="numeric" min="1" max="20" value={reps}
            onChange={e => setReps(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") addSerie(); }}
            style={{ width: "100%", background: "#242428", border: "1px solid #3A3A40", borderRadius: 8, color: "#F2F3F5", fontSize: 15, padding: "10px 12px", fontFamily: "inherit", boxSizing: "border-box", textAlign: "center" }} />
        </div>
        <div style={{ display: "flex", alignItems: "flex-end" }}>
          <button onClick={addSerie}
            style={{ background: ACCENT, color: "#1a1a00", border: "none", borderRadius: 8, padding: "10px 16px", fontWeight: 700, fontSize: 15, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}>
            +
          </button>
        </div>
      </div>

      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={finish} disabled={serie.length === 0}
          style={{ flex: 1, background: serie.length > 0 ? "#141416" : "#0f0f10", border: `1px solid ${serie.length > 0 ? ACCENT : "#2A2A2E"}`, borderRadius: 10, padding: "11px 0", color: serie.length > 0 ? ACCENT : "#8B9199", fontWeight: 700, fontSize: 13, cursor: serie.length > 0 ? "pointer" : "default", fontFamily: "inherit" }}>
          Fine — mostra risultato
        </button>
        <button onClick={() => onSkip(esercizio)}
          style={{ background: "transparent", border: "1px solid #2A2A2E", borderRadius: 10, padding: "11px 16px", color: "#8B9199", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
          Salta
        </button>
      </div>
    </div>
  );
}

export function TestMaxView() {
  const { setView, profile, bwLog, setProfile, setSessions, todayKeyNow } = useAppContext();
  const peso = latestBodyweight(bwLog, profile);
  const [step, setStep] = useState("scegli");
  const [selected, setSelected] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [results, setResults] = useState({});

  const toggle = (id) => {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const startTest = () => {
    if (selected.length === 0) return;
    setCurrentIdx(0);
    setStep("test");
  };

  const onComplete = useCallback((esercizio, oneRM, serie) => {
    setResults(prev => ({ ...prev, [esercizio.id]: { nome: esercizio.nome, oneRM, profileKey: esercizio.profileKey, serie, corpo: esercizio.zavorra ? peso : 0 } }));
    const nextIdx = currentIdx + 1;
    if (nextIdx < selected.length) {
      setCurrentIdx(nextIdx);
    } else {
      setStep("riepilogo");
    }
  }, [currentIdx, selected, peso]);

  const onSkip = useCallback((esercizio) => {
    const nextIdx = currentIdx + 1;
    if (nextIdx < selected.length) {
      setCurrentIdx(nextIdx);
    } else {
      setStep("riepilogo");
    }
  }, [currentIdx, selected]);

  const salvaEChiudi = () => {
    setProfile(p => {
      const next = { ...p };
      Object.values(results).forEach(r => {
        if (r.profileKey && r.oneRM > (Number(next[r.profileKey]) || 0)) {
          next[r.profileKey] = Math.round(r.oneRM);
        }
      });
      return next;
    });
    const today = todayKeyNow();
    setSessions(prev => {
      const base = prev[today] ? JSON.parse(JSON.stringify(prev[today])) : { groups: [], sessione: [], exs: 0, sets: 0, kg: 0, min: 0 };
      if (!base.testMax) base.testMax = true;
      Object.values(results).forEach(r => {
        base.sessione.push({
          nome: r.nome,
          lift: null, rec: "", rir: "",
          testMax: true,
          oneRM: Math.round(r.oneRM),
          serie: (r.serie || []).map(s => ({ _id: newSerieId(), kg: String(s.kg), reps: String(s.reps), eseguita: true })),
        });
      });
      return { ...prev, [today]: recalcSession(base) };
    });
    setView("calendar");
  };

  const currentExId = selected[currentIdx];
  const currentEx = ESERCIZI.find(e => e.id === currentExId);

  return (
    <div style={{ padding: "16px 0 24px" }}>

      {step === "scegli" && (
        <>
          <div style={{ fontSize: 20, fontWeight: 700, color: ACCENT, marginBottom: 4 }}>Test indiretto dei massimali</div>
          <div style={{ fontSize: 13, color: "#A3A9B1", lineHeight: 1.6, marginBottom: 8 }}>
            Stima il tuo 1RM senza eseguire una singola reale.
          </div>

          <div style={{ background: "#141416", borderRadius: 12, padding: "14px 16px", marginBottom: 18, border: `1px solid #2A2A2E` }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: ACCENT, textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 8 }}>Come funziona</div>
            <div style={{ fontSize: 13, color: "#A3A9B1", lineHeight: 1.7 }}>
              Per ogni esercizio, esegui serie da <strong style={{ color: "#F2F3F5" }}>3 ripetizioni</strong> con carico crescente (ramping).
              Riscaldati bene, poi aumenta progressivamente. Quando il peso inizia a pesare, allarga le pause a 2-5 minuti.
            </div>
            <div style={{ fontSize: 13, color: "#A3A9B1", lineHeight: 1.7, marginTop: 8 }}>
              Continua finché <strong style={{ color: "#F2F3F5" }}>fallisci la tripletta</strong> (fai solo 1-2 reps)
              oppure la chiudi ma a <strong style={{ color: "#F2F3F5" }}>RIR 0</strong> (non ne avresti fatta un'altra).
              A quel punto inserisci l'ultima serie e il sistema stima il tuo 1RM.
            </div>
          </div>

          <div style={{ fontSize: 13, fontWeight: 700, color: "#8B9199", textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 10 }}>
            Scegli gli esercizi da testare
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 20 }}>
            {ESERCIZI.map(ex => {
              const sel = selected.includes(ex.id);
              const mancaPeso = ex.zavorra && !(peso > 0);
              return (
                <button key={ex.id} onClick={() => toggle(ex.id)} disabled={mancaPeso}
                  style={{
                    display: "flex", alignItems: "center", gap: 12,
                    padding: "14px 16px", borderRadius: 10,
                    background: sel ? "rgba(207,240,50,0.06)" : "#141416",
                    border: `1px solid ${sel ? ACCENT : "#2A2A2E"}`,
                    cursor: "pointer", fontFamily: "inherit", textAlign: "left",
                  }}>
                  <div style={{
                    width: 22, height: 22, borderRadius: 6, flexShrink: 0,
                    border: `2px solid ${sel ? ACCENT : "#3A3A40"}`,
                    background: sel ? ACCENT : "transparent",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 13, fontWeight: 700, color: "#1a1a00",
                  }}>
                    {sel ? "✓" : ""}
                  </div>
                  <span style={{ fontSize: 15, fontWeight: 700, color: sel ? "#F2F3F5" : "#A3A9B1" }}>{nomeEn(ex.nome)}{ex.zavorra ? <span style={{ fontWeight: 400, fontSize: 13, color: "#A3A9B1" }}>{mancaPeso ? " · scrivi prima il tuo peso in Nutrizione" : ` · peso ${String(peso).replace(".", ",")} kg`}</span> : null}</span>
                </button>
              );
            })}
          </div>

          <button onClick={startTest} disabled={selected.length === 0}
            style={{
              width: "100%", padding: "14px", borderRadius: 10,
              background: selected.length > 0 ? ACCENT : "#242428",
              color: selected.length > 0 ? "#1a1a00" : "#8B9199",
              border: "none", fontWeight: 700, fontSize: 15,
              cursor: selected.length > 0 ? "pointer" : "default",
              fontFamily: "inherit",
            }}>
            Inizia il test ({selected.length} {selected.length === 1 ? "esercizio" : "esercizi"})
          </button>

          <button onClick={() => setView("feedback")}
            style={{ display: "block", marginTop: 12, background: "none", border: "none", color: "#8B9199", fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
            ← Torna ai protocolli
          </button>
        </>
      )}

      {step === "test" && currentEx && (
        <>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#8B9199", textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 14 }}>
            Esercizio {currentIdx + 1} di {selected.length}
          </div>
          <TestPerEsercizio
            key={currentEx.id}
            esercizio={currentEx}
            corpo={currentEx.zavorra ? peso : 0}
            onComplete={onComplete}
            onSkip={onSkip}
          />
        </>
      )}

      {step === "riepilogo" && (
        <>
          <div style={{ fontSize: 20, fontWeight: 700, color: ACCENT, marginBottom: 4 }}>Risultati del test</div>
          <div style={{ fontSize: 13, color: "#A3A9B1", lineHeight: 1.5, marginBottom: 16 }}>
            {Object.keys(results).length > 0
              ? "Ecco i tuoi massimali stimati. Salva per aggiornare il profilo."
              : "Nessun esercizio completato."}
          </div>

          {Object.values(results).map(r => (
            <div key={r.nome} style={{ background: "#141416", borderRadius: 12, padding: 16, marginBottom: 10, border: `1px solid ${ACCENT}22` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
                <span style={{ fontSize: 15, fontWeight: 700, color: "#F2F3F5" }}>{nomeEn(r.nome)}</span>
                <span style={{ fontSize: 20, fontWeight: 700, color: ACCENT, ...tabularNums }}>{r.corpo > 0 ? `+${zavorra(r.oneRM, r.corpo)}` : r.oneRM} kg</span>
              </div>
              <ResultTable oneRM={r.oneRM} corpo={r.corpo} />
            </div>
          ))}

          <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
            {Object.values(results).length > 0 && (
              <button onClick={salvaEChiudi}
                style={{ flex: 1, background: ACCENT, color: "#1a1a00", border: "none", borderRadius: 10, padding: "14px 0", fontWeight: 700, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>
                Salva massimali
              </button>
            )}
            <button onClick={() => setView("dashboard")}
              style={{ flex: Object.values(results).length > 0 ? 0 : 1, background: "transparent", border: "1px solid #3A3A40", borderRadius: 10, padding: "14px 20px", color: "#A3A9B1", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
              Chiudi
            </button>
          </div>
        </>
      )}

    </div>
  );
}
