// ─── OBIETTIVO DI PESO E ANDATURA ─────────────────────────────────────────────
// Dove vuoi arrivare, quanto in fretta, e quando ci arrivi.
//
// LA DIREZIONE NON SI SCEGLIE, SI DEDUCE. Chiedere "vuoi perdere o aumentare?"
// e poi anche "qual è il tuo peso obiettivo?" sono due domande per una
// informazione sola, e si possono contraddire — succede, e poi il piano dice
// una cosa e il grafico un'altra. Qui si sposta il peso obiettivo e basta.
//
// LA DATA È UNA CONSEGUENZA, NON UN CAMPO. Non si sceglie quando arrivare: si
// sceglie quanto correre, e la data viene fuori. È l'unico ordine onesto —
// l'alternativa (scegli la data, ti dico il deficit) porta a chiedere ritmi che
// il corpo non può reggere.
import { oggiChiave } from "../lib/dateKeys.js";
import { ANDATURE, ritmoConsigliato, ritmoMassimoPctSett } from "../lib/ritmoGrasso.js";
import { ui, radiusUi, spaceUi } from "../lib/tokens.js";

const MESI = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];

// Data di arrivo: da qui, quante settimane servono a quel ritmo. Nessuna
// proiezione oltre i cinque anni — un ritmo cosi' lento non è un piano.
function dataArrivo(pesoOra, pesoTarget, kgSett) {
  if (!(pesoOra > 0) || !(pesoTarget > 0) || !kgSett) return null;
  const settimane = Math.abs(pesoOra - pesoTarget) / Math.abs(kgSett);
  if (!Number.isFinite(settimane) || settimane > 260) return null;
  const d = new Date();
  d.setDate(d.getDate() + Math.round(settimane * 7));
  return { data: d, settimane: Math.round(settimane) };
}

const fmtData = (d) => `${d.getDate()} ${MESI[d.getMonth()]} ${d.getFullYear()}`;

function Riquadro({ valore, etichetta, acceso }) {
  return (
    <div style={{ flex: 1, background: acceso ? "rgba(207,240,50,0.12)" : ui.card, borderRadius: radiusUi.tight, padding: "15px 14px", minWidth: 0 }}>
      <div style={{ fontSize: 21, fontWeight: 650, color: acceso ? ui.accent : ui.t1, letterSpacing: "-0.025em", fontVariantNumeric: "tabular-nums" }}>
        {valore}
      </div>
      <div style={{ fontSize: 12.5, color: ui.t2, marginTop: 3 }}>{etichetta}</div>
    </div>
  );
}

