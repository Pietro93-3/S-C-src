// ─── I MIEI CIRCUITI: fogli e schede ──────────────────────────────────────────
import { useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { Foglio } from "./Foglio.jsx";
import { ConfirmDialog } from "./ConfirmDialog.jsx";
import { useAggiungiCircuito } from "./useAggiungiCircuito.js";
import { circuitiRipetuti } from "../lib/blocco.js";
import { BarreProve } from "./GraficiConfronto.jsx";
import { risultatiDiCircuito } from "../lib/storicoCondizionamento.js";
import { riassunto, righeEsercizi, comeWorkout, versioneMio, NOME_MAX } from "../lib/mieiCircuiti.js";
import { pacchettoCircuito } from "../lib/condividi.js";
import { FoglioInvia } from "./Condivisione.jsx";
import { testoEn } from "../lib/nomiEsercizi.js";
import { ui, radiusUi, typeUi, TAP_MIN } from "../lib/tokens.js";

const CARDIO = [[null, "No"], ["facile", "Facile"], ["moderata", "Moderato"], ["intensa", "Intenso"]];
const inCardio = c => (c ? ` · ${CARDIO.find(x => x[0] === c)[1].toLowerCase()}` : "");

const grande = (on = true) => ({ width: "100%", minHeight: 50, borderRadius: 14, border: "none", background: on ? ui.accent : ui.card, color: on ? "#1A1A00" : "#6B7178", fontSize: 15, fontWeight: 700, cursor: on ? "pointer" : "default", fontFamily: "inherit" });

export function SalvaCircuito({ sotto, iniziale = {}, onSalva, onClose }) {
  const [nome, setNome] = useState(iniziale.nome || "");
  const [cardio, setCardio] = useState(iniziale.id ? iniziale.cardio || null : "intensa");
  const ok = !!nome.trim();
  return (
    <Foglio titolo={iniziale.id ? "Salva le modifiche" : "Salva come circuito"} sotto={sotto} onClose={onClose}>
      <label style={{ display: "block", ...typeUi.meta, color: ui.t2, marginTop: 16 }}>Nome
        <input value={nome} maxLength={NOME_MAX} autoFocus={!iniziale.id} placeholder="es. Tabata kettlebell" onChange={e => setNome(e.target.value)}
          style={{ display: "block", width: "100%", boxSizing: "border-box", marginTop: 6, minHeight: 48, padding: "0 14px", background: ui.inset, border: "none", borderRadius: 12, color: ui.t1, fontSize: 15, fontFamily: "inherit" }} />
      </label>
      <div style={{ ...typeUi.meta, color: ui.t2, margin: "18px 0 8px" }}>Conta come cardio</div>
      <div role="radiogroup" aria-label="Conta come cardio" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {CARDIO.map(([id, l]) => (
          <button key={l} role="radio" aria-checked={cardio === id} onClick={() => setCardio(id)}
            style={{ minHeight: TAP_MIN, padding: "0 15px", borderRadius: 999, border: "none", background: cardio === id ? ui.accent : "#1F2126", color: cardio === id ? "#1A1A00" : ui.t2, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>{l}</button>
        ))}
      </div>
      <button disabled={!ok} onClick={() => onSalva({ nome, cardio })} style={{ ...grande(ok), marginTop: 22 }}>Salva</button>
    </Foglio>
  );
}

export function ScegliCircuito({ circuiti, onScegli, onClose }) {
  return (
    <Foglio titolo="I miei circuiti" sotto="Tocca per prepararlo nel timer" onClose={onClose}>
      <div style={{ marginTop: 10 }}>
        {circuiti.map(c => (
          <button key={c.id} onClick={() => onScegli(c)}
            style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 60, padding: "8px 0", background: "transparent", border: "none", borderTop: `1px solid ${ui.hairline}`, cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", fontSize: 15, fontWeight: 600, color: ui.t1, overflowWrap: "anywhere" }}>{c.nome}</span>
              <span style={{ display: "block", fontSize: 13, color: ui.t2, marginTop: 2 }}>{riassunto(c)}</span>
            </span>
            <span aria-hidden="true" style={{ color: ui.accent, fontSize: 15 }}>▶</span>
          </button>
        ))}
      </div>
    </Foglio>
  );
}

export function SchedaMia({ c, giorno, onModifica }) {
  const { timerWodLog, eliminaCircuito, setCircuitoBozza, setTimerDkey, setView } = useAppContext();
  const aggiungi = useAggiungiCircuito();
  const [aperta, setAperta] = useState(false);
  const [conferma, setConferma] = useState(false);
  const [invia, setInvia] = useState(false);
  const volte = risultatiDiCircuito(timerWodLog, c.id);
  const confronto = circuitiRipetuti(timerWodLog).find(x => x.id === c.id);
  const bottone = { minHeight: 46, borderRadius: radiusUi.chip, border: "none", fontSize: 15, fontWeight: 650, cursor: "pointer", fontFamily: "inherit" };
  return (
    <div style={{ background: ui.card, borderRadius: radiusUi.card, marginBottom: 10, overflow: "clip" }}>
      <button onClick={() => setAperta(a => !a)} aria-expanded={aperta}
        style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", padding: "17px 18px", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", ...typeUi.section, color: ui.t1, overflowWrap: "anywhere" }}>{c.nome}</span>
          <span style={{ display: "block", fontSize: 13, color: ui.t2, marginTop: 3 }}>{c.mode === "fasi" ? `${c.cfg.tipo.toUpperCase()} · ` : ""}{riassunto(c)}{c.mode === "fasi" ? "" : inCardio(c.cardio)}</span>
        </span>
        <span style={{ color: ui.t3, fontSize: 15, transform: aperta ? "rotate(90deg)" : "none", transition: "transform 180ms ease-out" }}>›</span>
      </button>
      {aperta && (
        <div style={{ padding: "0 18px 10px" }}>
          {righeEsercizi(c).length > 0 && (
            <div style={{ background: ui.inset, borderRadius: radiusUi.chip, padding: "13px 15px", fontSize: 15, lineHeight: 1.7, color: ui.t2 }}>
              {righeEsercizi(c).map((r, i) => <div key={i}>{testoEn(r)}</div>)}
            </div>
          )}
          {volte.length > 0 && (
            <div style={{ fontSize: 13, color: ui.t2, marginTop: 12 }}>
              Fatto {volte.length} {volte.length === 1 ? "volta" : "volte"} · l'ultima il {new Date(volte[0].data + "T12:00:00").toLocaleDateString("it-IT", { day: "numeric", month: "long" })}
            </div>
          )}
          {confronto && <div style={{ marginTop: 8 }}><BarreProve prove={confronto.prove.slice(-4)} /></div>}
          <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
            <button onClick={() => { aggiungi(giorno, comeWorkout(c), versioneMio); setView("calendar"); }} style={{ ...bottone, flex: 2, background: ui.accent, color: "#0B0C0D" }}>+ Aggiungi al diario</button>
            <button onClick={() => { if (c.mode === "fasi") { onModifica(c); return; } setCircuitoBozza(c); setTimerDkey(null); setView("timer"); }} style={{ ...bottone, flex: 1, background: "#1F2126", color: ui.t1 }}>Modifica</button>
          </div>
          <button onClick={() => setInvia(true)} style={{ ...bottone, width: "100%", marginTop: 8, background: "#1F2126", color: ui.t1 }}>Condividi</button>
          <button onClick={() => setConferma(true)} style={{ width: "100%", minHeight: TAP_MIN, marginTop: 4, background: "transparent", border: "none", color: ui.red, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Elimina circuito</button>
          {invia && <FoglioInvia titolo={c.nome} prepara={() => ({ dati: pacchettoCircuito(c) })} onClose={() => setInvia(false)} />}
        </div>
      )}
      <ConfirmDialog open={conferma} danger confirmLabel="Elimina" message={`Elimino «${c.nome}»? Le volte già in diario restano.`} onConfirm={() => eliminaCircuito(c.id)} onClose={() => setConferma(false)} />
    </div>
  );
}

const tratteggio = { width: "100%", minHeight: 50, marginTop: 4, borderRadius: 14, border: "1px dashed rgba(255,255,255,0.2)", background: "transparent", color: ui.t1, fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" };

// Nella scheda CBI o CAI: i miei di quel tipo, sopra a quelli del catalogo
export function MieiDelTipo({ tipo, giorno, onForma }) {
  const { mieiCircuiti } = useAppContext();
  return (
    <div style={{ marginBottom: 18 }}>
      {mieiCircuiti.filter(c => c.mode === "fasi" && c.cfg.tipo === tipo).map(c => <SchedaMia key={c.id} c={c} giorno={giorno} onModifica={onForma} />)}
      <button onClick={() => onForma({ tipo })} style={tratteggio}>+ Crea il tuo {tipo.toUpperCase()}</button>
    </div>
  );
}

export function PannelloMiei({ giorno, onForma }) {
  const { mieiCircuiti, setCircuitoBozza, setTimerDkey, setView } = useAppContext();
  const [scelta, setScelta] = useState(false);
  const voce = { display: "block", width: "100%", minHeight: 64, padding: "10px 0", background: "transparent", border: "none", borderTop: `1px solid ${ui.hairline}`, cursor: "pointer", fontFamily: "inherit", textAlign: "left" };
  const testi = (t, s) => <><span style={{ display: "block", fontSize: 15, fontWeight: 600, color: ui.t1 }}>{t}</span><span style={{ display: "block", fontSize: 13, color: ui.t2, marginTop: 2 }}>{s}</span></>;
  return (
    <>
      <div style={{ fontSize: 20, fontWeight: 650, color: ui.t1, letterSpacing: "-0.02em", marginBottom: 12 }}>I miei circuiti</div>
      {!mieiCircuiti.length && (
        <p style={{ ...typeUi.body, color: ui.t2, margin: "0 0 16px" }}>Qui trovi quelli che crei tu: circuiti con esercizi, oppure corsa, bici e altro cardio. Li ritrovi anche nel Timer.</p>
      )}
      {mieiCircuiti.map(c => <SchedaMia key={c.id} c={c} giorno={giorno} onModifica={onForma} />)}
      <button onClick={() => setScelta(true)} style={mieiCircuiti.length ? tratteggio : grande()}>+ Crea circuito</button>
      {scelta && (
        <Foglio titolo="Cosa vuoi creare?" onClose={() => setScelta(false)}>
          <div style={{ marginTop: 14 }}>
            <button onClick={() => { setScelta(false); setCircuitoBozza({}); setTimerDkey(null); setView("timer"); }} style={voce}>{testi("Circuito con esercizi", "AMRAP, a tempo, EMOM, Tabata, Death by")}</button>
            <button onClick={() => { setScelta(false); onForma({ tipo: "cai" }); }} style={voce}>{testi("Cardio CAI o CBI", "Corsa, bici, vogatore… a intervalli o a ritmo costante")}</button>
          </div>
        </Foglio>
      )}
    </>
  );
}
