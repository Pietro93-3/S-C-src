// ─── MODALI DEL DIARIO ALIMENTARE ─────────────────────────────────────────────
import { useIndietro } from "./useIndietro.js";
import { useState, useMemo } from "react";
import { CampoNumero } from "./CampoNumero.jsx";
import { ConfirmDialog } from "./ConfirmDialog.jsx";
import { IconClose, IconBarcode, IconMatita } from "./icons.jsx";
import { BarcodeScanner, ProdottoTrovato } from "./BarcodeScanner.jsx";
import { CampiCibo } from "./CampiCibo.jsx";
import { ModificaCibo } from "./ModificaCibo.jsx";
import { RicettaModal } from "./NutriCibi.jsx";
import { CampiMicro } from "./NutriMicro.jsx";
import { ImpattoObiettivi } from "./NutriPrimitive.jsx";
import { card, field, lbl, C_CARB, C_PROT, C_GRAS, virgola } from "./NutriBase.jsx";
import { PASTI_DEFAULT, totaliRicetta, riscalaVoce, numeroQta, unitaQta, qtaLeggibile, r0, r1 } from "../lib/nutrizione.js";
import { ui, radiusUi, spaceUi, typeUi, TAP_MIN } from "../lib/tokens.js";

const LIME = ui.accent;

const riga = { display: "flex", alignItems: "center", gap: 2, borderBottom: `1px solid ${ui.hairline}` };
const tastoRiga = { width: TAP_MIN, height: TAP_MIN, background: "transparent", border: "none", color: ui.t2, fontSize: 20, cursor: "pointer", flexShrink: 0, fontFamily: "inherit" };

const matita = { ...tastoRiga, marginRight: -12, display: "grid", placeItems: "center" };

