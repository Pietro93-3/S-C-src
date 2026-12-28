// ─── PROGRESS CHARTS ──────────────────────────────────────────────────────────
// Sotto-componenti di visualizzazione PURI per la dashboard "Progressi".
// Tutti SVG inline, nessuna dipendenza esterna, nessuno stato globale.
import { color, ui } from "../lib/tokens.js";
// Ricevono dati già calcolati (da progressStats.js) e li disegnano.

// Sparkline minimale per il hero: mostra l'andamento del totale.
// `minRange` è l'escursione minima rappresentata sull'asse verticale. Serve per
// le misure che oscillano poco: peso e girovita variano di qualche decimo, e con
// la scala automatica quei decimi riempiono tutta l'altezza facendo sembrare una
// catena montuosa quello che è un dato sostanzialmente piatto.
export function Sparkline({ values = [], color = "#CFEF32", width = 120, height = 32, minRange = 0 }) {
  const pts = values.filter(v => Number.isFinite(v));
  if (pts.length < 2) return null;
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const range = Math.max(max - min, minRange) || 1;
  // Quando è minRange a decidere l'altezza, i dati vanno centrati: altrimenti la
  // linea resterebbe appiccicata al fondo del riquadro.
  const base = (min + max) / 2 - range / 2;
  const stepX = width / (pts.length - 1);
  const coords = pts.map((v, i) => {
    const x = i * stepX;
    const y = height - ((v - base) / range) * (height - 4) - 2;
    return [x, y];
  });
  const d = coords.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const areaD = `${d} L${width},${height} L0,${height} Z`;
  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" style={{ display: "block" }}>
      <path d={areaD} fill={color} opacity={0.12} />
      <path d={d} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={coords[coords.length - 1][0]} cy={coords[coords.length - 1][1]} r={2.5} fill={color} />
    </svg>
  );
}

// Barra di progresso verso il livello successivo.
export function LevelBar({ pct = 0, color = "#CFEF32" }) {
  const w = Math.max(0, Math.min(100, pct));
  return (
    <div style={{ height: 8, background: "#2A2A2E", borderRadius: 4, overflow: "hidden" }}>
      <div style={{ width: `${w}%`, height: "100%", background: color, borderRadius: 4, transition: "width 0.4s ease" }} />
    </div>
  );
}

// Una colonna per settimana, l'ultima è quella in corso. dati: [{ inizio, v }]
export function BarreSettimane({ dati }) {
  const max = Math.max(...dati.map(s => s.v), 1);
  return (
    <>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${dati.length}, minmax(0, 1fr))`, gap: dati.length > 8 ? 4 : 8, alignItems: "end", textAlign: "center", fontSize: dati.length > 8 ? 13 : 15 }}>
        {dati.map((s, i) => {
          const attuale = i === dati.length - 1;
          return <div key={s.inizio} style={{ color: attuale ? ui.t1 : ui.t2, fontWeight: attuale ? 700 : 400 }}>{String(dati.length > 8 ? Math.round(s.v) : s.v).replace(".", ",")}<div style={{ marginTop: 6, height: Math.max(3, s.v / max * 104), borderRadius: 6, background: attuale ? ui.accent : "#4E5A17" }} /></div>;
        })}
      </div>
      <div style={{ marginTop: 8, display: "flex", justifyContent: "space-between", fontSize: 15, color: ui.t2 }}><span>dal {new Date(dati[0].inizio + "T12:00:00").toLocaleDateString("it-IT", { day: "numeric", month: "short" })}</span><span>questa</span></div>
    </>
  );
}
