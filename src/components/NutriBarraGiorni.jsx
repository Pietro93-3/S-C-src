import { useState } from "react";
// ─── BARRA DEI GIORNI ─────────────────────────────────────────────────────────
// La settimana come sette pastiglie, con sotto le quattro barre di calorie e
// macro del giorno scelto.
//
// Sostituisce le due frecce ‹ › con l'etichetta in mezzo. Le frecce hanno due
// difetti: non dicono dove sei nella settimana, e per tornare a giovedì da
// domenica servono tre tocchi. Con le pastiglie il salto è sempre un tocco solo,
// e i pallini sotto ogni giorno dicono a colpo d'occhio quali hai registrato —
// informazione che prima non era da nessuna parte.
import { ui, radiusUi, spaceUi, typeUi } from "../lib/tokens.js";
import { giorniPrima, giorniTra } from "../lib/dateKeys.js";
import { r0 } from "../lib/nutrizione.js";
import { CalendarioScelta } from "./CalendarioScelta.jsx";

const INIZIALI = ["L", "M", "M", "G", "V", "S", "D"];
const C_KCAL = "#CFEF32", C_PROT = "#5B8DFF", C_CARB = "#10A183", C_GRAS = "#D9713C";

// Lunedì della settimana che contiene `chiave`.
function lunediDi(chiave) {
  const d = new Date(chiave + "T00:00:00");
  const giorno = (d.getDay() + 6) % 7;               // 0 = lunedì
  return giorniPrima(chiave, giorno);
}

// ─── Barra di un nutriente ────────────────────────────────────────────────────
// La barra è invertita rispetto al solito: il grigio a sinistra è quello che hai
// GIÀ consumato, il colore a destra è quello che ti RESTA. È coerente col numero
// accanto, che dice "quanto ne rimane": una barra che si riempie mentre il
// numero scende sarebbe la stessa informazione detta due volte al contrario.
function Riga({ sigla, valore, target, colore, rimanente }) {
  const consumato = target > 0 ? Math.min(1, valore / target) : 0;
  const mostrato = rimanente ? Math.max(0, target - valore) : valore;
  const sforato = target > 0 && valore > target;
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 4, marginBottom: 7 }}>
        <span style={{ fontSize: 11.5, fontWeight: 700, color: colore, flexShrink: 0 }}>{sigla}</span>
        <span style={{ fontSize: 12.5, color: ui.t1, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", fontWeight: 500 }}>
          {r0(mostrato)}
          {target > 0 && <span style={{ color: ui.t4, fontWeight: 400 }}>{rimanente ? " res." : `/${r0(target)}`}</span>}
        </span>
      </div>
      <div style={{ height: 4, background: "rgba(255,255,255,.10)", borderRadius: 999, overflow: "hidden", display: "flex" }}>
        <div style={{ width: `${consumato * 100}%`, flexShrink: 0, background: "rgba(255,255,255,.10)", transition: "width .4s cubic-bezier(.2,0,0,1)" }} />
        <div style={{ flex: 1, background: sforato ? ui.orange : colore, borderRadius: 999 }} />
      </div>
    </div>
  );
}