// Una riga della libreria: si tocca e finisce nel pasto
function Scelta({ nome, sotto, kcal, onUsa, children }) {
  return (
    <div style={riga}>
      <button onClick={onUsa} style={{ flex: 1, minWidth: 0, minHeight: 52, display: "flex", alignItems: "center", gap: 10, textAlign: "left", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", padding: "6px 0" }}>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 15, color: ui.t1, fontWeight: 500 }}>{nome}</span>
          <span style={{ display: "block", fontSize: 13, color: ui.t2, marginTop: 2 }}>{sotto}</span>
        </span>
        <span style={{ fontSize: 15, fontWeight: 600, color: ui.t1, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{r0(kcal)}<span style={{ fontSize: 13, fontWeight: 400, color: ui.t2 }}> kcal</span></span>
      </button>
      {children}
    </div>
  );
}

// Aggiungi cibo. Prima si cerca fra quello che si mangia di solito, che è il
// caso di ogni giorno; il modulo per un alimento nuovo sta dietro un tasto.
export function AddFoodModal({ pastoIniziale, myFoods, recipes = [], onAdd, onClose, onRemoveMyFood, onModificaCibo, volteSegnato, onSalvaRicetta, onEliminaRicetta, targetKcal = 0, targetMacro = {} }) {
  useIndietro(onClose);
  const [pasto, setPasto] = useState(pastoIniziale);
  const [f, setF] = useState({ nome: "", qta: "", kcal: "", carb: "", prot: "", gras: "" });
  const [salva, setSalva] = useState(true);
  const [scanner, setScanner] = useState(false);
  const [trovato, setTrovato] = useState(null);
  const [cerca, setCerca] = useState("");
  const [ricetta, setRicetta] = useState(null);   // {} = nuova, oggetto = modifica
  const [daEliminare, setDaEliminare] = useState(null);
  const [modifica, setModifica] = useState(null);
  const vuota = !myFoods.length && !recipes.length;
  const [nuovo, setNuovo] = useState(vuota);
  useIndietro(() => setNuovo(false), nuovo && !vuota);

  const q = cerca.trim().toLowerCase();
  const cibi = useMemo(() => myFoods.filter(x => x.nome.toLowerCase().includes(q)), [myFoods, q]);
  const piatti = useMemo(() => recipes.filter(x => x.nome.toLowerCase().includes(q)), [recipes, q]);
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  const valido = f.nome.trim() && Number(f.kcal) > 0;
  const usa = (voce) => { onAdd({ ...voce, pasto }, false); onClose(); };

  if (scanner) {
    return <BarcodeScanner onClose={() => setScanner(false)}
      onProdotto={(prod, daCache) => { setScanner(false); setTrovato({ prod, daCache }); }} />;
  }
  if (trovato) {
    return <ProdottoTrovato prodotto={trovato.prod} daCache={trovato.daCache}
      onAnnulla={() => setTrovato(null)}
      onConferma={(voce) => { onAdd({ ...voce, pasto }, true); onClose(); }} />;
  }
  if (ricetta) {
    return <RicettaModal iniziale={ricetta.id ? ricetta : null} myFoods={myFoods}
      onSalva={r => { onSalvaRicetta(r); setRicetta(null); }} onElimina={id => { onEliminaRicetta(id); setRicetta(null); }}
      onClose={() => setRicetta(null)} />;
  }

  const secondario = { flex: 1, minHeight: 44, background: ui.card2, border: "none", borderRadius: 22, color: ui.t1, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" };

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.72)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 1000 }}>
      <div onClick={e => e.stopPropagation()} style={{
        background: ui.bg, borderRadius: `${radiusUi.card}px ${radiusUi.card}px 0 0`,
        width: "100%", maxWidth: 480, height: "92vh", boxSizing: "border-box",
        display: "flex", flexDirection: "column", overflow: "hidden",
      }}>
        <div style={{ padding: "14px 20px 14px", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", marginBottom: 12 }}>
            <div style={{ flex: 1, fontSize: 20, fontWeight: 650, color: ui.t1, letterSpacing: "-0.02em" }}>Aggiungi cibo</div>
            <button onClick={onClose} aria-label="Chiudi" style={{ ...tastoRiga, marginRight: -10, display: "grid", placeItems: "center" }}><IconClose size={20} /></button>
          </div>
          <div role="group" aria-label="Pasto" style={{ display: "flex", background: ui.card, borderRadius: 14, padding: 4 }}>
            {PASTI_DEFAULT.map(p => (
              <button key={p} onClick={() => setPasto(p)} aria-pressed={p === pasto}
                style={{ flex: "1 1 auto", minHeight: 44, padding: 0, border: "none", borderRadius: 10, background: p === pasto ? ui.card2 : "transparent", color: p === pasto ? ui.accent : ui.t2, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>{p}</button>
            ))}
          </div>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "0 20px 20px", WebkitOverflowScrolling: "touch" }}>
          {!nuovo ? (
            <>
              <input value={cerca} onChange={e => setCerca(e.target.value)} placeholder="Cerca fra i tuoi cibi" aria-label="Cerca fra i tuoi cibi"
                style={{ ...field, height: 44, border: "none", background: ui.card, borderRadius: 14, padding: "0 14px", marginBottom: 4 }} />
              {cibi.map(mf => (
                <Scelta key={mf.id} nome={mf.nome} kcal={mf.kcal} onUsa={() => usa(mf)}
                  sotto={[qtaLeggibile(mf.qta), `${virgola(r1(mf.prot))} g di proteine`].filter(Boolean).join(" · ")}>
                  <button onClick={() => setModifica(mf)} aria-label={`Modifica ${mf.nome}`} style={matita}><IconMatita size={17} color={ui.t3} strokeWidth={1.8} /></button>
                </Scelta>
              ))}
              {piatti.map(r => {
                const p = totaliRicetta(r).perPorzione;
                return (
                  <Scelta key={r.id} nome={r.nome} kcal={p.kcal} sotto="Ricetta · 1 porzione"
                    onUsa={() => usa({ nome: r.nome, qta: "1 porzione", ...p })}>
                    <button onClick={() => setRicetta(r)} aria-label={`Modifica ${r.nome}`} style={matita}><IconMatita size={17} color={ui.t3} strokeWidth={1.8} /></button>
                  </Scelta>
                );
              })}
              {!cibi.length && !piatti.length && (
                <div style={{ fontSize: 15, color: ui.t2, padding: "10px 0 4px", lineHeight: 1.5 }}>Non c'è fra i tuoi cibi. Aggiungilo qui sotto: la prossima volta lo ritrovi.</div>
              )}
            </>
          ) : (
            <>
              {!vuota && (
                <button onClick={() => setNuovo(false)} style={{ minHeight: TAP_MIN, background: "transparent", border: "none", padding: 0, color: LIME, fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>‹ I tuoi cibi</button>
              )}
              <div style={{ height: 6 }} />
              <CampiCibo valori={f} onChange={set} esempio />
              <CampiMicro valori={f} onChange={(k, v) => set(k, v)} />
              {valido && (
                <div style={{ marginTop: spaceUi.block }}>
                  <ImpattoObiettivi voce={f} targetKcal={targetKcal} targetMacro={targetMacro} />
                </div>
              )}
              <label style={{ display: "flex", alignItems: "center", gap: 10, minHeight: TAP_MIN, cursor: "pointer" }}>
                <input type="checkbox" checked={salva} onChange={e => setSalva(e.target.checked)}
                  style={{ width: 20, height: 20, accentColor: LIME, flexShrink: 0 }} />
                <span style={{ fontSize: 15, color: ui.t2 }}>Salvalo fra i tuoi cibi, così lo riusi</span>
              </label>
            </>
          )}
        </div>

        <div style={{ flexShrink: 0, padding: "10px 20px calc(12px + env(safe-area-inset-bottom, 0px))", borderTop: `1px solid ${ui.hairline}`, display: "flex", gap: 10 }}>
          {nuovo ? (
            <button onClick={() => { if (valido) { onAdd({ ...f, pasto }, salva); onClose(); } }} disabled={!valido}
              style={{ ...secondario, minHeight: 48, borderRadius: 16, fontSize: 15, fontWeight: 700, background: valido ? LIME : ui.card2, color: valido ? "#0B0C0D" : ui.t2, cursor: valido ? "pointer" : "default" }}>
              {valido ? `Aggiungi ${r0(f.kcal)} kcal` : "Scrivi nome e calorie"}
            </button>
          ) : (
            <>
              <button onClick={() => setNuovo(true)} style={secondario}>+ Cibo</button>
              <button onClick={() => setRicetta({})} style={secondario}>+ Ricetta</button>
            </>
          )}
          <button onClick={() => setScanner(true)} aria-label="Leggi il codice a barre"
            style={{ ...secondario, flex: "0 0 48px", display: "grid", placeItems: "center" }}><IconBarcode size={21} /></button>
        </div>
      </div>
      <div onClick={e => e.stopPropagation()}>
        {modifica && <ModificaCibo cibo={modifica} volte={volteSegnato} onClose={() => setModifica(null)}
          onSalva={(c, ovunque) => onModificaCibo(modifica, c, ovunque)} onElimina={() => { setDaEliminare(modifica); setModifica(null); }} />}
        <ConfirmDialog open={!!daEliminare} message={`Togliere «${daEliminare?.nome}» dai tuoi cibi? Nei giorni passati resta.`}
          confirmLabel="Togli" onConfirm={() => onRemoveMyFood(daEliminare.id)} onClose={() => setDaEliminare(null)} />
      </div>
    </div>
  );
}

// Modifica della quantità di una voce già registrata: i valori si riscalano in
// proporzione mentre scrivi, così vedi il risultato prima di confermare.
export function EditQtaModal({ voce, onSalva, onClose }) {
  useIndietro(onClose);
  const [q, setQ] = useState(() => String(numeroQta(voce.qta) || ""));
  const unita = unitaQta(voce.qta);
  const nuovaQta = `${q}${unita ? " " + unita : ""}`;
  const anteprima = riscalaVoce(voce, nuovaQta);
  const valido = numeroQta(q) > 0;

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 1000 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: "#141416", borderRadius: "16px 16px 0 0", padding: 18, width: "100%", maxWidth: 480, border: "1px solid #3A3A40", boxSizing: "border-box" }}>
        <div style={{ display: "flex", alignItems: "center", marginBottom: 4 }}>
          <span style={{ color: "#F2F3F5", fontSize: 15, fontWeight: 700, flex: 1 }}>{voce.nome}</span>
          <button onClick={onClose} aria-label="Chiudi" style={{ background: "transparent", border: "none", color: "#8B9199", cursor: "pointer", padding: 0, display: "flex" }}><IconClose size={20} /></button>
        </div>
        <div style={{ fontSize: 13, color: "#8B9199", marginBottom: 14 }}>Registrato con {qtaLeggibile(voce.qta)}</div>

        <div style={lbl}>Quantità{unita ? ` (${unita})` : ""}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button onClick={() => setQ(String(Math.max(0, (numeroQta(q) || 0) - 10)))} aria-label="Diminuisci"
            style={{ background: "#0A0A0B", border: "1px solid #3A3A40", borderRadius: 8, color: "#A3A9B1", width: 44, height: 44, fontSize: 17, cursor: "pointer", fontFamily: "inherit" }}>−</button>
          <CampoNumero value={q} onChange={e => setQ(e.target.value)} autoFocus
            style={{ ...field, flex: 1, textAlign: "center", fontFamily: "var(--font-display)", fontSize: 20 }} />
          <button onClick={() => setQ(String((numeroQta(q) || 0) + 10))} aria-label="Aumenta"
            style={{ background: "#0A0A0B", border: "1px solid #3A3A40", borderRadius: 8, color: "#A3A9B1", width: 44, height: 44, fontSize: 17, cursor: "pointer", fontFamily: "inherit" }}>+</button>
        </div>

        <div style={{ background: "#0A0A0B", borderRadius: 12, padding: 12, marginTop: 14, display: "flex", alignItems: "center", gap: 10 }}>
          <div>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 34, color: LIME, lineHeight: 1 }}>{r0(anteprima.kcal)}</div>
            <div style={{ fontSize: 13, color: "#8B9199" }}>kcal</div>
          </div>
          <div style={{ display: "flex", gap: 12, marginLeft: "auto", textAlign: "right" }}>
            {[["C", anteprima.carb, C_CARB], ["P", anteprima.prot, C_PROT], ["G", anteprima.gras, C_GRAS]].map(([k, val, c]) => (
              <div key={k}>
                <div style={{ fontFamily: "var(--font-display)", fontSize: 17, color: c }}>{r1(val)}</div>
                <div style={{ fontSize: 13, color: "#8B9199" }}>{k}</div>
              </div>
            ))}
          </div>
        </div>

        <button onClick={() => valido && onSalva(nuovaQta)} disabled={!valido}
          style={{ width: "100%", marginTop: 14, background: valido ? LIME : "#222226", color: valido ? "#1a1a00" : "#6B7178", border: "none", borderRadius: 10, padding: "13px", fontWeight: 700, fontSize: 15, cursor: valido ? "pointer" : "default", fontFamily: "inherit" }}>
          Salva
        </button>
      </div>
    </div>
  );
}