export function NutriObiettivoPeso({ profile, nutriGoals, pesoTrend, kcalPiano, onProfilo, onGoals }) {
  const sesso = profile?.sex === "F" ? "F" : "M";
  const bfPct = Number(profile?.bodyFat) || null;
  const pesoOra = Number(pesoTrend) || Number(profile?.weight) || 0;
  const andatura = nutriGoals?.andatura || "standard";

  // Senza un peso non c'è niente da impostare, e inventarne uno sarebbe peggio.
  if (!(pesoOra > 0)) {
    return (
      <div style={{ background: ui.card, borderRadius: radiusUi.tight, padding: "16px", marginBottom: spaceUi.block, fontSize: 13.5, color: ui.t2, lineHeight: 1.5 }}>
        Registra una pesata per impostare un obiettivo.
      </div>
    );
  }

  // Estremi dello slider: dal 70% al 130% del peso attuale, arrotondati.
  const min = Math.max(35, Math.round(pesoOra * 0.7));
  const max = Math.round(pesoOra * 1.3);
  const target = Number(profile?.pesoObiettivo) || Math.round(pesoOra);

  const diff = target - pesoOra;
  const direzione = Math.abs(diff) < 0.5 ? "mantenere" : diff < 0 ? "perdere" : "aumentare";

  const ritmo = ritmoConsigliato({ pesoKg: pesoOra, bfPct, sesso, direzione, andatura });
  const kgSett = (ritmo.pctSett / 100) * pesoOra;
  const arrivo = direzione === "mantenere" ? null : dataArrivo(pesoOra, target, kgSett);
  const tetto = ritmoMassimoPctSett({ pesoKg: pesoOra, bfPct });

  const cambiaTarget = (v) => onProfilo(p => ({
    ...p, pesoObiettivo: v,
    // La data di partenza serve al grafico del progresso: si scrive una volta,
    // quando l'obiettivo nasce, e non si tocca piu' finché non cambia.
    pesoObiettivoDa: p.pesoObiettivoDa || oggiChiave(),
  }));

  return (
    <div style={{ marginBottom: spaceUi.block }}>
      <div style={{ fontSize: 19, fontWeight: 650, color: ui.t1, letterSpacing: "-0.02em", marginBottom: 14 }}>
        Dove vuoi arrivare
      </div>

      <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
        <Riquadro acceso valore={`${Math.round(kcalPiano || 0)} kcal`} etichetta="al giorno, da oggi" />
        <Riquadro valore={arrivo ? fmtData(arrivo.data) : "—"}
          etichetta={arrivo ? `fra ${arrivo.settimane} settimane` : "nessuna scadenza"} />
      </div>

      <div style={{ fontSize: 15, fontWeight: 600, color: ui.t1, letterSpacing: "-0.015em", marginBottom: 4 }}>
        Peso obiettivo
      </div>
      <div style={{ textAlign: "center", margin: "10px 0 2px" }}>
        <span style={{ fontSize: 34, fontWeight: 650, color: ui.t1, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums" }}>
          {target.toFixed(1)}
        </span>
        <span style={{ fontSize: 15, color: ui.t2, marginLeft: 5 }}>kg</span>
        {direzione !== "mantenere" && (
          <div style={{ fontSize: 12.5, color: ui.t2, marginTop: 3 }}>
            {diff < 0 ? "−" : "+"}{Math.abs(diff).toFixed(1)} kg da oggi
          </div>
        )}
      </div>
      <input type="range" min={min} max={max} step={0.5} value={target}
        onChange={e => cambiaTarget(Number(e.target.value))}
        aria-label="Peso obiettivo"
        style={{ width: "100%", accentColor: ui.accent, margin: "8px 0 4px" }} />
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: ui.t4 }}>
        <span>{min} kg</span><span>{max} kg</span>
      </div>

      {direzione !== "mantenere" && (
        <>
          <div style={{ fontSize: 15, fontWeight: 600, color: ui.t1, letterSpacing: "-0.015em", margin: "24px 0 10px" }}>
            Quanto in fretta
          </div>
          <div style={{ display: "flex", gap: 2, background: ui.inset, borderRadius: radiusUi.pill, padding: 3 }}>
            {Object.entries(ANDATURE).map(([id, a]) => {
              const sel = andatura === id;
              return (
                <button key={id} onClick={() => onGoals({ andatura: id })}
                  style={{ flex: 1, padding: "9px 0", borderRadius: radiusUi.pill, border: "none",
                    background: sel ? ui.card2 : "transparent", color: sel ? ui.t1 : ui.t3,
                    fontWeight: sel ? 650 : 500, fontSize: 12.5, cursor: "pointer", fontFamily: "inherit",
                    boxShadow: sel ? "0 1px 3px rgba(0,0,0,0.45)" : "none" }}>
                  {a.label}
                </button>
              );
            })}
          </div>

          <div style={{ background: ui.card, borderRadius: radiusUi.tight, padding: "15px 16px", marginTop: 12, display: "flex", gap: 12 }}>
            <div style={{ width: 3, borderRadius: 2, background: ui.accent, flexShrink: 0 }} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 15, fontWeight: 650, color: ui.t1, letterSpacing: "-0.015em", fontVariantNumeric: "tabular-nums" }}>
                {Math.abs(kgSett).toFixed(2)} kg a settimana
                <span style={{ color: ui.t2, fontWeight: 450 }}> · {Math.abs(ritmo.pctSett).toFixed(2)}% del peso</span>
              </div>
              <div style={{ fontSize: 12.5, color: ui.t2, marginTop: 5, lineHeight: 1.5 }}>
                {ritmo.spiegazione}
              </div>
              {tetto && direzione === "perdere" && (
                <div style={{ fontSize: 12, color: ui.t3, marginTop: 5 }}>
                  Il massimo che il tuo grasso può sostenere è {tetto.toFixed(2)}% a settimana.
                </div>
              )}
              {ritmo.avviso && (
                <div style={{ fontSize: 12.5, color: "#D9713C", marginTop: 7, lineHeight: 1.5 }}>{ritmo.avviso}</div>
              )}
              {!bfPct && (
                <div style={{ fontSize: 12.5, color: ui.t3, marginTop: 7, lineHeight: 1.5 }}>
                  Scegli la tua massa grassa qui sopra: il ritmo diventa il tuo invece di essere prudente per difetto.
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
