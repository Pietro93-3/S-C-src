// ─── BILANCIO ENERGETICO ──────────────────────────────────────────────────────
// Quanto hai mangiato contro due riferimenti diversi, in due schede:
//
//   Dispendio  — quanto hai mangiato contro quanto consumi davvero. Dice se stai
//                ingrassando o dimagrendo, a prescindere da cosa avevi deciso.
//   Obiettivo  — quanto hai mangiato contro il target che ti sei dato. Dice se
//                stai seguendo il piano.
//
// Sono due domande diverse e vanno tenute separate: si può rispettare il piano
// alla lettera e non perdere peso, se il piano è tarato male. È esattamente il
// caso che il dispendio adattivo esiste per scoprire.
import { kcalGiorno } from "../lib/nutrizione.js";
import { useMemo, useState } from "react";
import { ui, radiusUi, spaceUi, typeUi } from "../lib/tokens.js";
import { r0 } from "../lib/nutrizione.js";
import { Periodo } from "./NutriDispendio.jsx";

const BARRE = "#5B8DFF", DISP = "#D9713C", OBI = "#E5A93B";
const T1 = ui.t1, T2 = ui.t2, T3 = ui.t3;
const BLU = ui.blue, ARANCIO = ui.orange, VERDE = ui.green;

const dataIt = k => new Date(k + "T00:00:00").toLocaleDateString("it-IT", { day: "numeric", month: "short" });
const giornoIt = k => new Date(k + "T00:00:00").toLocaleDateString("it-IT", { weekday: "short" });

// ─── Grafico: barre delle calorie + linea del riferimento ─────────────────────
function GraficoBilancio({ punti, colore }) {
  if (!punti.length) return null;
  const W = 320, H = 168, padT = 10, padB = 22, padR = 42;

  const valori = punti.flatMap(p => [p.kcal, p.rif]).filter(v => v > 0);
  if (!valori.length) return null;
  const max = Math.max(...valori) * 1.12;
  const x = i => (i / Math.max(1, punti.length)) * (W - padR);
  const larghezza = Math.max(3, ((W - padR) / punti.length) * 0.58);
  const y = v => padT + (1 - v / max) * (H - padT - padB);
  const tick = [max, max / 2, 0];
  const passo = Math.max(1, Math.floor(punti.length / 7));

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} style={{ display: "block", overflow: "visible" }}
      role="img" aria-label="Calorie registrate confrontate col riferimento">
      {tick.map((v, i) => (
        <g key={i}>
          <line x1="0" y1={y(v)} x2={W - padR} y2={y(v)} stroke="#232327" strokeWidth="1"
            strokeDasharray={i < 2 ? "3 3" : undefined} />
          <text x={W - padR + 7} y={y(v) + 3.5} fontSize="12" fill={T3} style={{ fontVariantNumeric: "tabular-nums" }}>
            {r0(v)}
          </text>
        </g>
      ))}

      {/* barre: i giorni senza diario restano vuoti invece di valere zero */}
      {punti.map((p, i) => p.kcal > 0 && (
        <rect key={p.key} x={x(i) + larghezza * 0.2} y={y(p.kcal)}
          width={larghezza} height={Math.max(1, H - padB - y(p.kcal))}
          fill={BARRE} rx="2" opacity={p.sopra ? 1 : 0.85} />
      ))}

      {/* riferimento tratteggiato: è una soglia, non un percorso */}
      <path d={punti.map((p, i) => `${i ? "L" : "M"}${(x(i) + larghezza * 0.7).toFixed(1)},${y(p.rif).toFixed(1)}`).join(" ")}
        fill="none" stroke={colore} strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round" />

      {punti.filter((_, i) => i % passo === 0).slice(0, 7).map(p => {
        const i = punti.indexOf(p);
        return <text key={p.key} x={x(i) + larghezza * 0.7} y={H - 4} fontSize="12" fill={T3} textAnchor="middle">
          {giornoIt(p.key)}
        </text>;
      })}
    </svg>
  );
}

