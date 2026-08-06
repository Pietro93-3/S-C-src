// ─── APPROFONDIMENTI ──────────────────────────────────────────────────────────
// L'indice degli approfondimenti: quattro card, ognuna porta alla sua pagina.
// Non ripete i dati del cruscotto, li indicizza.
import { ui, radiusUi, spaceUi, typeUi } from "../lib/tokens.js";
import { r0, r1 } from "../lib/nutrizione.js";
import { giorniPrima } from "../lib/dateKeys.js";

const C_KCAL = "#CFEF32", C_PESO = "#8B71EE", C_BIL = "#D9713C", C_OBI = "#3FB950";

// ─── Grafichini ───────────────────────────────────────────────────────────────
function Linea({ valori, colore, punti = false }) {
  const p = valori.filter(Number.isFinite);
  if (p.length < 2) return <span style={{ display: "block", height: 34 }} />;
  const min = Math.min(...p), max = Math.max(...p);
  const span = Math.max(0.001, max - min);
  const x = i => (i / (p.length - 1)) * 100;
  const y = v => 28 - ((v - min) / span) * 22;
  return (
    <svg viewBox="0 0 100 34" width="100%" height="34" preserveAspectRatio="none"
      aria-hidden="true" style={{ display: "block", overflow: "visible" }}>
      <path d={p.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}
        fill="none" stroke={colore} strokeWidth="2" vectorEffect="non-scaling-stroke"
        strokeLinecap="round" strokeLinejoin="round" />
      {punti && p.map((v, i) => (
        <circle key={i} cx={x(i)} cy={y(v)} r="2.6" fill={ui.card} stroke={colore}
          strokeWidth="2" vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  );
}

// Linea tratteggiata: per il bilancio, dove il valore è una soglia e non un
// andamento — il tratteggio dice "questo è un livello", non "questo è un percorso".
function Tratteggio({ colore }) {
  return (
    <span style={{ display: "flex", alignItems: "center", height: 34 }}>
      <span style={{ flex: 1, height: 3, borderRadius: 999,
        backgroundImage: `repeating-linear-gradient(90deg, ${colore} 0 7px, transparent 7px 13px)` }} />
    </span>
  );
}

function BarraObiettivo({ quota }) {
  return (
    <span style={{ display: "flex", alignItems: "center", height: 34 }}>
      <span style={{ flex: 1, height: 16, background: "rgba(255,255,255,.07)", borderRadius: 5, overflow: "hidden" }}>
        <span style={{ display: "block", width: `${Math.min(100, Math.max(0, quota * 100))}%`, height: "100%", background: C_OBI, borderRadius: 5 }} />
      </span>
    </span>
  );
}

// ─── Card ─────────────────────────────────────────────────────────────────────
function CardGrande({ titolo, periodo, valore, unita, onClick, children }) {
  return (
    <button onClick={onClick} disabled={!onClick}
      style={{
        background: ui.card, borderRadius: radiusUi.card, border: "none",
        padding: 18, textAlign: "left", fontFamily: "inherit", width: "100%",
        cursor: onClick ? "pointer" : "default",
        display: "flex", flexDirection: "column", minWidth: 0,
      }}>
      <span style={{ fontSize: 17, fontWeight: 650, color: ui.t1, letterSpacing: "-0.018em", lineHeight: 1.2 }}>{titolo}</span>
      <span style={{ ...typeUi.meta, color: ui.t3, marginTop: 3 }}>{periodo}</span>
      <span style={{ display: "block", margin: "14px 0 12px" }}>{children}</span>
      <span style={{ height: 1, background: "rgba(255,255,255,.06)", display: "block" }} />
      <span style={{ display: "flex", alignItems: "baseline", gap: 5, marginTop: 12 }}>
        <span style={{ fontSize: 20, fontWeight: 650, color: ui.t1, letterSpacing: "-0.025em", fontVariantNumeric: "tabular-nums" }}>
          {valore}
        </span>
        {unita && <span style={{ ...typeUi.meta, color: ui.t3 }}>{unita}</span>}
        {onClick && <span style={{ marginLeft: "auto", color: ui.t4, fontSize: 16, lineHeight: 1 }}>›</span>}
      </span>
    </button>
  );
}

// ─── Pagina ───────────────────────────────────────────────────────────────────

export function ApprofondimentiTab({ stima, foodLog, bwLog, oggiKey, ritmoPctSett, onVai }) {
  const giorni7 = Array.from({ length: 7 }, (_, i) => giorniPrima(oggiKey, 6 - i));

  const serieDispendio = stima?.pronto ? stima.serie.slice(-7).map(p => p.tdee) : [];
  const seriePeso = stima?.pronto ? stima.serie.slice(-7).map(p => p.pesoTrend) : [];

  // Bilancio: quanto sopra o sotto il dispendio sei stato in media.
  const kcalGiorni = giorni7
    .map(k => (foodLog[k] || []).reduce((s, v) => s + (Number(v.kcal) || 0), 0))
    .filter(v => v > 0);
  const mediaKcal = kcalGiorni.length ? kcalGiorni.reduce((a, b) => a + b, 0) / kcalGiorni.length : null;
  const bilancio = mediaKcal != null && stima?.pronto ? Math.round(mediaKcal - stima.tdee) : null;

  // Progresso: quanto il ritmo reale si avvicina a quello scelto. Senza un
  // peso-obiettivo non si può misurare "quanto manca", ma si può misurare
  // "quanto stai andando alla velocità che volevi" — che è la domanda utile
  // settimana per settimana.
  const ritmoVoluto = stima?.pronto && ritmoPctSett ? (ritmoPctSett / 100) * stima.pesoTrend : 0;
  const ritmoReale = stima?.pronto ? stima.pendenzaKgSett : 0;
  const aderenza = ritmoVoluto !== 0
    ? Math.max(0, Math.min(1, 1 - Math.abs(ritmoReale - ritmoVoluto) / Math.abs(ritmoVoluto)))
    : null;

  return (
    <>
      <div style={{ fontSize: 26, fontWeight: 700, color: ui.t1, letterSpacing: "-0.025em", marginBottom: spaceUi.block }}>
        Tutti
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <CardGrande titolo="Dispendio" periodo="Ultimi 7 giorni"
          valore={stima?.pronto ? r0(stima.tdee) : "—"} unita={stima?.pronto ? "kcal" : ""}
          onClick={() => onVai("dispendio")}>
          <Linea valori={serieDispendio} colore={C_KCAL} punti />
        </CardGrande>

        <CardGrande titolo="Peso tendenziale" periodo="Ultimi 7 giorni"
          valore={stima?.pronto ? r1(stima.pesoTrend) : "—"} unita="kg"
          onClick={() => onVai("dispendio")}>
          <Linea valori={seriePeso} colore={C_PESO} punti />
        </CardGrande>

        <CardGrande titolo="Bilancio energetico" periodo="Ultimi 7 giorni"
          valore={bilancio != null ? (bilancio > 0 ? `+${bilancio}` : String(bilancio)) : "—"}
          unita={bilancio != null ? (bilancio > 0 ? "kcal surplus" : "kcal deficit") : ""}
          onClick={() => onVai("analisi")}>
          <Tratteggio colore={C_BIL} />
        </CardGrande>

        <CardGrande titolo="Progresso obiettivo" periodo="Rispetto al ritmo scelto"
          valore={aderenza != null ? r0(aderenza * 100) : "—"} unita={aderenza != null ? "%" : ""}
          onClick={() => onVai("obiettivi")}>
          <BarraObiettivo quota={aderenza ?? 0} />
        </CardGrande>
      </div>

      {!stima?.pronto && (
        <div style={{ ...typeUi.meta, color: ui.t3, marginTop: spaceUi.block, lineHeight: 1.6 }}>
          {stima?.motivo
            ? stima.motivo[0].toUpperCase() + stima.motivo.slice(1) + "."
            : "Servono più giorni registrati prima che questi numeri abbiano senso."}
        </div>
      )}
    </>
  );
}
