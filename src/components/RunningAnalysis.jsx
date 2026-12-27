// ─── ANALISI CORSA (UI) ───────────────────────────────────────────────────────
// RunningAnalysis: pannello di sola lettura con passo, velocità, livello e
// proiezioni di gara.
import { runningStats, fmtClock, fmtPace } from "../lib/runningStats.js";

const BLU = "#58A6FF";

export function RunningAnalysis({ km, totalSec, cbi = false }) {
  const s = runningStats(km, totalSec);
  if (!s) return null;
  return (
    <div style={{ marginTop: 10, background: "#0A0A0B", border: "1px solid #1e2a30", borderRadius: 10, padding: 12 }}>
      {/* Passo + velocità */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 12 }}>
        <div style={{ background: "#101418", borderRadius: 8, padding: "10px 12px" }}>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 30, fontWeight: 600, color: BLU, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{fmtPace(s.paceSecPerKm)}</div>
          <div style={{ fontSize: 10.5, color: "#71717A", marginTop: 4, textTransform: "uppercase", letterSpacing: 0.5 }}>Passo · min/km</div>
        </div>
        <div style={{ background: "#101418", borderRadius: 8, padding: "10px 12px" }}>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 30, fontWeight: 600, color: BLU, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{s.speedKmh.toFixed(1)}</div>
          <div style={{ fontSize: 10.5, color: "#71717A", marginTop: 4, textTransform: "uppercase", letterSpacing: 0.5 }}>Velocità · km/h</div>
        </div>
      </div>

      {/* Livello di forma */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
        <span style={{ fontSize: 10, fontWeight: 800, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.6 }}>Livello</span>
        <span style={{ fontSize: 11.5, fontWeight: 800, color: s.level.colore, border: `1px solid ${s.level.colore}`, borderRadius: 6, padding: "2px 8px" }}>{s.level.label}</span>
      </div>
      <div style={{ fontSize: 11.5, color: "#9aa0a6", lineHeight: 1.5, marginBottom: 12 }}>{s.level.desc}</div>

      {/* Proiezioni di gara */}
      <div style={{ fontSize: 10, fontWeight: 800, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 4 }}>Proiezioni di gara</div>
      <div style={{ background: "#101418", borderRadius: 8, overflow: "hidden" }}>
        {s.projections.map((p, i) => (
          <div key={p.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 12px", borderBottom: i < s.projections.length - 1 ? "1px solid #1a2026" : "none" }}>
            <span style={{ fontSize: 12.5, color: "#ddd" }}>{p.label}</span>
            <span style={{ fontSize: 13.5, fontWeight: 800, color: "#eee", fontVariantNumeric: "tabular-nums" }}>{fmtClock(p.sec)}</span>
          </div>
        ))}
      </div>
      <div style={{ fontSize: 10.5, color: "#5f5e5a", lineHeight: 1.5, marginTop: 8 }}>
        Stima teorica (formula di Riegel), assume uno sforzo costante da gara.
        {cbi ? " Se questa era una corsa lenta (CBI), il tuo potenziale in gara è più alto di così." : ""}
      </div>
    </div>
  );
}