// ─── Vista ────────────────────────────────────────────────────────────────────

export function BilancioTab({ stima, foodLog, target, oggiKey }) {
  const [vista, setVista] = useState("dispendio");   // dispendio | obiettivo
  const [periodo, setPeriodo] = useState(7);

  const versoDispendio = vista === "dispendio";

  const punti = useMemo(() => {
    if (!stima?.pronto) return [];
    const serie = periodo === 0 ? stima.serie : stima.serie.slice(-periodo);
    return serie.map(p => {
      const kcal = (foodLog[p.key] || []).reduce((s, v) => s + (Number(v.kcal) || 0), 0);
      const rif = versoDispendio ? p.tdee : target;
      return { key: p.key, kcal, rif, sopra: kcal > rif, segnato: kcalGiorno(foodLog[p.key]) != null };
    });
  }, [stima, foodLog, periodo, versoDispendio, target]);

  if (!stima?.pronto) {
    return (
      <div style={{ background: ui.card, borderRadius: radiusUi.card, padding: spaceUi.card }}>
        <div style={{ ...typeUi.section, color: T1, marginBottom: 10 }}>Bilancio energetico</div>
        <div style={{ ...typeUi.meta, color: T2, lineHeight: 1.6 }}>
          {stima?.motivo ? stima.motivo[0].toUpperCase() + stima.motivo.slice(1) + "." : "Dati insufficienti."}
        </div>
      </div>
    );
  }

  // Scarto medio sul periodo mostrato: solo i giorni con il diario compilato,
  // perché un giorno non registrato non è un giorno a zero calorie.
  const conDiario = punti.filter(p => p.segnato);
  const scartoMedio = conDiario.length
    ? Math.round(conDiario.reduce((s, p) => s + (p.kcal - p.rif), 0) / conDiario.length)
    : null;

  const PERIODI = [[7, "1S"], [30, "1M"], [90, "3M"], [180, "6M"], [365, "1A"], [0, "Tutto"]];
  const periodiUtili = PERIODI.filter(([v]) => v === 0 || v <= stima.giorni + 30);

  // Scarto su più orizzonti.
  const orizzonti = [3, 7, 14, 30, 90].map(n => {
    const serie = stima.serie.slice(-n);
    if (stima.serie.length < n) return { n, pronto: false };
    const g = serie
      .map(p => {
        const kcal = kcalGiorno(foodLog[p.key]);
        return kcal != null ? kcal - (versoDispendio ? p.tdee : target) : null;
      })
      .filter(v => v != null);
    if (g.length < Math.max(2, n * 0.3)) return { n, pronto: false };
    return { n, pronto: true, scarto: Math.round(g.reduce((a, b) => a + b, 0) / g.length) };
  });

  const soglia = 80;
  const etichetta = s => versoDispendio
    ? (Math.abs(s) < soglia ? "in pari" : s > 0 ? "surplus" : "deficit")
    : (Math.abs(s) < soglia ? "in linea" : s > 0 ? "sopra" : "sotto");
  const colore = s => (Math.abs(s) < soglia ? VERDE : s > 0 ? ARANCIO : BLU);

  return (
    <>
      {/* ── Due schede ────────────────────────────────────────────────────── */}
      <div style={{ display: "flex", gap: 0, marginBottom: 20, borderBottom: `1px solid ${ui.hairline}` }}>
        {[["dispendio", "Dispendio"], ["obiettivo", "Obiettivo"]].map(([id, label]) => {
          const sel = vista === id;
          return (
            <button key={id} onClick={() => setVista(id)}
              style={{
                flex: 1, background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit",
                padding: "10px 0 12px", fontSize: 15, fontWeight: sel ? 650 : 450,
                color: sel ? T1 : T3, borderBottom: `2px solid ${sel ? T1 : "transparent"}`,
                marginBottom: -1, transition: "color 180ms ease-out",
              }}>
              {label}
            </button>
          );
        })}
      </div>

      {/* ── Scarto medio ──────────────────────────────────────────────────── */}
      <div style={{ ...typeUi.meta, color: T3 }}>
        {versoDispendio ? "Scarto medio dal dispendio" : "Scarto medio dall'obiettivo"}
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 5, marginTop: 3 }}>
        <span style={{ fontSize: 34, fontWeight: 650, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums",
          color: scartoMedio == null ? T3 : colore(scartoMedio) }}>
          {scartoMedio == null ? "—" : `${scartoMedio > 0 ? "+" : ""}${scartoMedio}`}
        </span>
        <span style={{ ...typeUi.meta, color: T3 }}>kcal al giorno</span>
      </div>
      <div style={{ ...typeUi.meta, color: T3, marginTop: 4, marginBottom: 18 }}>
        {punti.length ? `${dataIt(punti[0].key)} – ${dataIt(punti[punti.length - 1].key)}` : ""}
      </div>

      <GraficoBilancio punti={punti} colore={versoDispendio ? DISP : OBI} />

      <div style={{ display: "flex", justifyContent: "center", marginTop: 18, marginBottom: 14 }}>
        <Periodo valore={periodo} onChange={setPeriodo} opzioni={periodiUtili} />
      </div>

      <div style={{ display: "flex", justifyContent: "center", gap: 20, flexWrap: "wrap",
        background: ui.card, borderRadius: radiusUi.tight, padding: "12px 14px", marginBottom: spaceUi.block }}>
        <span style={{ ...typeUi.meta, color: T2, display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 9, height: 11, borderRadius: 2, background: BARRE }} /> Calorie
        </span>
        <span style={{ ...typeUi.meta, color: T2, display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 14, height: 2, borderRadius: 999,
            backgroundImage: `repeating-linear-gradient(90deg, ${versoDispendio ? DISP : OBI} 0 4px, transparent 4px 7px)` }} />
          {versoDispendio ? "Dispendio" : "Obiettivo"}
        </span>
      </div>

      {/* ── Dati e analisi ────────────────────────────────────────────────── */}
      <div style={{ fontSize: 20, fontWeight: 650, color: T1, letterSpacing: "-0.02em", marginBottom: 14 }}>
        Dati e analisi
      </div>

      <div style={{ background: ui.card, borderRadius: radiusUi.card, padding: spaceUi.card, marginBottom: spaceUi.gap }}>
        <div style={{ ...typeUi.section, color: T1, marginBottom: 14 }}>
          {versoDispendio ? "Rispetto al dispendio" : "Rispetto all'obiettivo"}
        </div>
        {orizzonti.map((o, i) => (
          <div key={o.n} style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 0",
            borderTop: i > 0 ? `1px solid ${ui.hairline}` : "none" }}>
            <span style={{ ...typeUi.meta, color: T3, width: 54, flexShrink: 0 }}>{o.n} giorni</span>
            <span style={{ flex: 1, fontSize: 15, fontWeight: 550, color: o.pronto ? T1 : T3,
              fontVariantNumeric: "tabular-nums" }}>
              {o.pronto ? `${o.scarto > 0 ? "+" : ""}${o.scarto} kcal` : "—"}
            </span>
            <span style={{ ...typeUi.meta, color: o.pronto ? colore(o.scarto) : T3, flexShrink: 0 }}>
              {o.pronto ? etichetta(o.scarto) : "in attesa"}
            </span>
          </div>
        ))}
      </div>

      <div style={{ ...typeUi.meta, color: T3, lineHeight: 1.65, padding: "0 2px 16px" }}>
        {versoDispendio
          ? "Il confronto col dispendio dice se stai davvero ingrassando o dimagrendo, a prescindere da cosa avevi deciso."
          : "Il confronto con l'obiettivo dice se stai seguendo il piano. Si può rispettarlo alla lettera e non perdere peso, se il piano è tarato male: per quello serve l'altra scheda."}
      </div>
    </>
  );
}
