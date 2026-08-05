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

const INIZIALI = ["L", "M", "M", "G", "V", "S", "D"];
const C_KCAL = "#CFEF32", C_PROT = "#5B8DFF", C_CARB = "#10A183", C_GRAS = "#D9713C";

// Lunedì della settimana che contiene `chiave`.
function lunediDi(chiave) {
  const d = new Date(chiave + "T00:00:00");
  const giorno = (d.getDay() + 6) % 7;               // 0 = lunedì
  return giorniPrima(chiave, giorno);
}

// ─── Barra di un nutriente ────────────────────────────────────────────────────
function Riga({ sigla, valore, target, colore, rimanente }) {
  const quota = target > 0 ? Math.min(1, valore / target) : 0;
  const mostrato = rimanente ? Math.max(0, target - valore) : valore;
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 4, marginBottom: 6 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: colore, flexShrink: 0 }}>{sigla}</span>
        <span style={{ fontSize: 12, color: ui.t2, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {r0(mostrato)}{target > 0 && (rimanente
            ? <span style={{ color: ui.t4 }}> res.</span>
            : <span style={{ color: ui.t4 }}>/{r0(target)}</span>)}
        </span>
      </div>
      <div style={{ height: 3, background: "rgba(255,255,255,.09)", borderRadius: 999, overflow: "hidden" }}>
        <div style={{ width: `${quota * 100}%`, height: "100%", background: colore, borderRadius: 999, transition: "width .4s cubic-bezier(.2,0,0,1)" }} />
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

  return (
    <div style={{ marginBottom: spaceUi.gap }}>
      {/* sette pastiglie */}
      <div style={{ display: "flex", gap: 6 }}>
        {giorni.map((k, i) => {
          const sel = k === dkey;
          const futuro = k > oggiKey;
          const registrato = !!giorniRegistrati[k];
          return (
            <button key={k} onClick={() => !futuro && onScegli(k)} disabled={futuro}
              aria-label={`Giorno ${k}`} aria-pressed={sel}
              style={{
                flex: 1, minWidth: 0, padding: "9px 0 7px",
                borderRadius: radiusUi.pill,
                border: `1px solid ${sel ? "transparent" : "rgba(255,255,255,.10)"}`,
                background: sel ? ui.card2 : "transparent",
                color: futuro ? ui.t4 : sel ? ui.t1 : ui.t2,
                cursor: futuro ? "default" : "pointer", fontFamily: "inherit",
                display: "flex", flexDirection: "column", alignItems: "center", gap: 2,
                transition: "background 180ms ease-out, color 180ms ease-out",
              }}>
              <span style={{ fontSize: 10.5, fontWeight: 500, color: futuro ? ui.t4 : ui.t3 }}>{INIZIALI[i]}</span>
              <span style={{ fontSize: 15, fontWeight: sel ? 650 : 500, lineHeight: 1.1, fontVariantNumeric: "tabular-nums" }}>
                {Number(k.slice(8, 10))}
              </span>
              {/* pallino: giorno con almeno un alimento registrato */}
              <span style={{
                width: 4, height: 4, borderRadius: 999, marginTop: 1,
                background: registrato ? (sel ? ui.accent : ui.t3) : "transparent",
              }} />
            </button>
          );
        })}
      </div>

      {/* quattro barre del giorno scelto */}
      <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
        <Riga sigla="kcal" valore={totali.kcal} target={target} colore={C_KCAL} rimanente={rimanente} />
        <Riga sigla="P" valore={totali.prot} target={targetMacro.prot} colore={C_PROT} rimanente={rimanente} />
        <Riga sigla="G" valore={totali.gras} target={targetMacro.gras} colore={C_GRAS} rimanente={rimanente} />
        <Riga sigla="C" valore={totali.carb} target={targetMacro.carb} colore={C_CARB} rimanente={rimanente} />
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
