// ─── RIEPILOGO DEL GIORNO ──────────────────────────────────────────────────────
// Il blocco che si guarda dieci volte al giorno: quanto resta, e come stanno i
// macro. Sostituisce la barra orizzontale con un arco, per tre ragioni:
//
//  1. l'arco tiene tre numeri (consumate, rimanenti, obiettivo) in un colpo
//     d'occhio senza incolonnarli, e il rimanente sta al centro perché è quello
//     che si cerca davvero;
//  2. lo spazio sotto l'arco è vuoto per costruzione, ed è lì che stanno i macro
//     senza bisogno di un secondo riquadro;
//  3. l'interruttore Consumato/Rimanente cambia il punto di vista senza cambiare
//     schermata — chi programma la cena ragiona in "rimanente", chi controlla la
//     giornata finita ragiona in "consumato".
//
// I colori dei macro restano quelli dell'app, già verificati per il daltonismo:
// blu/teal/arancio. Il verde-giallo-rosso e' piu' comune ma il giallo su fondo
// scuro sta sotto il rapporto di contrasto minimo, e giallo/arancio collassano
// fra loro sotto protanopia.
import { useState } from "react";
import { ui, radiusUi, spaceUi, typeUi } from "../lib/tokens.js";
import { r0 } from "../lib/nutrizione.js";

const C_PROT = "#5B8DFF", C_CARB = "#10A183", C_GRAS = "#D9713C";

// ─── Arco ─────────────────────────────────────────────────────────────────────
// 270°, apertura in basso. Un anello chiuso non ha un punto d'inizio evidente e
// il vuoto in basso dà allo sguardo dove appoggiarsi.
function Arco({ frazione, colore, dimensione = 168, spessore = 11 }) {
  const r = (dimensione - spessore) / 2 - 2;
  const c = dimensione / 2;
  const circonf = 2 * Math.PI * r;
  const arco = circonf * 0.75;                       // 270 gradi
  const quota = Math.max(0, Math.min(1, frazione));

  return (
    <svg width={dimensione} height={dimensione} viewBox={`0 0 ${dimensione} ${dimensione}`}
      style={{ display: "block", overflow: "visible" }} aria-hidden="true">
      <circle cx={c} cy={c} r={r} fill="none" stroke="rgba(255,255,255,.07)"
        strokeWidth={spessore} strokeLinecap="round"
        strokeDasharray={`${arco.toFixed(1)} ${circonf.toFixed(1)}`}
        transform={`rotate(135 ${c} ${c})`} />
      <circle cx={c} cy={c} r={r} fill="none" stroke={colore}
        strokeWidth={spessore} strokeLinecap="round"
        strokeDasharray={`${(arco * quota).toFixed(1)} ${circonf.toFixed(1)}`}
        transform={`rotate(135 ${c} ${c})`}
        style={{ transition: "stroke-dasharray .5s cubic-bezier(.2,0,0,1)" }} />
    </svg>
  );
}