// Totale di un giorno passato senza dettagliare i pasti. Non sostituisce il
// diario: lo evita, quando ricostruire i pasti di mercoledì scorso costa più
// di quanto valga.
export function RiepilogoVeloce({ dkey, valore, onSalva }) {
  const [kcal, setKcal] = useState(String(valore ?? ""));
  const [ultimo, setUltimo] = useState(dkey);
  if (ultimo !== dkey) { setUltimo(dkey); setKcal(String(valore ?? "")); }
  const cambiato = String(valore ?? "") !== kcal.trim();

  return (
    <div style={{ ...card, padding: spaceUi.card, marginBottom: spaceUi.gap }}>
      <div style={{ ...typeUi.section, color: ui.t1, marginBottom: 6 }}>Solo il totale</div>
      <div style={{ ...typeUi.meta, color: ui.t3, marginBottom: 14 }}>
        Se non vuoi ricostruire i pasti di questo giorno, scrivi le calorie e basta.
      </div>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <CampoNumero intero value={kcal} placeholder="2100"
          onChange={e => setKcal(e.target.value)}
          style={{ ...field, flex: 1 }} />
        <button onClick={() => { onSalva(Number(kcal) || 0); }} disabled={!cambiato}
          style={{
            height: 44, padding: "0 20px", borderRadius: radiusUi.chip, border: "none",
            background: cambiato ? ui.accent : ui.card2, color: cambiato ? "#0B0C0D" : ui.t4,
            fontWeight: 650, fontSize: 15, cursor: cambiato ? "pointer" : "default", fontFamily: "inherit",
          }}>
          Salva
        </button>
      </div>
    </div>
  );
}
