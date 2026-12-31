// ─── RISULTATO DI UN CIRCUITO ─────────────────────────────────────────────────
// Per chi non ha usato il timer: tempo, giri o round, scritti nella scheda. Si
// salva dove li salva il timer, così storico e record sono gli stessi. Compare
// solo dove c'è una prova da battere (niente Zona 2, ripetute, EMOM, Tabata).
import { CampoNumero } from "./CampoNumero.jsx";
import { useMemo, useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { recordCircuiti, confrontabile, valoreRisultato, testoValore } from "../lib/recordCardio.js";
import { nomeAmrap, nomeDeathby } from "../lib/timerDaCondizionamento.js";
import { oggiChiave } from "../lib/dateKeys.js";
import { RigaRecord } from "./RigaRecord.jsx";
import { ui, TAP_MIN } from "../lib/tokens.js";

const CAMPI = {
  fortime: [["a", "minuti"], ["b", "secondi"]],
  amrap: [["a", "giri interi"], ["b", "rip. in più"]],
  deathby: [["a", "ultimo round chiuso"]],
};
const intero = v => Math.max(0, Math.floor(Number(v) || 0));

export function testoRisultato(mode, a, b) {
  a = intero(a); b = intero(b);
  if (mode === "fortime") { const s = a * 60 + b; return s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : null; }
  if (mode === "deathby") return a ? `round ${a}` : null;
  return a || b ? `${a} round${b ? ` + ${b} rip` : ""}` : null;
}

const tasto = pieno => ({ flex: pieno ? 2 : 1, minHeight: TAP_MIN, borderRadius: 10, border: "none", background: pieno ? ui.accent : ui.card2, color: pieno ? "#1A1A00" : ui.t1, fontSize: 15, fontWeight: pieno ? 700 : 600, cursor: "pointer", fontFamily: "inherit" });

export function RisultatoCircuito({ ex, dkey, conf }) {
  const { timerWodLog, logTimerWod, removeTimerWod, conAnnulla } = useAppContext();
  const [bozza, setBozza] = useState(null);
  const condId = ex.condData?.condId;
  const mode = conf?.mode;
  const fatto = (timerWodLog?.[dkey] || []).filter(e => e?.cond?.id === condId).at(-1);
  const record = useMemo(() => (fatto ? recordCircuiti(timerWodLog, dkey)[fatto.id] : null), [timerWodLog, dkey, fatto]);

  if (!condId || !confrontabile({ mode, cond: { id: condId } })) return null;
  if (!fatto && dkey > oggiChiave()) return null;

  if (bozza) {
    const testo = testoRisultato(mode, bozza.a, bozza.b);
    const salva = () => {
      if (fatto) removeTimerWod(dkey, fatto.id);
      logTimerWod(dkey, {
        mode, sub: mode === "amrap" ? nomeAmrap(conf.cfg) : mode === "deathby" ? nomeDeathby(conf.cfg) : "For Time",
        esercizi: null, risultato: testo, giri: [], aMano: true,
        cond: { id: condId, nome: ex.nome, categoria: ex.condData.categoria, versione: ex.condData.versioneLabel || null, ...(ex.condData.mio ? { mio: ex.condData.mio } : {}) },
      });
      setBozza(null);
    };
    return (
      <div style={{ flex: "1 0 100%", boxSizing: "border-box", marginTop: 12, background: ui.inset, borderRadius: 12, padding: 12 }}>
        <div style={{ display: "flex", gap: 10 }}>
          {CAMPI[mode].map(([k, etichetta]) => (
            <label key={k} style={{ flex: 1, fontSize: 13, color: ui.t2 }}>{etichetta[0].toUpperCase() + etichetta.slice(1)}
              <CampoNumero intero className="senza-frecce" min={0} value={bozza[k]} placeholder="0" onChange={e => setBozza(p => ({ ...p, [k]: e.target.value }))}
                style={{ display: "block", width: "100%", boxSizing: "border-box", marginTop: 5, minHeight: TAP_MIN, background: ui.card2, border: "none", borderRadius: 10, color: ui.t1, fontSize: 20, fontWeight: 700, textAlign: "center", fontFamily: "inherit", fontVariantNumeric: "tabular-nums" }} />
            </label>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <button onClick={() => setBozza(null)} style={tasto(false)}>Annulla</button>
          <button onClick={salva} disabled={!testo} style={{ ...tasto(true), ...(testo ? {} : { background: ui.card2, color: "#6B7178", cursor: "default" }) }}>Salva</button>
        </div>
        {fatto && (
          <button onClick={() => { conAnnulla("Risultato tolto", dkey, () => removeTimerWod(dkey, fatto.id)); setBozza(null); }}
            style={{ width: "100%", minHeight: TAP_MIN, marginTop: 4, background: "transparent", border: "none", color: ui.red, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
            Cancella il risultato
          </button>
        )}
      </div>
    );
  }

  if (!fatto) return (
    <button onClick={() => setBozza({ a: "", b: "" })}
      style={{ flex: "1 1 110px", marginTop: 12, padding: "0 4px", minHeight: TAP_MIN, background: "transparent", border: "1px solid rgba(207,239,50,0.5)", borderRadius: 10, color: ui.accent, fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
      Segna il risultato
    </button>
  );

  const v = valoreRisultato(fatto);
  const riga = <><span style={{ display: "block", color: ui.green, fontSize: 17, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>✓ {v ? testoValore(v) : fatto.risultato}</span><RigaRecord testo={record} /></>;
  // Quello del timer è misurato, non si riscrive: sta in "Oggi", con lo storico
  if (!fatto.aMano) return null;
  return (
    <button onClick={() => setBozza(mode === "fortime" ? { a: Math.floor(v.valore / 60), b: v.valore % 60 } : { a: v.valore, b: v.extra || "" })} aria-label={`Modifica risultato: ${testoValore(v)}`}
      style={{ display: "block", flex: "1 0 100%", minHeight: TAP_MIN, marginTop: 8, padding: 0, background: "transparent", border: "none", textAlign: "left", cursor: "pointer", fontFamily: "inherit" }}>
      {riga}
    </button>
  );
}
