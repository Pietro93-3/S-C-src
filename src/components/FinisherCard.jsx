// ─── SCHEDA DEL FINISHER ──────────────────────────────────────────────────────
// A fine allenamento si hanno poche energie e le mani sudate: si tocca un giro
// quando lo si finisce, e basta. Serie e ripetizioni di ogni esercizio le
// ricava lib/finisher.js. La dose si corregge solo se è andata diversamente.
import { useState } from "react";
import { ui, font, tabularNums, TAP_MIN } from "../lib/tokens.js";
import { leggiFinisher, giriMostrati, doseNelGiro, doseVariabile, totaliFinisher, fmtDurata, FINISHER_COLORE, GIRI_MAX } from "../lib/finisher.js";
import { COND_WORKOUTS } from "../data/conditioning.js";
import { testoEn } from "../lib/nomiEsercizi.js";

const TONO = "#2B2412", TENUE = "#B9B09A", SCURO = "#1A1404";

export function StrisciaFinisher() {
  return (
    <div style={{ background: FINISHER_COLORE, color: SCURO, borderRadius: "11px 11px 0 0", padding: "7px 16px", fontSize: 13, fontWeight: 700 }}>
      Finisher
    </div>
  );
}

const conUnita = (n, tipo) => (n == null ? "—" : tipo === "sec" ? fmtDurata(n) : tipo === "m" ? `${n} m` : String(n));

function Dose({ e, corretta, onCorreggi }) {
  const [modifica, setModifica] = useState(null);
  const lato = e.perLato ? "/lato" : "";
  const nome = testoEn(e.nome);
  // Scale e piramidi cambiano dose a ogni giro: un numero solo le falserebbe.
  if (doseVariabile(e)) {
    const d = e.dosi.filter(x => x > 0);
    const testo = e.finale ? conUnita(d[0], e.tipo) : `${d[0]}→${d.at(-1) === d[0] ? Math.max(...d) : d.at(-1)}${e.tipo === "sec" ? '"' : ""}`;
    return <span style={{ minWidth: 64, textAlign: "center", fontSize: 14, color: TENUE, ...tabularNums }}>{testo}{lato}</span>;
  }
  if (modifica != null) {
    const salva = () => {
      const n = Math.round(Number(modifica));
      onCorreggi(n > 0 && n !== e.dosi[0] ? n : null);
      setModifica(null);
    };
    return (
      <input autoFocus type="number" inputMode="numeric" min={1} aria-label={`Dose di ${nome}`} value={modifica}
        onFocus={ev => ev.target.select()} onChange={ev => setModifica(ev.target.value)} onBlur={salva}
        onKeyDown={ev => { if (ev.key === "Enter") ev.currentTarget.blur(); }}
        style={{ width: 64, height: 40, boxSizing: "border-box", borderRadius: 10, border: `1.5px solid ${FINISHER_COLORE}`, background: TONO, color: ui.t1, fontSize: 16, fontWeight: 600, textAlign: "center", fontFamily: "inherit" }} />
    );
  }
  const val = corretta ?? e.dosi[0];
  return (
    <button onClick={() => setModifica(String(val ?? ""))} aria-label={`Correggi ${nome}`}
      style={{ minWidth: 64, height: 40, padding: "0 8px", border: "none", borderRadius: 10, background: TONO, color: corretta != null ? FINISHER_COLORE : ui.t1, fontFamily: font.displayFamily, fontSize: 16, fontWeight: 600, cursor: "pointer", ...tabularNums }}>
      {conUnita(val, e.tipo)}{lato && <span style={{ fontSize: 12, fontWeight: 500, color: TENUE }}>{lato}</span>}
    </button>
  );
}

