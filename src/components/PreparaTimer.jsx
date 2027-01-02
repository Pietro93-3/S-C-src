// ─── TIMER, PRIMA DI PARTIRE ──────────────────────────────────────────────────
// L'anello è già diviso com'è il lavoro; sotto i numeri da toccare, poi i tasti piccoli
// che aprono il resto solo a chi serve.
import { useState } from "react";
import { disegnoTimer } from "../lib/disegnoTimer.js";
import { pastiglia } from "../lib/stiliSetup.js";
import { PannelloSuoni } from "./OpzioniTimer.jsx";
import { ui, tabularNums } from "../lib/tokens.js";

const R = 92, C = 2 * Math.PI * R;
const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const min = s => (s % 60 ? fmt(s) : `${s / 60}'`);

export function SceltaModo({ modi, mode, onMode }) {
  return (
    <div role="tablist" aria-label="Formato" style={{ display: "flex", background: ui.card, borderRadius: 14, padding: 4, marginBottom: 20 }}>
      {modi.map(m => (
        <button key={m.id} role="tab" aria-selected={mode === m.id} onClick={() => onMode(m.id)}
          style={{ flex: "1 1 auto", minHeight: 44, padding: 0, borderRadius: 10, border: "none", background: mode === m.id ? ui.card2 : "transparent", color: mode === m.id ? ui.accent : ui.t2, fontWeight: 600, fontSize: 13, letterSpacing: "-0.01em", whiteSpace: "nowrap", cursor: "pointer", fontFamily: "inherit", transition: "background 150ms ease" }}>{m.label}</button>
      ))}
    </div>
  );
}

function Anello({ mode, cfg, minuti, frase }) {
  const { pezzi, totale } = disegnoTimer(mode, cfg, minuti);
  const testo = totale != null ? fmt(totale) : mode === "deathby" ? `${[0, 1, 2].map(i => cfg.dbStartRep + i).join(", ")}…` : "0:00";
  const tutto = pezzi.reduce((s, p) => s + p.sec, 0), vuoto = pezzi.length > 1 ? 4 : 0;
  let fin = 0;
  return (
    <div style={{ position: "relative", width: 236, height: 236, margin: "0 auto" }}>
      <svg viewBox="0 0 200 200" aria-hidden="true" style={{ width: "100%", height: "100%", display: "block" }}>
        {pezzi.map((p, i) => {
          const l = (p.sec / tutto) * C, da = fin;
          fin += l;
          return <circle key={i} cx="100" cy="100" r={R} fill="none" strokeWidth="9" stroke={p.via ? ui.accent : ui.t4} strokeOpacity={p.via || 0.5}
            strokeDasharray={`${Math.max(1, l - vuoto)} ${C}`} strokeDashoffset={-da - vuoto / 2} transform="rotate(-90 100 100)" />;
        })}
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: "0 38px" }}>
        <div style={{ fontFamily: "var(--font-display)", fontSize: mode === "deathby" ? 34 : testo.length > 5 ? 52 : 64, fontWeight: 600, color: ui.t1, lineHeight: 1, whiteSpace: "nowrap", ...tabularNums }}>{testo}</div>
        <div style={{ fontSize: 13, color: ui.t2, marginTop: 8, lineHeight: 1.4 }}>{frase}</div>
      </div>
    </div>
  );
}