// ─── Colonna laterale dell'arco ───────────────────────────────────────────────
function Lato({ valore, etichetta, allinea = "left" }) {
  return (
    <div style={{ flex: 1, minWidth: 0, textAlign: allinea }}>
      <div style={{ fontSize: 21, fontWeight: 600, color: ui.t1, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums", lineHeight: 1.1 }}>
        {valore}
      </div>
      <div style={{ ...typeUi.meta, color: ui.t3, marginTop: 3 }}>{etichetta}</div>
    </div>
  );
}

// ─── Colonna di un macro ──────────────────────────────────────────────────────
// Etichetta sopra, riga colorata sottile, valore sotto. La riga è l'unico
// elemento colorato: il numero resta bianco, così le tre colonne si leggono
// come una tabella e non come tre semafori.
function Macro({ nome, valore, target, colore, mostraRimanente }) {
  const quota = target > 0 ? Math.min(1, valore / target) : 0;
  const mostrato = mostraRimanente ? Math.max(0, target - valore) : valore;
  return (
    <div style={{ flex: 1, minWidth: 0, textAlign: "center" }}>
      <div style={{ ...typeUi.meta, color: ui.t2, marginBottom: 8 }}>{nome}</div>
      <div style={{ height: 3, background: "rgba(255,255,255,.09)", borderRadius: 999, overflow: "hidden" }}>
        <div style={{ width: `${quota * 100}%`, height: "100%", background: colore, borderRadius: 999, transition: "width .45s cubic-bezier(.2,0,0,1)" }} />
      </div>
      <div style={{ fontSize: 14, fontWeight: 550, color: ui.t1, marginTop: 8, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
        {r0(mostrato)}
        {target > 0 && <span style={{ color: ui.t4, fontWeight: 400 }}> / {r0(target)}g</span>}
      </div>
    </div>
  );
}

// ─── Interruttore a due segmenti ──────────────────────────────────────────────
export function Segmenti({ valore, onChange, opzioni }) {
  return (
    <div style={{ display: "inline-flex", gap: 2, background: ui.inset, borderRadius: radiusUi.pill, padding: 3 }}>
      {opzioni.map(([v, label]) => {
        const sel = valore === v;
        return (
          <button key={String(v)} onClick={() => onChange(v)} aria-pressed={sel}
            style={{
              border: "none", cursor: "pointer", fontFamily: "inherit",
              background: sel ? ui.t1 : "transparent",
              color: sel ? "#0B0C0D" : ui.t3,
              fontWeight: sel ? 650 : 500, fontSize: 13.5,
              padding: "8px 20px", borderRadius: radiusUi.pill,
              transition: "background 180ms ease-out, color 180ms ease-out",
            }}>
            {label}
          </button>
        );
      })}
    </div>
  );
}

// ─── Il riepilogo ─────────────────────────────────────────────────────────────

export function RiepilogoGiorno({
  consumate, target, macro, targetMacro,
  bonusAllenamento = 0, onImpostaObiettivo,
}) {
  const [vista, setVista] = useState("rimanente");
  const rimanente = vista === "rimanente";

  // Senza obiettivo non si mostra un anello vuoto con "/ 0": darebbe
  // l'impressione di aver già sfondato un budget che non esiste.
  if (!(target > 0)) {
    return (
      <div style={{ background: ui.card, borderRadius: radiusUi.card, padding: spaceUi.card, marginBottom: spaceUi.gap }}>
        <div style={{ ...typeUi.section, color: ui.t1, marginBottom: 14 }}>Nutrizione del giorno</div>
        <div style={{ ...typeUi.hero, color: ui.t1 }}>
          {r0(consumate)}<span style={{ fontSize: 18, color: ui.t3, marginLeft: 8, fontWeight: 450, letterSpacing: 0 }}>kcal</span>
        </div>
        <button onClick={onImpostaObiettivo}
          style={{ marginTop: 16, background: "transparent", border: "none", padding: 0, color: ui.accent, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit" }}>
          Imposta un obiettivo per vedere quanto ti resta →
        </button>
      </div>
    );
  }

  const resto = target - consumate;
  const sopra = resto < 0;
  const centro = rimanente ? Math.abs(resto) : consumate;
  const coloreArco = sopra ? ui.orange : ui.accent;

  return (
    <div style={{ background: ui.card, borderRadius: radiusUi.card, padding: spaceUi.card, marginBottom: spaceUi.gap }}>
      <div style={{ ...typeUi.section, color: ui.t1, marginBottom: 18 }}>Nutrizione del giorno</div>

      {/* Arco con i due valori laterali. Il laterale sinistro mostra sempre
          l'ALTRO punto di vista rispetto al centro: se al centro c'è il
          rimanente, a sinistra c'è il consumato e viceversa. Mostrarli uguali
          sprecherebbe la colonna e farebbe leggere due volte lo stesso numero. */}
      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
        <Lato
          valore={rimanente ? r0(consumate) : r0(Math.abs(resto))}
          etichetta={rimanente ? "Consumate" : (sopra ? "Oltre" : "Rimanenti")}
          allinea="left"
        />

        <div style={{ position: "relative", flexShrink: 0 }}>
          <Arco frazione={target > 0 ? consumate / target : 0} colore={coloreArco} />
          <div style={{
            position: "absolute", inset: 0, display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center", pointerEvents: "none",
          }}>
            <div style={{ fontSize: 40, fontWeight: 600, color: sopra && rimanente ? ui.orange : ui.t1, letterSpacing: "-0.035em", lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>
              {sopra && rimanente ? "+" : ""}{r0(centro)}
            </div>
            <div style={{ ...typeUi.meta, color: ui.t3, marginTop: 5 }}>
              {rimanente ? (sopra ? "oltre" : "Rimanenti") : "Consumate"}
            </div>
          </div>
        </div>

        <Lato valore={r0(target)} etichetta="Obiettivo" allinea="right" />
      </div>

      {/* macro */}
      <div style={{ display: "flex", gap: 14, marginTop: 22 }}>
        <Macro nome="Carboidrati" valore={macro.carb} target={targetMacro.carb} colore={C_CARB} mostraRimanente={rimanente} />
        <Macro nome="Proteine" valore={macro.prot} target={targetMacro.prot} colore={C_PROT} mostraRimanente={rimanente} />
        <Macro nome="Grassi" valore={macro.gras} target={targetMacro.gras} colore={C_GRAS} mostraRimanente={rimanente} />
      </div>

      {/* interruttore del punto di vista */}
      <div style={{ display: "flex", justifyContent: "center", marginTop: 20 }}>
        <Segmenti valore={vista} onChange={setVista}
          opzioni={[["consumato", "Consumato"], ["rimanente", "Rimanente"]]} />
      </div>

      {bonusAllenamento > 0 && (
        <div style={{ ...typeUi.meta, color: ui.t4, marginTop: 16, textAlign: "center" }}>
          Giorno di allenamento: +{bonusAllenamento} kcal sull'obiettivo
        </div>
      )}
    </div>
  );
}
