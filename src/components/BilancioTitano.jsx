// ─── BILANCIO DI FINE CICLO (Titano 3) ────────────────────────────────────────
// Solo per chi ha in diario un vecchio ciclo di quel protocollo appena finito.
import { useMemo } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { nomeEn } from "../lib/nomiEsercizi.js";
import { epley } from "../lib/calc.js";
import { LIFT_META } from "../data/operator.js";
import { cardUi, tabularNums } from "../lib/tokens.js";

const CARD = { ...cardUi };

export function BilancioTitano() {
  const { operatorState, setOperatorState, sessions, setProfile, setView, todayKeyNow } = useAppContext();
  const today = todayKeyNow();

  const bilancio = useMemo(() => {
    if (!operatorState || operatorState.bilancioConsumato) return null;
    const tmMap = operatorState.trainingMax || {};
    if (Object.keys(tmMap).length === 0) return null;
    const opSess = Object.entries(sessions).filter(([d, s]) =>
      s?.fromHybrid && (s.tipoHybrid || "").startsWith("operator") &&
      d >= (operatorState.startDate || "")
    );
    if (opSess.length === 0) return null;
    const lastDate = opSess.map(([d]) => d).sort().pop();
    if (!today || lastDate >= today) return null;
    const bwOp = Number(operatorState.pesoCorporeo) || 0;
    const best = {};
    opSess.forEach(([, s]) => (s.sessione || []).forEach(ex => {
      if (!ex.lift || !(ex.lift in tmMap)) return;
      const wbw = !!LIFT_META[ex.lift]?.wbw;
      (ex.serie || []).forEach(sr => {
        if (sr.daFare || !(sr.eseguita === true || (sr.eseguita === undefined && Number(sr.kg) > 0))) return;
        let kg = Number(sr.kg); const reps = Number(sr.reps);
        if (!kg || !reps) return;
        if (wbw && bwOp > 0) kg += bwOp;
        const e = epley(kg, reps);
        if (e && e > (best[ex.lift] || 0)) best[ex.lift] = Math.round(e * 2) / 2;
      });
    }));
    const rows = Object.entries(tmMap).map(([lift, tmv]) => ({
      lift, label: nomeEn(LIFT_META[lift]?.label) || lift, tm: tmv,
      est: best[lift] || 0, delta: best[lift] ? Math.round(best[lift] - tmv) : null,
    }));
    if (!rows.some(r => r.est > 0)) return null;
    const totale = rows.reduce((a, r) => a + (r.delta > 0 ? r.delta : 0), 0);
    return { rows, totale, lastDate, settimane: operatorState.durataSettimane };
  }, [operatorState, sessions, today]);

  const PROFILE_RM_FIELDS = { squat: "squat1rm", bench: "bench1rm", dead: "dead1rm", military: "military1rm" };
  const aggiornaTMeRiparti = () => {
    if (!bilancio) return;
    setProfile(p => {
      const next = { ...p };
      bilancio.rows.forEach(r => {
        const f = PROFILE_RM_FIELDS[r.lift];
        if (f && r.est > 0 && r.est > (Number(p[f]) || 0)) next[f] = Math.round(r.est);
      });
      return next;
    });
    setOperatorState({ ...operatorState, bilancioConsumato: true });
    setView("feedback"); // i carichi nuovi si usano creando un protocollo
  };
  const ignoraBilancio = () => setOperatorState({ ...operatorState, bilancioConsumato: true });

  if (!bilancio) return null;
  return (
        <div style={{ ...CARD, border: "1px solid rgba(207,240,50,0.3)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <span style={{ fontSize: 17, fontWeight: 650, color: "#CFEF32", letterSpacing: "-0.015em" }}>Bilancio Titano 3</span>
            <span style={{ fontSize: 13, color: "#8B9199" }}>
              {bilancio.settimane} sett. · {(() => { const [, mm, dd] = bilancio.lastDate.split("-"); return `${Number(dd)}/${Number(mm)}`; })()}
            </span>
          </div>
          <div style={{ fontSize: 13, color: "#8B9199", margin: "2px 0 10px" }}>TM di partenza → 1RM stimato a fine ciclo</div>
          {bilancio.rows.map(r => (
            <div key={r.lift} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: "1px solid #222226" }}>
              <span style={{ fontSize: 13, color: "#F2F3F5" }}>{r.label}</span>
              <span style={{ fontSize: 13, color: "#F2F3F5", ...tabularNums }}>
                {r.tm} → <span style={{ fontWeight: 700 }}>{r.est > 0 ? r.est : "—"}</span> kg
                {r.delta != null && (
                  <span style={{ fontSize: 13, fontWeight: 700, marginLeft: 5, color: r.delta > 0 ? "#3FB950" : r.delta < 0 ? "#F0883E" : "#8B9199" }}>
                    {r.delta > 0 ? `+${r.delta}` : r.delta < 0 ? r.delta : "="}
                  </span>
                )}
              </span>
            </div>
          ))}
          {bilancio.totale > 0 && (
            <div style={{ marginTop: 10, background: "rgba(63,185,80,0.08)", border: "1px solid rgba(63,185,80,0.25)", borderRadius: 8, padding: "8px 10px", fontSize: 13, lineHeight: 1.5 }}>
              <span style={{ color: "#3FB950", fontWeight: 700 }}>+{bilancio.totale} kg totali</span>
              <span style={{ color: "#8B9199" }}> — il ciclo ha funzionato. Aggiorna i TM e riparti.</span>
            </div>
          )}
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <button onClick={aggiornaTMeRiparti}
              style={{ flex: 1, background: "#CFEF32", color: "#1a1a00", border: "none", borderRadius: 8, padding: "9px 0", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
              Aggiorna TM e ricomincia
            </button>
            <button onClick={ignoraBilancio}
              style={{ background: "transparent", color: "#A3A9B1", border: "1px solid #3A3A40", borderRadius: 8, padding: "9px 14px", fontWeight: 600, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
              Ignora
            </button>
          </div>
        </div>
  );
}
