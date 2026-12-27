// ─── ANALISI CORSA (UI) ───────────────────────────────────────────────────────
// RunningAnalysis: pannello di sola lettura con passo, velocità, livello e
// proiezioni di gara. RunningLog: input km + tempo (min/sec) con analisi inline,
// usato nella card di condizionamento del diario.
import { CampoNumero } from "./CampoNumero.jsx";
import { useState } from "react";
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

const field = { background: "#242428", border: "1px solid #3A3A40", borderRadius: 8, color: "#fff", fontSize: 16, padding: "9px 11px", fontFamily: "inherit", boxSizing: "border-box", width: "100%" };

// Blocco input per il diario: km + min + sec → salva { km, sec } e mostra l'analisi.
export function RunningLog({ initial, onSave, cbi = true }) {
  const [aperto, setAperto] = useState(!!initial);
  const [km, setKm] = useState(initial?.km != null ? String(initial.km) : "");
  const [min, setMin] = useState(initial?.sec != null ? String(Math.floor(initial.sec / 60)) : "");
  const [sec, setSec] = useState(initial?.sec != null ? String(initial.sec % 60) : "");

  const kmN = Number(String(km).replace(",", "."));
  const totalSec = (Number(min) || 0) * 60 + (Number(sec) || 0);
  const valido = kmN > 0 && totalSec > 0;

  if (!aperto) {
    return (
      <button onClick={() => setAperto(true)}
        style={{ marginTop: 10, width: "100%", background: "transparent", border: `1px solid ${BLU}55`, borderRadius: 8, color: BLU, fontSize: 12, fontWeight: 700, padding: "9px", cursor: "pointer", fontFamily: "inherit" }}>
        Registra la corsa (km e tempo)
      </button>
    );
  }

  return (
    <div style={{ marginTop: 10 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
        <div style={{ flex: 1.2 }}>
          <div style={{ fontSize: 11, color: "#A1A1AA", marginBottom: 5 }}>Distanza (km)</div>
          <CampoNumero min={0} step={0.1} placeholder="es. 8"
            value={km} onChange={e => setKm(e.target.value)} style={field} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 11, color: "#A1A1AA", marginBottom: 5 }}>Minuti</div>
          <input type="number" inputMode="numeric" min={0} max={600} placeholder="45"
            value={min} onChange={e => setMin(e.target.value)} style={field} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 11, color: "#A1A1AA", marginBottom: 5 }}>Secondi</div>
          <input type="number" inputMode="numeric" min={0} max={59} placeholder="12"
            value={sec} onChange={e => setSec(e.target.value)} style={field} />
        </div>
      </div>

      {valido && <RunningAnalysis km={kmN} totalSec={totalSec} cbi={cbi} />}

      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        <button onClick={() => onSave(null)}
          style={{ background: "transparent", color: "#888", border: "1px solid #3A3A40", borderRadius: 8, padding: "9px 14px", fontWeight: 600, fontSize: 12.5, cursor: "pointer", fontFamily: "inherit" }}>
          Rimuovi
        </button>
        <button onClick={() => valido && onSave({ km: Math.round(kmN * 100) / 100, sec: totalSec })} disabled={!valido}
          style={{ flex: 1, background: valido ? BLU : "#222226", color: valido ? "#08121a" : "#555", border: "none", borderRadius: 8, padding: "9px", fontWeight: 800, fontSize: 13, cursor: valido ? "pointer" : "default", fontFamily: "inherit" }}>
          Salva corsa
        </button>
      </div>
    </div>
  );
}