export function FinisherCard({ ex, onSalva, onTimer, onSostituisci, children }) {
  const [istruzioni, setIstruzioni] = useState(false);
  const letto = leggiFinisher(ex.condData);
  if (!letto) return null;
  const fin = ex.finisher || { fatti: 0 };
  const fatti = fin.fatti || 0;
  const caselle = giriMostrati(letto, fin);
  // Oltre i giri previsti si va solo dove ogni giro è uguale: una scala finisce.
  const allungabile = caselle < GIRI_MAX && !letto.esercizi.some(doseVariabile);
  const previsti = letto.aperto ? letto.formato
    : [letto.formato, letto.giri > 1 ? `${letto.giriMin !== letto.giri ? `${letto.giriMin}-` : ""}${letto.giri} giri previsti` : "un giro solo"].filter(Boolean).join(" · ");
  const tot = totaliFinisher({ ...ex, finisher: fin });
  const riepilogo = [`${tot.serie} serie`, tot.reps && `${tot.reps} reps`, tot.sec && fmtDurata(tot.sec), tot.m && `${tot.m} m`].filter(Boolean).join(" · ");
  const corpo = COND_WORKOUTS.find(w => w.id === ex.condData.condId)?.corpo || (ex.condData.versioneTesto ? [ex.condData.versioneTesto] : []);

  const correggi = (i, n) => {
    const dosi = { ...(fin.dosi || {}) };
    if (n == null) delete dosi[i]; else dosi[i] = n;
    onSalva({ ...fin, dosi });
  };
  const secondario = { minHeight: TAP_MIN, padding: "0 4px", background: "transparent", border: "none", color: TENUE, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" };

  return (
    <div style={{ padding: "0 16px 14px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 12 }}>
        <span style={{ fontSize: 13, color: TENUE }}>{previsti}</span>
        <button onClick={onTimer}
          style={{ minHeight: TAP_MIN, padding: "0 14px", border: "none", borderRadius: 14, background: TONO, color: FINISHER_COLORE, fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", flexShrink: 0 }}>
          Cronometro
        </button>
      </div>

      <div style={{ fontSize: 13, fontWeight: 600, color: ui.t1, marginBottom: 8 }}>Giri fatti</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(6, minmax(0, 1fr))", gap: 7, marginBottom: 14 }}>
        {Array.from({ length: caselle }, (_, i) => {
          const fatto = i < fatti;
          return (
            // Toccare l'ultimo giro fatto lo toglie: è così che si rimedia a un tocco di troppo
            <button key={i} aria-pressed={fatto} aria-label={`Giro ${i + 1}`}
              onClick={() => onSalva({ ...fin, fatti: i + 1 === fatti ? i : i + 1 })}
              style={{ height: 48, border: "none", borderRadius: 14, background: fatto ? FINISHER_COLORE : TONO, color: fatto ? SCURO : TENUE, fontFamily: font.displayFamily, fontSize: 20, fontWeight: 600, cursor: "pointer", padding: 0 }}>
              {fatto ? "✓" : i + 1}
            </button>
          );
        })}
        {allungabile && (
          <button aria-label="Aggiungi un giro" onClick={() => onSalva({ ...fin, tot: caselle + 1 })}
            style={{ height: 48, border: "1px dashed #6B5A2A", borderRadius: 14, background: "transparent", color: TENUE, fontSize: 21, cursor: "pointer", padding: 0, fontFamily: "inherit" }}>+</button>
        )}
      </div>

      {letto.esercizi.map((e, i) => {
        const somma = Array.from({ length: fatti }, (_, g) => doseNelGiro(e, g, fin.dosi?.[i]) || 0).reduce((a, b) => a + b, 0);
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 50, borderTop: `1px solid ${TONO}` }}>
            <span style={{ flex: 1, minWidth: 0, fontSize: 14.5, color: ui.t1 }}>{testoEn(e.nome)}</span>
            <Dose e={e} corretta={fin.dosi?.[i]} onCorreggi={n => correggi(i, n)} />
            <span style={{ width: 58, textAlign: "right", fontSize: 13, color: TENUE, ...tabularNums }}>{somma ? `${conUnita(somma, e.tipo)} tot` : "—"}</span>
          </div>
        );
      })}

      <div style={{ background: "#0F0D07", borderRadius: 14, padding: "11px 14px", marginTop: 8, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
        <span style={{ fontSize: 13, color: TENUE }}>Nei progressi</span>
        <span style={{ fontSize: 14, fontWeight: 700, color: fatti ? FINISHER_COLORE : TENUE, textAlign: "right", ...tabularNums }}>{fatti ? riepilogo : "segna i giri fatti"}</span>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
        {corpo.length > 0 ? <button onClick={() => setIstruzioni(a => !a)} aria-expanded={istruzioni} style={secondario}>{istruzioni ? "Nascondi istruzioni" : "Istruzioni"}</button> : <span />}
        <button onClick={onSostituisci} style={secondario}>Sostituisci</button>
      </div>
      {istruzioni && corpo.map((r, i) => <div key={i} style={{ fontSize: 13, color: TENUE, lineHeight: 1.5, marginBottom: 5 }}>{testoEn(r)}</div>)}
      {ex.commento && <div style={{ color: FINISHER_COLORE, fontSize: 13, fontWeight: 600, marginTop: 6 }}>✓ {ex.commento}</div>}
      {children}
    </div>
  );
}
