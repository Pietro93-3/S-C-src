// ─── VUOI CONFERMARE LE MODIFICHE? ────────────────────────────────────────────
// Cambiando un protocollo in corso il diario resta com'era finché non si conferma.
// Mentre si è in Protocolli la domanda sta in una barra in basso; uscendo senza rispondere, o
// riaprendo l'app, si chiede una volta: prima bastava scordarsi un tasto e il diario restava vecchio.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useAppContext } from "../store/AppContext.jsx";
import { Foglio } from "./Foglio.jsx";
import { ui } from "../lib/tokens.js";

const tasto = si => ({ flex: 1, minHeight: 44, border: "none", borderRadius: 12, background: si ? ui.accent : "#2A2C31", color: si ? "#1A1A00" : ui.t1, fontSize: 15, fontWeight: 650, cursor: "pointer", fontFamily: "inherit" });
const DOMANDA = "Vuoi confermare le modifiche?";
const SPIEGA = "Aggiorno gli allenamenti ancora da fare. Quelli già fatti restano com'erano.";

export function BarraConferma() {
  const { modificheInSospeso: m, confermaModifiche, annullaModifiche } = useAppContext();
  const [fatto, setFatto] = useState(null);
  useEffect(() => { if (!fatto) return; const t = setTimeout(() => setFatto(null), 2500); return () => clearTimeout(t); }, [fatto]);
  useEffect(() => { if (m) setFatto(null); }, [m]);
  if (!m && !fatto) return null;
  return (
    <>
      <div style={{ height: m ? 104 : 0 }} />
      {createPortal(
        <div role={m ? "region" : "status"} aria-label={m ? DOMANDA : undefined}
          style={{ position: "fixed", zIndex: 90, left: 12, right: 12, bottom: "calc(10px + var(--navbar-h))", maxWidth: 456, margin: "0 auto", boxSizing: "border-box", padding: "12px 14px", borderRadius: 18, background: "#1F2024", boxShadow: "0 10px 30px rgba(0,0,0,0.5)" }}>
          {m ? (
            <>
              <div style={{ fontSize: 15, fontWeight: 650, color: ui.t1 }}>{DOMANDA}</div>
              <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                <button onClick={() => { annullaModifiche(); setFatto("Modifiche scartate"); }} style={tasto(false)}>Scarta</button>
                <button onClick={() => { confermaModifiche(); setFatto("✓ Calendario aggiornato"); }} style={tasto(true)}>Conferma</button>
              </div>
            </>
          ) : <div style={{ fontSize: 15, fontWeight: 600, color: ui.t1, textAlign: "center" }}>{fatto}</div>}
        </div>, document.body)}
    </>
  );
}

export function ChiediConferma({ view }) {
  const { modificheInSospeso: m, confermaModifiche, annullaModifiche } = useAppContext();
  const [chiedi, setChiedi] = useState(true), prima = useRef(view);
  useEffect(() => {
    if (prima.current === "feedback" && view !== "feedback") setChiedi(true);
    prima.current = view;
  }, [view]);
  if (!m || !chiedi || view === "feedback") return null;
  const poi = fai => () => { fai?.(); setChiedi(false); };
  return (
    <Foglio titolo={DOMANDA} sotto={`${m.nome || "Protocollo"}. ${SPIEGA}`} onClose={poi()}>
      <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
        <button onClick={poi(annullaModifiche)} style={tasto(false)}>Scarta</button>
        <button onClick={poi(confermaModifiche)} style={tasto(true)}>Conferma</button>
      </div>
      <button onClick={poi()} style={{ display: "block", width: "100%", minHeight: 44, marginTop: 6, background: "transparent", border: "none", color: ui.t2, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>Decido dopo</button>
    </Foglio>
  );
}