function Caselle({ voci, onTap, togli }) {
  return (
    <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
      {voci.map(([nome, valore, k]) => (
        <button key={k} onClick={() => onTap(k)}
          style={{ flex: 1, minWidth: 0, minHeight: 62, padding: "8px 2px", background: ui.card, border: "none", borderRadius: 16, cursor: "pointer", fontFamily: "inherit" }}>
          <span style={{ display: "block", fontSize: 20, fontWeight: 700, color: ui.t1, lineHeight: 1.15, ...tabularNums }}>{valore}</span>
          <span style={{ display: "block", fontSize: 13, color: ui.t2, marginTop: 2 }}>{nome}</span>
        </button>
      ))}
      {togli && <button onClick={togli[1]} aria-label={togli[0]} style={{ width: 44, flexShrink: 0, background: "transparent", border: "none", color: ui.t2, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>✕</button>}
    </div>
  );
}

// Le caselle di ogni formato: [nome, valore, quale scelta apre]. La prima riga c'è sempre;
// le altre solo se l'utente le ha volute, e allora si possono togliere.
function righe(mode, cfg, up) {
  const volte = (n, riposo, kn, kr, campo) => n > 1 && { voci: [["volte", n, kn], ["pausa in mezzo", min(riposo), kr]], togli: ["Togli le ripetizioni", () => up({ [campo]: 1 })] };
  const r = {
    amrap: () => [{ voci: [[cfg.amrapExtra?.length ? "1° blocco" : "durata", `${cfg.amrapMin}'`, "amrapMin"]] },
      ...(cfg.amrapExtra || []).map((b, i) => ({ voci: [["pausa", min(b.rest), `amRest${i}`], [`${i + 2}° blocco`, `${b.min}'`, `amMin${i}`]], togli: [`Togli il ${i + 2}° blocco`, () => up({ amrapExtra: cfg.amrapExtra.filter((_, j) => j !== i) })] }))],
    fortime: () => [{ voci: [["tempo massimo", cfg.capMin > 0 ? `${cfg.capMin}'` : "nessuno", "capMin"]] },
      cfg.capMin > 0 && volte(cfg.ftSets, cfg.ftSetRest, "ftSets", "ftSetRst", "ftSets"),
      cfg.ftSignal && { voci: [["un segnale ogni", min(cfg.ftSignalSec), "ftSignal"]], togli: ["Togli il segnale", () => up({ ftSignal: false })] }],
    emom: () => [{ voci: [["ogni", fmt(cfg.emomIntSec), "emomInt"], ["partenze", cfg.emomRounds, "emomTot"]] }, volte(cfg.emomSets, cfg.emomSetRest, "emomSets", "emomSetRst", "emomSets")],
    tabata: () => [{ voci: [["serie", cfg.tabRounds, "tabRounds"], ["lavoro", cfg.tabWorkSec < 60 ? `${cfg.tabWorkSec}"` : min(cfg.tabWorkSec), "tabWork"], ["riposo", cfg.tabRestSec < 60 ? `${cfg.tabRestSec}"` : min(cfg.tabRestSec), "tabRest"]] },
      volte(cfg.tabSets, cfg.tabSetRest, "tabSets", "tabSetRst", "tabSets")],
    deathby: () => [{ voci: [["ogni", fmt(cfg.dbIntSec), "dbInt"], ["si parte da", `${cfg.dbStartRep} rep`, "dbStart"]] }],
  };
  return r[mode]().filter(Boolean);
}

// Quello che si può ancora aggiungere: [scritta, cosa cambia]
function aggiunta(mode, cfg) {
  if (mode === "amrap") return ["+ Blocco", { amrapExtra: [...(cfg.amrapExtra || []), { rest: 120, min: cfg.amrapMin }] }];
  const campo = { fortime: cfg.capMin > 0 && "ftSets", emom: "emomSets", tabata: "tabSets" }[mode];
  return campo && !(cfg[campo] > 1) ? ["+ Ripeti", { [campo]: 2 }] : null;
}

export function PreparaTimer({ mode, cfg, up, minuti, frase, quanti, apriScelta, onSalva, onMiei, editor, prep, altroSuoni, aperto: iniziale = null }) {
  const [aperto, setAperto] = useState(iniziale);
  const piu = aggiunta(mode, cfg);
  const tasto = id => ({ className: "tocco", "aria-expanded": aperto === id, onClick: () => setAperto(aperto === id ? null : id) });
  const stile = on => ({ ...pastiglia, background: on ? `${ui.accent}22` : ui.card2, color: on ? ui.accent : ui.t1 });
  return (
    <>
      <Anello mode={mode} cfg={cfg} minuti={minuti} frase={frase} />
      <div style={{ marginTop: 18 }}>{righe(mode, cfg, up).map((r, i) => <Caselle key={i} {...r} onTap={apriScelta} />)}</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center", margin: "16px 0 8px" }}>
        {piu && <button className="tocco" onClick={() => up(piu[1])} style={stile(false)}>{piu[0]}</button>}
        <button {...tasto("esercizi")} style={stile(aperto === "esercizi" || quanti > 0)}>{quanti ? `${quanti} ${quanti === 1 ? "esercizio" : "esercizi"}` : "+ Esercizi"}</button>
        <button {...tasto("suoni")} style={stile(aperto === "suoni")}>Suoni</button>
        {onSalva && <button className="tocco" aria-label="Salva come circuito" onClick={onSalva} style={stile(false)}>Salva</button>}
        {onMiei && <button className="tocco" onClick={onMiei} style={stile(false)}>I miei circuiti</button>}
      </div>
      {aperto === "esercizi" && <div style={{ padding: "8px 0" }}>{editor}</div>}
      {aperto === "suoni" && (
        <div style={{ padding: "8px 0" }}>
          <PannelloSuoni prep={prep} onPrep={v => up({ prepSec: v })}>
            {mode === "fortime" && !cfg.ftSignal && <button onClick={() => up({ ftSignal: true })} style={{ width: "100%", minHeight: 48, padding: 0, background: "transparent", border: "none", color: ui.accent, fontSize: 15, fontWeight: 600, textAlign: "left", cursor: "pointer", fontFamily: "inherit" }}>+ Un segnale ogni tot</button>}
            {altroSuoni}
          </PannelloSuoni>
        </div>
      )}
    </>
  );
}
