// ─── PRIMITIVI DI NUTRIZIONE ──────────────────────────────────────────────────
// I pezzi ricorrenti del linguaggio: card-opzione, azione fissa in fondo,
// card di approfondimento, riepilogo settimanale a colonne.
// Stanno insieme perché condividono le stesse misure e vengono usati in coppia.
import { ui, radiusUi, spaceUi, typeUi } from "../lib/tokens.js";
import { r0 } from "../lib/nutrizione.js";
import { giorniPrima } from "../lib/dateKeys.js";

// ─── Card-opzione ─────────────────────────────────────────────────────────────
// Riquadro con icona a sinistra, titolo e descrizione al centro, selettore a
// destra. Il bersaglio è l'intera card, non il pallino: un cerchio da 20 px in
// fondo a destra è il modo più affidabile di far sbagliare un pollice.
export function CardOpzione({ icona, titolo, descrizione, selezionata, onClick, disabilitata }) {
  return (
    <button onClick={onClick} disabled={disabilitata} aria-pressed={selezionata}
      style={{
        display: "flex", alignItems: "center", gap: 14, width: "100%",
        textAlign: "left", fontFamily: "inherit", cursor: disabilitata ? "default" : "pointer",
        background: selezionata ? ui.card2 : ui.card,
        border: `1.5px solid ${selezionata ? ui.accent : "transparent"}`,
        borderRadius: radiusUi.card, padding: "18px 18px", marginBottom: 10,
        opacity: disabilitata ? 0.45 : 1,
        transition: "border-color 180ms ease-out, background 180ms ease-out",
      }}>
      {icona && (
        <span style={{
          width: 38, height: 38, borderRadius: radiusUi.chip, flexShrink: 0,
          background: selezionata ? `${ui.accent}1F` : "rgba(255,255,255,.05)",
          color: selezionata ? ui.accent : ui.t2,
          display: "grid", placeItems: "center", fontSize: 17,
        }}>
          {icona}
        </span>
      )}
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: "block", fontSize: 15.5, fontWeight: 600, color: ui.t1, letterSpacing: "-0.01em" }}>
          {titolo}
        </span>
        {descrizione && (
          <span style={{ display: "block", ...typeUi.meta, color: ui.t3, marginTop: 4 }}>
            {descrizione}
          </span>
        )}
      </span>
      <span style={{
        width: 22, height: 22, borderRadius: 999, flexShrink: 0,
        border: `2px solid ${selezionata ? ui.accent : "rgba(255,255,255,.20)"}`,
        display: "grid", placeItems: "center",
      }}>
        {selezionata && <span style={{ width: 10, height: 10, borderRadius: 999, background: ui.accent }} />}
      </span>
    </button>
  );
}

// ─── Azione fissa in fondo ────────────────────────────────────────────────────
// Sta ancorata sopra il bordo inferiore, dentro la zona del pollice. La sfumatura
// sopra serve a far capire che il contenuto continua sotto: senza, la card che
// finisce esattamente al bordo del pulsante sembra la fine della pagina.
export function AzioneFissa({ etichetta, onClick, disabilitata, nota }) {
  return (
    <div style={{
      position: "sticky", bottom: 0, marginTop: spaceUi.block,
      paddingTop: 26, paddingBottom: 4,
      background: `linear-gradient(180deg, transparent 0%, ${ui.bg} 42%)`,
    }}>
      {nota && (
        <div style={{ ...typeUi.meta, color: ui.t3, textAlign: "center", marginBottom: 12 }}>{nota}</div>
      )}
      <button onClick={onClick} disabled={disabilitata}
        style={{
          width: "100%", height: 54, borderRadius: radiusUi.tight, border: "none",
          background: disabilitata ? ui.card2 : ui.accent,
          color: disabilitata ? ui.t4 : "#0B0C0D",
          fontSize: 16, fontWeight: 650, fontFamily: "inherit",
          cursor: disabilitata ? "default" : "pointer",
          transition: "background 180ms ease-out",
        }}>
        {etichetta}
      </button>
    </div>
  );
}

