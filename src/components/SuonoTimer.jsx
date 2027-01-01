// ─── SUONO E VOLUME DEI TIMER ─────────────────────────────────────────────────
// Volume: con la musica nelle cuffie il bip di prima non si sentiva, la scala
// arriva oltre l'unità e il tasto di prova permette di tararlo mentre suona.
// Suono: lo stile vale per tutti i timer, recupero e Afterburner compresi.
import { useState } from "react";
import { volumeTimer, impostaVolumeTimer, provaSuono, STILI, stileSuono, impostaStileSuono, voceGuida, impostaVoceGuida, cePerParlare, dici, sbloccaAudio, ceSilenzioso, ancheInSilenzioso, impostaAncheInSilenzioso } from "../lib/suonoTimer.js";
import { Interruttore } from "./Recupero.jsx";
import { InterruttoreSchermo } from "./SchermoFase.jsx";
import { Foglio } from "./Foglio.jsx";
import { ui, TAP_MIN } from "../lib/tokens.js";

export function SuonoTimer() {
  const [vol, setVol] = useState(() => volumeTimer());
  const [stile, setStile] = useState(() => stileSuono());
  const [aperto, setAperto] = useState(false);
  const [voce, setVoce] = useState(() => voceGuida());
  const [zitto, setZitto] = useState(() => ancheInSilenzioso());
  const pct = Math.round(vol * 100);
  const cambia = (v) => setVol(impostaVolumeTimer(v));
  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0 2px" }}>
        <span style={{ fontSize: 13, color: ui.t3, flexShrink: 0 }}>Volume</span>
        <input type="range" min="0" max="100" step="5" value={pct}
          onChange={e => cambia(Number(e.target.value) / 100)}
          onPointerUp={() => provaSuono()}
          aria-label="Volume dei segnali acustici"
          style={{ flex: 1, accentColor: ui.accent, minWidth: 0 }} />
        <span style={{ fontSize: 13, color: pct === 0 ? "#F0883E" : ui.t2, width: 42, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
          {pct === 0 ? "muto" : `${pct}%`}
        </span>
      </div>
      <button type="button" onClick={() => setAperto(true)}
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", minHeight: TAP_MIN, padding: 0, background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 13, color: ui.t3 }}>
        <span>Suono</span>
        <span style={{ color: ui.t1, fontWeight: 600 }}>{STILI.find(s => s.id === stile).nome} <span style={{ color: ui.t3 }}>›</span></span>
      </button>
      {ceSilenzioso() && (
        <Interruttore nome="Suona anche in silenzioso" sotto={zitto ? "Ferma la musica delle altre app" : "Con l'iPhone in silenzioso non si sente"} on={zitto}
          onClick={() => { setZitto(impostaAncheInSilenzioso(!zitto)); provaSuono(); }} />
      )}
      {cePerParlare() && (
        <Interruttore nome="Dimmi cosa viene dopo" sotto="Una voce annuncia il prossimo esercizio" on={voce}
          onClick={() => { sbloccaAudio(); if (impostaVoceGuida(!voce)) dici([["Poi, 5", "it"], ["Pull-up", "en"]]); setVoce(!voce); }} />
      )}
      <InterruttoreSchermo />
      {aperto && (
        <Foglio titolo="Suono dei timer" sotto="Tocca per sentire la partenza e il riposo" onClose={() => setAperto(false)}>
          <div role="radiogroup" aria-label="Suono dei timer" style={{ marginTop: 10 }}>
            {STILI.map(s => {
              const sel = s.id === stile;
              return (
                <button key={s.id} role="radio" aria-checked={sel} onClick={() => { setStile(impostaStileSuono(s.id)); provaSuono(); }}
                  style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 60, padding: "8px 0", background: "transparent", border: "none", borderTop: `1px solid ${ui.hairline}`, cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: "block", fontSize: 15, fontWeight: 600, color: sel ? ui.accent : ui.t1 }}>{s.nome}</span>
                    <span style={{ display: "block", fontSize: 13, color: ui.t2, marginTop: 2 }}>{s.testo}</span>
                  </span>
                  <span aria-hidden="true" style={{ width: 20, height: 20, borderRadius: 999, boxSizing: "border-box", border: sel ? `6px solid ${ui.accent}` : "2px solid #3A3A40" }} />
                </button>
              );
            })}
          </div>
          {pct === 0 && <div style={{ fontSize: 13, color: "#F0883E", marginTop: 10 }}>Il volume è a zero: alzalo per sentirli.</div>}
          <button onClick={() => setAperto(false)}
            style={{ width: "100%", minHeight: 50, marginTop: 16, borderRadius: 14, border: "none", background: ui.accent, color: "#1A1A00", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Fatto</button>
        </Foglio>
      )}
    </>
  );
}
