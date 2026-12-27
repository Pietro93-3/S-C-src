// ─── PROGRESS CHARTS ──────────────────────────────────────────────────────────
// Sotto-componenti di visualizzazione PURI per la dashboard "Progressi".
// Tutti SVG inline, nessuna dipendenza esterna, nessuno stato globale.
import { color, chartColor } from "../lib/tokens.js";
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

// Grafico multi-linea per l'evoluzione 1RM (squat/panca/stacco nel tempo).
// data: [{ date, squat, bench, dead }]
export function MultiLineChart({ data = [], height = 180 }) {
  if (data.length < 2) return null;
  const W = 320, H = height, padL = 34, padR = 10, padT = 10, padB = 22;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const series = [
    { key: "squat", color: chartColor.squat, label: "Squat" },
    { key: "bench", color: chartColor.bench, label: "Bench press" },
    { key: "dead", color: chartColor.dead, label: "Deadlift" },
  ];

  const allVals = data.flatMap(d => series.map(s => d[s.key]).filter(v => v > 0));
  const maxV = allVals.length ? Math.max(...allVals) : 100;
  const minV = allVals.length ? Math.min(...allVals) : 0;
  const axisMax = Math.ceil((maxV * 1.05) / 10) * 10;
  const axisMin = Math.max(0, Math.floor((minV * 0.95) / 10) * 10);
  const range = axisMax - axisMin || 1;

  const x = i => padL + (data.length === 1 ? plotW / 2 : (i / (data.length - 1)) * plotW);
  const y = v => padT + plotH - ((v - axisMin) / range) * plotH;

  const gridLines = [0, 0.25, 0.5, 0.75, 1].map(f => Math.round(axisMin + range * f));

  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ display: "block" }} preserveAspectRatio="xMidYMid meet">
      {gridLines.map((gv, i) => {
        const gy = y(gv);
        return (
          <g key={i}>
            <line x1={padL} y1={gy} x2={W - padR} y2={gy} stroke={chartColor.grid} strokeWidth={1} />
            <text x={padL - 5} y={gy + 3} fill={chartColor.axis} fontSize={9} textAnchor="end">{gv}</text>
          </g>
        );
      })}
      {series.map(s => {
        const pts = data.map((d, i) => (d[s.key] > 0 ? `${x(i).toFixed(1)},${y(d[s.key]).toFixed(1)}` : null)).filter(Boolean);
        if (pts.length < 2) return null;
        return <polyline key={s.key} points={pts.join(" ")} fill="none" stroke={s.color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />;
      })}
      {/* Legenda */}
      {series.map((s, i) => (
        <g key={s.key} transform={`translate(${padL + i * 70}, ${H - 6})`}>
          <rect width={8} height={8} y={-7} fill={s.color} rx={2} />
          <text x={12} y={0} fill={color.textSecondary} fontSize={9}>{s.label}</text>
        </g>
      ))}
    </svg>
  );
}

// Heatmap stile GitHub: griglia di settimane × giorni, intensità = numero serie.
// data: { "YYYY-MM-DD": count }
export function Heatmap({ data = {}, weeks = 26 }) {
  const days = [];
  const today = new Date();
  // Allinea alla domenica della settimana corrente
  const end = new Date(today);
  for (let i = weeks * 7 - 1; i >= 0; i--) {
    const d = new Date(end);
    d.setDate(d.getDate() - i);
    const p = n => String(n).padStart(2, "0");
    const key = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    days.push({ key, count: data[key] || 0, dow: d.getDay(), month: d.getMonth() });
  }

  const maxCount = Math.max(1, ...Object.values(data));
  const colorFor = c => {
    if (!c) return color.surface2;
    const t = c / maxCount;
    if (t > 0.75) return "#CFEF32";
    if (t > 0.5) return "#9bc424";
    if (t > 0.25) return "#5f7a1a";
    return "#3a4a14";
  };

  const cell = 11, gap = 2;
  const cols = Math.ceil(days.length / 7);
  const W = cols * (cell + gap);
  const H = 7 * (cell + gap);

  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ display: "block", maxHeight: 110 }} preserveAspectRatio="xMinYMid meet">
      {days.map((d, i) => {
        const col = Math.floor(i / 7);
        const row = i % 7;
        return (
          <rect key={d.key} x={col * (cell + gap)} y={row * (cell + gap)} width={cell} height={cell} rx={2}
            fill={colorFor(d.count)}>
            <title>{d.key}: {d.count} serie</title>
          </rect>
        );
      })}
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
