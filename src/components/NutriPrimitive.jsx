// ─── PRIMITIVI DI NUTRIZIONE ──────────────────────────────────────────────────
// I pezzi ricorrenti del linguaggio: card-opzione, azione fissa in fondo,
// card di approfondimento, riepilogo settimanale a colonne.
// Stanno insieme perché condividono le stesse misure e vengono usati in coppia.
import { ui, radiusUi, spaceUi, typeUi } from "../lib/tokens.js";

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

// ─── Card di approfondimento ──────────────────────────────────────────────────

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

