// ─── GRAFICI E RIGHE DELLE PAGINE DI ANDAMENTO ────────────────────────────────
import { ui } from "../lib/tokens.js";

const W = 320, H = 168, ALTO = 10, BASSO = 24, DESTRA = 44;
const data = k => `${Number(k.slice(8))}/${Number(k.slice(5, 7))}`;
const cifre = { fontVariantNumeric: "tabular-nums" };

function Griglia({ y, tacche, formato, chiavi, x }) {
  const n = chiavi.length, scelti = [...new Set([0, Math.round((n - 1) / 2), n - 1])];
  return (
    <>
      {tacche.map((v, i) => (
        <g key={i}>
          <line x1="0" y1={y(v)} x2={W - DESTRA} y2={y(v)} stroke="#232327" strokeWidth="1" />
          <text x={W} y={y(v) + 4} fontSize="13" fill={ui.t2} textAnchor="end" style={cifre}>{formato(v)}</text>
        </g>
      ))}
      {scelti.map((i, n1) => (
        <text key={i} x={x(i)} y={H - 4} fontSize="13" fill={ui.t2} textAnchor={n1 === 0 ? "start" : n1 === scelti.length - 1 ? "end" : "middle"}>{data(chiavi[i])}</text>
      ))}
    </>
  );
}

// punti: [{ key, v, grezzo }]. `banda` è il margine della stima, sopra e sotto la linea.
export function GraficoLinea({ punti, formato, etichetta, banda = 0, respiro = 0.4 }) {
  if (punti.length < 2) return null;
  const grezzi = punti.map((p, i) => ({ i, g: p.grezzo })).filter(p => p.g != null);
  const valori = [...grezzi.map(p => p.g), ...punti.flatMap(p => [p.v - banda, p.v + banda])];
  const min = Math.min(...valori), max = Math.max(...valori), aria = Math.max(respiro, (max - min) * 0.15);
  const lo = min - aria, hi = max + aria;
  const x = i => (i / (punti.length - 1)) * (W - DESTRA - 4) + 2;
  const y = v => ALTO + (1 - (v - lo) / (hi - lo)) * (H - ALTO - BASSO);
  const riga = (d = 0) => punti.map((p, i) => `${x(i).toFixed(1)},${y(p.v + d).toFixed(1)}`);
  const ultimo = punti.length - 1;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block", overflow: "visible" }} role="img" aria-label={etichetta}>
      <Griglia y={y} x={x} tacche={[hi, (hi + lo) / 2, lo]} formato={formato} chiavi={punti.map(p => p.key)} />
      {banda > 0 && <polygon points={[...riga(banda), ...riga(-banda).reverse()].join(" ")} fill={ui.accent} opacity="0.12" />}
      {grezzi.map(p => <circle key={p.i} cx={x(p.i)} cy={y(p.g)} r="2" fill={ui.t1} opacity="0.3" />)}
      <polyline points={riga().join(" ")} fill="none" stroke={ui.accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={x(ultimo)} cy={y(punti[ultimo].v)} r="4" fill={ui.accent} />
    </svg>
  );
}

// Un giorno non segnato resta vuoto; un digiuno anche, ma conta nella media.
export function GraficoBarre({ serie, obiettivo, etichetta }) {
  const valori = serie.map(g => g.kcal).filter(v => v > 0);
  if (!valori.length) return null;
  const max = Math.max(...valori, obiettivo || 0) * 1.08;
  const passo = (W - DESTRA) / serie.length, x = i => (i === serie.length - 1 ? W - DESTRA : i ? (i + 0.5) * passo : 0);
  const y = v => ALTO + (1 - v / max) * (H - ALTO - BASSO);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block", overflow: "visible" }} role="img" aria-label={etichetta}>
      <Griglia y={y} x={x} tacche={obiettivo > 0 ? [obiettivo, 0] : [max, 0]} formato={v => Math.round(v)} chiavi={serie.map(g => g.k)} />
      {serie.map((g, i) => g.kcal > 0 && (
        <rect key={g.k} x={i * passo + passo * 0.15} y={y(g.kcal)} width={passo * 0.7} height={Math.max(1, H - BASSO - y(g.kcal))} rx={Math.min(3, passo * 0.2)} fill="#6E747D" />
      ))}
      {obiettivo > 0 && <line x1="0" y1={y(obiettivo)} x2={W - DESTRA} y2={y(obiettivo)} stroke={ui.accent} strokeWidth="2" strokeDasharray="5 4" />}
    </svg>
  );
}

export function Grande({ valore, unita, sotto }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 7 }}>
        <span style={{ fontSize: 34, lineHeight: 1.1, fontWeight: 700, letterSpacing: "-0.03em", color: ui.t1, ...cifre }}>{valore}</span>
        <span style={{ fontSize: 15, color: ui.t2 }}>{unita}</span>
      </div>
      {sotto && <div style={{ marginTop: 4, fontSize: 15, lineHeight: 1.5, color: ui.t2 }}>{sotto}</div>}
    </div>
  );
}

export function Dato({ nome, valore, sotto, ultima }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14, minHeight: 52, padding: "8px 0", boxSizing: "border-box", borderBottom: ultima ? "none" : `1px solid ${ui.hairline}` }}>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: "block", fontSize: 15, color: ui.t1 }}>{nome}</span>
        {sotto && <span style={{ display: "block", marginTop: 2, fontSize: 13, lineHeight: 1.4, color: ui.t2 }}>{sotto}</span>}
      </span>
      <span style={{ fontSize: 15, fontWeight: 600, color: ui.t1, whiteSpace: "nowrap", ...cifre }}>{valore}</span>
    </div>
  );
}

export const mancaDati = stima => (stima?.motivo ? `${stima.motivo[0].toUpperCase()}${stima.motivo.slice(1)}.` : "Servono ancora un po' di dati.");
