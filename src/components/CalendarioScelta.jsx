// ─── CALENDARIO DI SCELTA ─────────────────────────────────────────────────────
// Griglia del mese in un foglio, per saltare a un giorno lontano.
//
// Prima qui c'era <input type="date">: funzionava, ma il pannello che apre lo
// disegna il sistema operativo — chiaro su Android, con i suoi caratteri e i
// suoi colori, e senza nessuna delle informazioni che servono qui (quali giorni
// hai gia' registrato). Questa griglia usa lo stesso linguaggio del calendario
// del diario: oggi disco pieno, selezionato disco neutro, pallino sotto i giorni
// con qualcosa dentro.
import { useIndietro } from "./useIndietro.js";
import { useState } from "react";
import { createPortal } from "react-dom";
import { ui, radiusUi } from "../lib/tokens.js";
import { dayKey } from "../lib/schedule.js";

const MESI = ["Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno",
  "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"];

export function CalendarioScelta({ dkey, oggiKey, minKey, maxKey, registrati = {}, onScegli, onChiudi }) {
  const [y0, m0] = dkey.split("-").map(Number);
  useIndietro(onChiudi);
  const [vista, setVista] = useState({ y: y0, m: m0 - 1 });
  const { y, m } = vista;

  const primo = new Date(y, m, 1);
  const offset = (primo.getDay() + 6) % 7;          // lunedì = 0
  const giorni = new Date(y, m + 1, 0).getDate();
  const celle = [...Array(offset).fill(null), ...Array.from({ length: giorni }, (_, i) => i + 1)];

  const passa = (d) => {
    const n = new Date(y, m + d, 1);
    setVista({ y: n.getFullYear(), m: n.getMonth() });
  };
  const freccia = (etichetta, d) => (
    <button onClick={() => passa(d)} aria-label={etichetta}
      style={{ width: 34, height: 34, borderRadius: 999, border: "none", background: ui.card2, color: ui.t2, cursor: "pointer", fontFamily: "inherit", fontSize: 15, flexShrink: 0 }}>
      {d < 0 ? "‹" : "›"}
    </button>
  );

  return createPortal(
    <>
      <div onClick={onChiudi} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 1300 }} />
      <div role="dialog" aria-label="Scegli il giorno"
        style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 1301, maxWidth: 480, margin: "0 auto", padding: "0 12px calc(12px + env(safe-area-inset-bottom, 0px))", boxSizing: "border-box" }}>
        <div style={{ background: ui.card2, borderRadius: radiusUi.card, padding: "18px 16px 16px", boxShadow: "0 20px 60px rgba(0,0,0,0.6)" }}>

          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
            {freccia("Mese precedente", -1)}
            <span style={{ flex: 1, textAlign: "center", fontSize: 17, fontWeight: 600, color: ui.t1, letterSpacing: "-0.02em" }}>
              {MESI[m]} {y}
            </span>
            {freccia("Mese successivo", +1)}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", marginBottom: 6 }}>
            {["lun", "mar", "mer", "gio", "ven", "sab", "dom"].map(g => (
              <div key={g} style={{ textAlign: "center", fontSize: 13, color: ui.t3 }}>{g}</div>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)" }}>
            {celle.map((d, i) => {
              if (d == null) return <div key={"v" + i} />;
              const k = dayKey(y, m, d);
              const oltre = (maxKey && k > maxKey) || (minKey && k < minKey);
              const sel = k === dkey;
              const oggi = k === oggiKey;
              const haDati = (registrati[k] || []).length > 0;
              return (
                <button key={k} onClick={() => !oltre && onScegli(k)} disabled={oltre} aria-label={`Giorno ${d}`}
                  style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, background: "transparent", border: "none", padding: "4px 0 7px", cursor: oltre ? "default" : "pointer", fontFamily: "inherit" }}>
                  <span style={{
                    width: 34, height: 34, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 15, fontWeight: sel || oggi ? 600 : 400, letterSpacing: "-0.02em",
                    background: oggi ? ui.accent : sel ? "rgba(255,255,255,0.11)" : "transparent",
                    color: oggi ? "#1a1a00" : oltre ? ui.t4 : ui.t1,
                  }}>{d}</span>
                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: haDati && !oltre ? ui.accent : "transparent" }} />
                </button>
              );
            })}
          </div>

          <button onClick={onChiudi}
            style={{ width: "100%", marginTop: 12, background: "transparent", border: "none", color: ui.t2, fontSize: 15, padding: "12px 0", cursor: "pointer", fontFamily: "inherit" }}>
            Chiudi
          </button>
        </div>
      </div>
    </>,
    document.body
  );
}