// ─── Card di approfondimento ──────────────────────────────────────────────────
// Titolo, periodo, un grafichino, valore in basso con la freccia. Vive in una
// griglia 2×2.
export function CardApprofondimento({ titolo, periodo, valore, unita, colore = ui.accent, serie = [], onClick }) {
  const punti = serie.filter(v => Number.isFinite(v));
  const min = punti.length ? Math.min(...punti) : 0;
  const max = punti.length ? Math.max(...punti) : 1;
  const span = Math.max(0.001, max - min);
  const d = punti.map((v, i) =>
    `${i ? "L" : "M"}${((i / Math.max(1, punti.length - 1)) * 100).toFixed(1)},${(26 - ((v - min) / span) * 22).toFixed(1)}`
  ).join(" ");

  return (
    <button onClick={onClick}
      style={{
        background: ui.card, borderRadius: radiusUi.card, border: "none",
        padding: 18, textAlign: "left", fontFamily: "inherit",
        cursor: onClick ? "pointer" : "default", width: "100%",
        display: "flex", flexDirection: "column", gap: 4, minWidth: 0,
      }}>
      <span style={{ fontSize: 15, fontWeight: 600, color: ui.t1, letterSpacing: "-0.01em" }}>{titolo}</span>
      <span style={{ ...typeUi.meta, color: ui.t3 }}>{periodo}</span>

      <span style={{ height: 30, display: "block", margin: "8px 0 2px" }}>
        {punti.length > 1 && (
          <svg viewBox="0 0 100 30" width="100%" height="30" preserveAspectRatio="none" aria-hidden="true">
            <path d={d} fill="none" stroke={colore} strokeWidth="2" vectorEffect="non-scaling-stroke"
              strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>

      <span style={{ height: 1, background: "rgba(255,255,255,.06)", display: "block" }} />
      <span style={{ display: "flex", alignItems: "baseline", gap: 4, marginTop: 10 }}>
        <span style={{ fontSize: 19, fontWeight: 600, color: ui.t1, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>
          {valore}
        </span>
        {unita && <span style={{ ...typeUi.meta, color: ui.t3 }}>{unita}</span>}
        {onClick && <span style={{ marginLeft: "auto", color: ui.t4, fontSize: 15 }}>›</span>}
      </span>
    </button>
  );
}

// ─── Anelli di impatto ────────────────────────────────────────────────────────
// Quanto pesa QUESTO alimento sugli obiettivi della giornata, in percentuale.
// È la domanda che ci si fa davvero davanti a un cibo — "quanto mi costa?" — e
// a cui i grammi da soli non rispondono: 30 g di proteine non dicono niente
// finché non sai che sono un sesto della giornata.
function AnelloImpatto({ etichetta, pct, colore }) {
  const r = 22, c = 2 * Math.PI * r;
  const quota = Math.max(0, Math.min(1, pct / 100));
  return (
    <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 7 }}>
      <div style={{ position: "relative", width: 54, height: 54 }}>
        <svg width="54" height="54" viewBox="0 0 54 54" aria-hidden="true">
          <circle cx="27" cy="27" r={r} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="3" />
          <circle cx="27" cy="27" r={r} fill="none" stroke={colore} strokeWidth="3" strokeLinecap="round"
            strokeDasharray={`${(c * quota).toFixed(1)} ${c.toFixed(1)}`}
            transform="rotate(-90 27 27)"
            style={{ transition: "stroke-dasharray .35s cubic-bezier(.2,0,0,1)" }} />
        </svg>
        <div style={{
          position: "absolute", inset: 0, display: "grid", placeItems: "center",
          fontSize: 13, fontWeight: 600, color: ui.t1, fontVariantNumeric: "tabular-nums",
        }}>
          {Math.round(pct)}%
        </div>
      </div>
      <span style={{ ...typeUi.meta, color: ui.t3 }}>{etichetta}</span>
    </div>
  );
}

export function ImpattoObiettivi({ voce, targetKcal, targetMacro }) {
  const pct = (v, t) => (t > 0 ? (Number(v) || 0) / t * 100 : 0);
  if (!(targetKcal > 0)) return null;
  return (
    <div style={{ background: ui.card, borderRadius: radiusUi.card, padding: spaceUi.card, marginBottom: spaceUi.gap }}>
      <div style={{ ...typeUi.section, color: ui.t1, marginBottom: 16 }}>Impatto sulla giornata</div>
      <div style={{ display: "flex", gap: 8 }}>
        <AnelloImpatto etichetta="Calorie" pct={pct(voce.kcal, targetKcal)} colore={ui.accent} />
        <AnelloImpatto etichetta="Proteine" pct={pct(voce.prot, targetMacro.prot)} colore="#5B8DFF" />
        <AnelloImpatto etichetta="Grassi" pct={pct(voce.gras, targetMacro.gras)} colore="#D9713C" />
        <AnelloImpatto etichetta="Carbo" pct={pct(voce.carb, targetMacro.carb)} colore="#10A183" />
      </div>
    </div>
  );
}

// ─── Riepilogo settimanale a colonne ──────────────────────────────────────────
// Quattro righe (kcal e tre macro), sette colonne. Ogni cella è una barretta che
// si riempie: si legge la costanza della settimana senza numeri, e il giorno
// scelto resta incorniciato.
const INIZIALI = ["L", "M", "M", "G", "V", "S", "D"];

export function SettimanaNutrizione({ lunedi, dkey, oggiKey, totaliPerGiorno, target, targetMacro }) {
  const giorni = Array.from({ length: 7 }, (_, i) => giorniPrima(lunedi, -i));
  const righe = [
    { sigla: "kcal", chiave: "kcal", target, colore: ui.accent },
    { sigla: "P", chiave: "prot", target: targetMacro.prot, colore: "#5B8DFF" },
    { sigla: "G", chiave: "gras", target: targetMacro.gras, colore: "#D9713C" },
    { sigla: "C", chiave: "carb", target: targetMacro.carb, colore: "#10A183" },
  ];

  return (
    <div style={{ background: ui.card, borderRadius: radiusUi.card, padding: spaceUi.card, marginBottom: spaceUi.gap }}>
      <div style={{ ...typeUi.section, color: ui.t1, marginBottom: 18 }}>La settimana</div>

      {righe.map(riga => (
        <div key={riga.sigla} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
          <span style={{ width: 26, flexShrink: 0, fontSize: 11, fontWeight: 700, color: riga.colore }}>{riga.sigla}</span>
          <div style={{ flex: 1, display: "flex", gap: 5, alignItems: "flex-end", height: 34 }}>
            {giorni.map(k => {
              const val = totaliPerGiorno[k]?.[riga.chiave] || 0;
              const quota = riga.target > 0 ? Math.min(1.15, val / riga.target) : 0;
              const futuro = k > oggiKey;
              return (
                <div key={k} style={{ flex: 1, height: "100%", display: "flex", alignItems: "flex-end",
                  background: k === dkey ? "rgba(255,255,255,.04)" : "transparent", borderRadius: 4 }}>
                  <div style={{
                    width: "100%", height: `${Math.max(futuro ? 0 : 3, quota * 100)}%`,
                    background: quota > 1.02 ? ui.orange : riga.colore,
                    opacity: futuro ? 0.18 : 1,
                    borderRadius: 3, transition: "height .4s cubic-bezier(.2,0,0,1)",
                  }} />
                </div>
              );
            })}
          </div>
          <span style={{ width: 44, flexShrink: 0, textAlign: "right", ...typeUi.meta, color: ui.t3, fontVariantNumeric: "tabular-nums" }}>
            {r0(totaliPerGiorno[dkey]?.[riga.chiave] || 0)}
          </span>
        </div>
      ))}

      <div style={{ display: "flex", gap: 5, marginTop: 10, paddingLeft: 36, paddingRight: 54 }}>
        {giorni.map((k, i) => (
          <span key={k} style={{ flex: 1, textAlign: "center", fontSize: 10.5,
            color: k === dkey ? ui.t1 : ui.t4, fontWeight: k === dkey ? 650 : 400 }}>
            {INIZIALI[i]}
          </span>
        ))}
      </div>
    </div>
  );
}
