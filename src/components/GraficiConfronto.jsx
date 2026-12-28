// ─── GRAFICI DI CONFRONTO ─────────────────────────────────────────────────────
// Carichi seduta per seduta, corsa sulla stessa distanza, circuiti prima e adesso.
import { virgola } from "./NutriBase.jsx";
import { fmtClock } from "../lib/runningStats.js";
import { testoValore } from "../lib/recordCardio.js";
import { ui } from "../lib/tokens.js";

export const giornoMese = k => `${Number(k.slice(8))}/${Number(k.slice(5, 7))}`;
export const etichettaCarico = (p, zavorra) => `${zavorra && p.kg > 0 ? "+" : ""}${virgola(p.kg)}×${p.reps}`;

// Dove scrivere: l'ultimo, il più pesante, il primo, poi gli altri finché ci stanno
export function daScrivere(punti, posti = 6) {
  const n = punti.length, gap = Math.ceil(n / posti), scelti = [];
  const pesante = punti.reduce((m, p, i) => (p.kg > punti[m].kg ? i : m), 0);
  for (const i of [n - 1, pesante, 0, ...punti.map((_, j) => j)]) if (scelti.every(s => Math.abs(s - i) >= gap)) scelti.push(i);
  return scelti;
}

export function GraficoCarichi({ punti, zavorra }) {
  if (punti.length < 2) return <p style={{ margin: 0, padding: "34px 0", textAlign: "center", fontSize: 15, color: ui.t2 }}>In questo periodo serve almeno una seconda seduta.</p>;
  const v = punti.map(p => p.kg), min = Math.min(...v), salto = Math.max(...v) - min || 1;
  const x = i => 28 + i / (punti.length - 1) * 264, y = n => 112 - (n - min) / salto * 78;
  const scritti = daScrivere(punti), bordo = i => (i === 0 ? ["start", 2] : i === punti.length - 1 ? ["end", 318] : ["middle", x(i)]);
  return (
    <svg viewBox="0 0 320 156" width="100%" style={{ display: "block" }} role="img" aria-label={`Carichi: ${scritti.slice().sort((a, b) => a - b).map(i => `${giornoMese(punti[i].data)} ${etichettaCarico(punti[i], zavorra)}`).join(", ")}`}>
      <line x1="0" y1="126" x2="320" y2="126" stroke="#232327" />
      <polyline points={punti.map((p, i) => `${x(i).toFixed(1)},${y(p.kg).toFixed(1)}`).join(" ")} fill="none" stroke={ui.accent} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {punti.map((p, i) => (punti.length <= 20 || scritti.includes(i)) && <circle key={i} cx={x(i)} cy={y(p.kg)} r="4" fill={ui.accent} />)}
      {scritti.map(i => {
        const [ancora, px] = bordo(i);
        return (
          <g key={i} fontSize="13" textAnchor={ancora}>
            <text x={px} y={y(punti[i].kg) - 11} fill={ui.t1}>{etichettaCarico(punti[i], zavorra)}</text>
            <text x={px} y="146" fill={ui.t2}>{giornoMese(punti[i].data)}</text>
          </g>
        );
      })}
    </svg>
  );
}

// Quanto si è più veloci si dice al chilometro: due "5 km" non sono mai lunghi uguali
export const differenzaPasso = c => {
  const d = Math.round(c.prima.passo) - Math.round(c.poi.passo);
  return d === 0 ? "stesso passo" : `${Math.abs(d)} s al km in ${d > 0 ? "meno" : "più"}`;
};

export function CorsaPrimaEPoi({ c }) {
  const meglio = c.poi.passo < c.prima.passo;
  return (
    <div style={{ display: "grid", gridTemplateColumns: "62px auto minmax(20px, 1fr) auto", alignItems: "center", gap: "2px 10px", padding: "10px 0", fontVariantNumeric: "tabular-nums" }}>
      <span style={{ fontSize: 15, color: ui.t2 }}>{virgola(c.km)} km</span>
      <span style={{ fontSize: 20, fontWeight: 700, color: ui.t1 }}>{fmtClock(c.prima.sec)}</span>
      <span aria-hidden="true" style={{ height: 2, background: "#4E5A17" }} />
      <span style={{ fontSize: 20, fontWeight: 700, color: meglio ? ui.accent : ui.t1 }}>{fmtClock(c.poi.sec)}</span>
      <span style={{ fontSize: 13, color: ui.t2 }}>{c.intensita}</span><span style={{ fontSize: 13, color: ui.t2 }}>{giornoMese(c.prima.data)}</span>
      <span style={{ gridColumn: "3 / 5", fontSize: 13, color: ui.t2, textAlign: "right" }}>{giornoMese(c.poi.data)}, {differenzaPasso(c)}</span>
    </div>
  );
}

// Una barra per prova, più lunga = meglio, anche quando conta il tempo
export function BarreProve({ prove }) {
  const migliore = Math.max(...prove.map(p => p.forza));
  return (
    <div>
      {prove.map((p, i) => {
        const top = p.forza === migliore;
        return (
          <div key={i} style={{ padding: "7px 0" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15, marginBottom: 5 }}>
              <span style={{ color: ui.t2 }}>{giornoMese(p.data)}</span><span style={{ fontWeight: 600, color: top ? ui.accent : ui.t1 }}>{testoValore(p.v)}</span>
            </div>
            <div aria-hidden="true" style={{ height: 8, borderRadius: 4, background: "#1F2126" }}><div style={{ width: `${Math.max(3, p.forza * 100)}%`, height: 8, borderRadius: 4, background: top ? ui.accent : "#4E5A17" }} /></div>
          </div>
        );
      })}
    </div>
  );
}
