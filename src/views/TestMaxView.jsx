// ─── TEST INDIRETTO DEI MASSIMALI ───────────────────────────────────────────
import { nomeEn } from "../lib/nomiEsercizi.js";
import { useState, useCallback, useMemo } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { color, tabularNums, sectionColor } from "../lib/tokens.js";
import { epley, recalcSession } from "../lib/calc.js";
import { newSerieId } from "../lib/storage.js";

const ACCENT = color.accent;

const ESERCIZI = [
  { id: "squat",      nome: "Squat",               profileKey: "squat1rm" },
  { id: "bench",      nome: "Panca Piana",          profileKey: "bench1rm" },
  { id: "dead",       nome: "Stacco da Terra",      profileKey: "dead1rm" },
  { id: "trazioni",   nome: "Trazioni Zavorrate",   profileKey: null },
  { id: "dip",        nome: "Dip Zavorrate",        profileKey: null },
  { id: "military",   nome: "Military Press",       profileKey: "military1rm" },
];

function rmProjection(oneRM, reps) {
  if (!oneRM || reps < 1) return 0;
  if (reps === 1) return oneRM;
  return Math.round(oneRM / (1 + reps / 30) * 2) / 2;
}

function ResultTable({ oneRM }) {
  const rows = [1, 2, 3, 4, 5, 6].map(r => ({ reps: r, kg: rmProjection(oneRM, r) }));
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 0, marginTop: 10 }}>
      {rows.map(r => (
        <div key={r.reps} style={{
          display: "flex", justifyContent: "space-between", padding: "8px 12px",
          borderBottom: `1px solid ${color.divider}`,
          background: r.reps === 1 ? "rgba(207,240,50,0.06)" : "transparent",
        }}>
          <span style={{ fontSize: 13, color: r.reps === 1 ? ACCENT : "#aaa", fontWeight: r.reps === 1 ? 800 : 600 }}>
            {r.reps}RM
          </span>
          <span style={{ fontSize: 14, fontWeight: 800, color: r.reps === 1 ? "#fff" : "#ddd", ...tabularNums }}>
            {r.kg} kg
          </span>
        </div>
      ))}
    </div>
  );
}