export function BarraGiorni({
  dkey, oggiKey, onScegli,
  totali, target, targetMacro,
  giorniRegistrati = {},
  rimanente = true,
}) {
  const lunedi = lunediDi(dkey);
  const giorni = Array.from({ length: 7 }, (_, i) => giorniPrima(lunedi, -i));
  // Salto di settimana: senza, il diario arriva solo fino a lunedì e per
  // correggere un giorno di due settimane fa non c'era strada.
  const settimanaPrec = giorniPrima(lunedi, 7);
  const settimanaSucc = giorniPrima(lunedi, -7);
  // Domani è raggiungibile: si prepara la giornata la sera prima. Oltre no —
  // un diario alimentare compilato in anticipo smette di essere un registro.
  const maxData = giorniPrima(oggiKey, -1);
  const [calendario, setCalendario] = useState(false);
  const puoAvanti = settimanaSucc <= maxData;
  const nomeMese = new Date(lunedi + "T00:00:00").toLocaleDateString("it-IT", { month: "long", year: "numeric" });

  return (
    <div style={{ marginBottom: spaceUi.gap }}>
      {calendario && (
        <CalendarioScelta dkey={dkey} oggiKey={oggiKey} maxKey={maxData} registrati={giorniRegistrati}
          onScegli={k => { onScegli(k); setCalendario(false); }} onChiudi={() => setCalendario(false)} />
      )}
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
        <button onClick={() => onScegli(settimanaPrec)} aria-label="Settimana precedente"
          style={{ width: 32, height: 32, borderRadius: 999, border: "none", background: ui.card2, color: ui.t2, cursor: "pointer", fontFamily: "inherit", fontSize: 15, flexShrink: 0 }}>‹</button>
        {/* Il mese apre il calendario: saltare a un giorno di due mesi fa con le
            frecce voleva otto tocchi. Il campo data nativo è quello che il
            telefono sa già mostrare, e non c'è una griglia da mantenere. */}
        <button onClick={() => setCalendario(true)} aria-label="Scegli il giorno" aria-expanded={calendario}
          style={{ flex: 1, textAlign: "center", ...typeUi.label, color: ui.t2, textTransform: "capitalize", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 5 }}>
          {nomeMese}
          <span aria-hidden="true" style={{ color: ui.t3, fontSize: 11 }}>▾</span>
        </button>
        <button onClick={() => puoAvanti && onScegli(settimanaSucc > maxData ? maxData : settimanaSucc)}
          disabled={!puoAvanti} aria-label="Settimana successiva"
          style={{ width: 32, height: 32, borderRadius: 999, border: "none", background: ui.card2, color: puoAvanti ? ui.t2 : ui.t4, cursor: puoAvanti ? "pointer" : "default", fontFamily: "inherit", fontSize: 15, flexShrink: 0 }}>›</button>
      </div>

      {/* Sette pastiglie ovali. Su quella scelta corre un arco che mostra
          quanto del budget calorico è già andato: è l'unico posto dove
          l'avanzamento del giorno si vede senza leggere un numero. */}
      <div style={{ display: "flex", gap: 6 }}>
        {giorni.map((k, i) => {
          const sel = k === dkey;
          // Domani è selezionabile: la giornata si può preparare la sera prima.
          const futuro = k > maxData;
          const registrato = !!giorniRegistrati[k];
          const quota = sel && target > 0 ? Math.min(1, (totali.kcal || 0) / target) : 0;
          return (
            <button key={k} onClick={() => !futuro && onScegli(k)} disabled={futuro}
              aria-label={`Giorno ${k}`} aria-pressed={sel}
              style={{
                flex: 1, minWidth: 0, padding: "10px 0 8px", position: "relative",
                borderRadius: radiusUi.pill,
                border: `1px solid ${sel ? "transparent" : "rgba(255,255,255,.13)"}`,
                background: sel ? ui.card2 : "transparent",
                color: futuro ? ui.t4 : sel ? ui.t1 : ui.t2,
                cursor: futuro ? "default" : "pointer", fontFamily: "inherit",
                display: "flex", flexDirection: "column", alignItems: "center", gap: 2,
                transition: "background 180ms ease-out, color 180ms ease-out",
              }}>
              {/* arco di avanzamento, solo sul giorno scelto */}
              {sel && quota > 0 && (
                <svg viewBox="0 0 100 132" preserveAspectRatio="none" aria-hidden="true"
                  style={{ position: "absolute", inset: -1, width: "calc(100% + 2px)", height: "calc(100% + 2px)", pointerEvents: "none" }}>
                  <rect x="1" y="1" width="98" height="130" rx="65" ry="65"
                    fill="none" stroke={ui.accent} strokeWidth="2.5" vectorEffect="non-scaling-stroke"
                    pathLength="1" strokeDasharray={`${quota.toFixed(3)} 1`} strokeLinecap="round" />
                </svg>
              )}
              <span style={{ fontSize: 11, fontWeight: 500, color: futuro ? ui.t4 : ui.t3 }}>{INIZIALI[i]}</span>
              <span style={{ fontSize: 16, fontWeight: sel ? 650 : 500, lineHeight: 1.1, fontVariantNumeric: "tabular-nums" }}>
                {Number(k.slice(8, 10))}
              </span>
              {/* pallino: giorno con almeno un alimento registrato */}
              <span style={{
                width: 4, height: 4, borderRadius: 999, marginTop: 2,
                background: registrato ? (sel ? ui.accent : ui.t3) : "transparent",
              }} />
            </button>
          );
        })}
      </div>

      {/* quattro barre del giorno scelto */}
      <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
        <Riga sigla="kcal" valore={totali.kcal} target={target} colore={C_KCAL} rimanente={rimanente} />
        <Riga sigla="C" valore={totali.carb} target={targetMacro.carb} colore={C_CARB} rimanente={rimanente} />
        <Riga sigla="P" valore={totali.prot} target={targetMacro.prot} colore={C_PROT} rimanente={rimanente} />
        <Riga sigla="G" valore={totali.gras} target={targetMacro.gras} colore={C_GRAS} rimanente={rimanente} />
      </div>

      {dkey !== oggiKey && (
        <button onClick={() => onScegli(oggiKey)}
          style={{ marginTop: 14, background: "transparent", border: "none", padding: 0,
            color: ui.accent, fontSize: 12.5, cursor: "pointer", fontFamily: "inherit" }}>
          ← Torna a oggi
        </button>
      )}
    </div>
  );
}