function TestPerEsercizio({ esercizio, onComplete, onSkip }) {
  const [serie, setSerie] = useState([]);
  const [kg, setKg] = useState("");
  const [reps, setReps] = useState("3");
  const [done, setDone] = useState(false);

  const addSerie = () => {
    const k = Number(String(kg).replace(",", "."));
    const r = Number(reps);
    if (!(k > 0) || !(r > 0 && r <= 20)) return;
    const est = epley(k, r);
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
        <div style={{ fontSize: 18, fontWeight: 800, color: "#fff", marginBottom: 4 }}>{nomeEn(esercizio.nome)}</div>
        <div style={{ fontSize: 12, color: "#71717A", marginBottom: 12 }}>
          Serie migliore: {bestSet.kg} kg × {bestSet.reps} reps
        </div>
        <div style={{ background: "#141416", borderRadius: 12, padding: 16, border: `1px solid ${ACCENT}33` }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: ACCENT, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 6 }}>
            Stima massimali
          </div>
          <div style={{ fontSize: 32, fontWeight: 900, color: ACCENT, ...tabularNums, lineHeight: 1 }}>
            {oneRM} <span style={{ fontSize: 14, color: "#71717A" }}>kg (1RM)</span>
          </div>
          <ResultTable oneRM={oneRM} />
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
          <button onClick={() => onComplete(esercizio, oneRM, serie)}
            style={{ flex: 1, background: ACCENT, color: "#1a1a00", border: "none", borderRadius: 10, padding: "12px 0", fontWeight: 800, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
            Conferma e prosegui
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ fontSize: 18, fontWeight: 800, color: "#fff", marginBottom: 4 }}>{nomeEn(esercizio.nome)}</div>
      <div style={{ fontSize: 12, color: "#A1A1AA", lineHeight: 1.6, marginBottom: 16 }}>
        Esegui serie da <strong style={{ color: "#fff" }}>3 ripetizioni</strong> aumentando il carico progressivamente.
        Pause libere — allungale (2-5') quando il peso diventa impegnativo.
        Quando fallisci la tripletta (1-2 reps) o la chiudi a RIR 0, inserisci l'ultima serie e premi "Fine".
      </div>

      {serie.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 10, fontWeight: 800, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 6 }}>Serie registrate</div>
          {serie.map((s, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: `1px solid ${color.divider}` }}>
              <span style={{ fontSize: 12, color: "#999" }}>Serie {i + 1}</span>
              <span style={{ fontSize: 13, color: "#ddd", ...tabularNums }}>
                {s.kg} kg × {s.reps} → <span style={{ fontWeight: 800, color: s === bestSet ? ACCENT : "#eee" }}>{Math.round(s.est)}</span>
              </span>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <div style={{ flex: 2 }}>
          <label style={{ fontSize: 10, fontWeight: 700, color: "#71717A", textTransform: "uppercase", display: "block", marginBottom: 4 }}>Kg</label>
          <input type="number" inputMode="decimal" step="0.5" value={kg}
            placeholder="es. 100" onChange={e => setKg(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") addSerie(); }}
            style={{ width: "100%", background: "#242428", border: "1px solid #3A3A40", borderRadius: 8, color: "#fff", fontSize: 16, padding: "10px 12px", fontFamily: "inherit", boxSizing: "border-box" }} />
        </div>
        <div style={{ flex: 1 }}>
          <label style={{ fontSize: 10, fontWeight: 700, color: "#71717A", textTransform: "uppercase", display: "block", marginBottom: 4 }}>Reps</label>
          <input type="number" inputMode="numeric" min="1" max="20" value={reps}
            onChange={e => setReps(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") addSerie(); }}
            style={{ width: "100%", background: "#242428", border: "1px solid #3A3A40", borderRadius: 8, color: "#fff", fontSize: 16, padding: "10px 12px", fontFamily: "inherit", boxSizing: "border-box", textAlign: "center" }} />
        </div>
        <div style={{ display: "flex", alignItems: "flex-end" }}>
          <button onClick={addSerie}
            style={{ background: ACCENT, color: "#1a1a00", border: "none", borderRadius: 8, padding: "10px 16px", fontWeight: 800, fontSize: 14, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}>
            +
          </button>
        </div>
      </div>

      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={finish} disabled={serie.length === 0}
          style={{ flex: 1, background: serie.length > 0 ? "#141416" : "#0f0f10", border: `1px solid ${serie.length > 0 ? ACCENT : "#2A2A2E"}`, borderRadius: 10, padding: "11px 0", color: serie.length > 0 ? ACCENT : "#555", fontWeight: 700, fontSize: 13, cursor: serie.length > 0 ? "pointer" : "default", fontFamily: "inherit" }}>
          Fine — mostra risultato
        </button>
        <button onClick={() => onSkip(esercizio)}
          style={{ background: "transparent", border: "1px solid #2A2A2E", borderRadius: 10, padding: "11px 16px", color: "#71717A", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
          Salta
        </button>
      </div>
    </div>
  );
}

export function TestMaxView() {
  const { setView, setProfile, setSessions, todayKeyNow } = useAppContext();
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
    setResults(prev => ({ ...prev, [esercizio.id]: { nome: esercizio.nome, oneRM, profileKey: esercizio.profileKey, serie } }));
    const nextIdx = currentIdx + 1;
    if (nextIdx < selected.length) {
      setCurrentIdx(nextIdx);
    } else {
      setStep("riepilogo");
    }
  }, [currentIdx, selected]);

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
          <div style={{ fontSize: 20, fontWeight: 800, color: ACCENT, marginBottom: 4 }}>Test indiretto dei massimali</div>
          <div style={{ fontSize: 12.5, color: "#A1A1AA", lineHeight: 1.6, marginBottom: 8 }}>
            Stima il tuo 1RM senza eseguire una singola reale.
          </div>

          <div style={{ background: "#141416", borderRadius: 12, padding: "14px 16px", marginBottom: 18, border: `1px solid #2A2A2E` }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: ACCENT, textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 8 }}>Come funziona</div>
            <div style={{ fontSize: 12.5, color: "#bbb", lineHeight: 1.7 }}>
              Per ogni esercizio, esegui serie da <strong style={{ color: "#fff" }}>3 ripetizioni</strong> con carico crescente (ramping).
              Riscaldati bene, poi aumenta progressivamente. Quando il peso inizia a pesare, allarga le pause a 2-5 minuti.
            </div>
            <div style={{ fontSize: 12.5, color: "#bbb", lineHeight: 1.7, marginTop: 8 }}>
              Continua finché <strong style={{ color: "#fff" }}>fallisci la tripletta</strong> (fai solo 1-2 reps)
              oppure la chiudi ma a <strong style={{ color: "#fff" }}>RIR 0</strong> (non ne avresti fatta un'altra).
              A quel punto inserisci l'ultima serie e il sistema stima il tuo 1RM.
            </div>
          </div>

          <div style={{ fontSize: 11, fontWeight: 800, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 10 }}>
            Scegli gli esercizi da testare
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 20 }}>
            {ESERCIZI.map(ex => {
              const sel = selected.includes(ex.id);
              return (
                <button key={ex.id} onClick={() => toggle(ex.id)}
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
                    fontSize: 12, fontWeight: 900, color: "#1a1a00",
                  }}>
                    {sel ? "✓" : ""}
                  </div>
                  <span style={{ fontSize: 14, fontWeight: 700, color: sel ? "#fff" : "#aaa" }}>{nomeEn(ex.nome)}</span>
                </button>
              );
            })}
          </div>

          <button onClick={startTest} disabled={selected.length === 0}
            style={{
              width: "100%", padding: "14px", borderRadius: 10,
              background: selected.length > 0 ? ACCENT : "#242428",
              color: selected.length > 0 ? "#1a1a00" : "#555",
              border: "none", fontWeight: 800, fontSize: 15,
              cursor: selected.length > 0 ? "pointer" : "default",
              fontFamily: "inherit",
            }}>
            Inizia il test ({selected.length} {selected.length === 1 ? "esercizio" : "esercizi"})
          </button>

          <button onClick={() => setView("feedback")}
            style={{ display: "block", marginTop: 12, background: "none", border: "none", color: "#71717A", fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
            ← Torna ai protocolli
          </button>
        </>
      )}

      {step === "test" && currentEx && (
        <>
          <div style={{ fontSize: 10, fontWeight: 700, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 14 }}>
            Esercizio {currentIdx + 1} di {selected.length}
          </div>
          <TestPerEsercizio
            key={currentEx.id}
            esercizio={currentEx}
            onComplete={onComplete}
            onSkip={onSkip}
          />
        </>
      )}

      {step === "riepilogo" && (
        <>
          <div style={{ fontSize: 20, fontWeight: 800, color: ACCENT, marginBottom: 4 }}>Risultati del test</div>
          <div style={{ fontSize: 12.5, color: "#A1A1AA", lineHeight: 1.5, marginBottom: 16 }}>
            {Object.keys(results).length > 0
              ? "Ecco i tuoi massimali stimati. Salva per aggiornare il profilo."
              : "Nessun esercizio completato."}
          </div>

          {Object.values(results).map(r => (
            <div key={r.nome} style={{ background: "#141416", borderRadius: 12, padding: 16, marginBottom: 10, border: `1px solid ${ACCENT}22` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
                <span style={{ fontSize: 14, fontWeight: 800, color: "#fff" }}>{nomeEn(r.nome)}</span>
                <span style={{ fontSize: 22, fontWeight: 900, color: ACCENT, ...tabularNums }}>{r.oneRM} kg</span>
              </div>
              <ResultTable oneRM={r.oneRM} />
            </div>
          ))}

          <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
            {Object.values(results).some(r => r.profileKey) && (
              <button onClick={salvaEChiudi}
                style={{ flex: 1, background: ACCENT, color: "#1a1a00", border: "none", borderRadius: 10, padding: "14px 0", fontWeight: 800, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>
                Salva massimali
              </button>
            )}
            <button onClick={() => setView("dashboard")}
              style={{ flex: Object.values(results).some(r => r.profileKey) ? 0 : 1, background: "transparent", border: "1px solid #3A3A40", borderRadius: 10, padding: "14px 20px", color: "#aaa", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
              Chiudi
            </button>
          </div>
        </>
      )}

    </div>
  );
}
