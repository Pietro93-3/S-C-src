// ─── MODALI DEL DIARIO ALIMENTARE ─────────────────────────────────────────────
import { useState, useMemo } from "react";
import { CampoNumero } from "./CampoNumero.jsx";
import { ConfirmDialog } from "./ConfirmDialog.jsx";
import { IconClose, IconBarcode } from "./icons.jsx";
import { BarcodeScanner, ProdottoTrovato } from "./BarcodeScanner.jsx";
import { RicettaModal } from "./NutriCibi.jsx";
import { CampiMicro } from "./NutriMicro.jsx";
import { ImpattoObiettivi } from "./NutriPrimitive.jsx";
import { card, field, lbl, C_CARB, C_PROT, C_GRAS, Segmento } from "./NutriBase.jsx";
import { PASTI_DEFAULT, totaliRicetta, riscalaVoce, numeroQta, unitaQta, r0, r1 } from "../lib/nutrizione.js";
import { ui, radiusUi, spaceUi, typeUi, TAP_MIN } from "../lib/tokens.js";

const LIME = ui.accent;

const riga = { display: "flex", alignItems: "center", gap: 4, background: ui.card, borderRadius: radiusUi.tight, marginBottom: 8, paddingLeft: 16 };
const tastoRiga = { width: TAP_MIN, height: TAP_MIN, background: "transparent", border: "none", color: ui.t2, fontSize: 19, cursor: "pointer", flexShrink: 0, fontFamily: "inherit" };

// Una riga della libreria: si tocca e finisce nel pasto
function Scelta({ nome, sotto, kcal, onUsa, children }) {
  return (
    <div style={riga}>
      <button onClick={onUsa} style={{ flex: 1, minWidth: 0, minHeight: 60, display: "flex", alignItems: "center", gap: 10, textAlign: "left", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", padding: "8px 0" }}>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 15.5, color: ui.t1, fontWeight: 500 }}>{nome}</span>
          <span style={{ display: "block", fontSize: 13.5, color: ui.t2, marginTop: 2 }}>{sotto}</span>
        </span>
        <span style={{ fontSize: 15.5, fontWeight: 600, color: ui.t1, fontVariantNumeric: "tabular-nums" }}>{r0(kcal)} kcal</span>
      </button>
      {children}
    </div>
  );
}

// Aggiungi cibo. Prima si cerca fra quello che si mangia di solito, che è il
// caso di ogni giorno; il modulo per un alimento nuovo sta dietro un tasto.
export function AddFoodModal({ pastoIniziale, myFoods, recipes = [], onAdd, onClose, onRemoveMyFood, onSalvaRicetta, targetKcal = 0, targetMacro = {} }) {
  const [pasto, setPasto] = useState(pastoIniziale);
  const [f, setF] = useState({ nome: "", qta: "", kcal: "", carb: "", prot: "", gras: "" });
  const [salva, setSalva] = useState(true);
  const [scanner, setScanner] = useState(false);
  const [trovato, setTrovato] = useState(null);
  const [cerca, setCerca] = useState("");
  const [ricetta, setRicetta] = useState(null);   // {} = nuova, oggetto = modifica
  const [daEliminare, setDaEliminare] = useState(null);
  const vuota = !myFoods.length && !recipes.length;
  const [nuovo, setNuovo] = useState(vuota);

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
      onSalva={r => { onSalvaRicetta(r); setRicetta(null); }}
      onClose={() => setRicetta(null)} />;
  }

  const secondario = { flex: 1, minHeight: 50, background: ui.card2, border: "none", borderRadius: 14, color: ui.t1, fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" };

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
          <Segmento valore={pasto} onChange={setPasto} opzioni={PASTI_DEFAULT.map(p => [p, p])} etichetta="Pasto" />
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "0 20px 20px", WebkitOverflowScrolling: "touch" }}>
          {!nuovo ? (
            <>
              <input value={cerca} onChange={e => setCerca(e.target.value)} placeholder="Cerca fra i tuoi cibi" aria-label="Cerca fra i tuoi cibi"
                style={{ ...field, height: 48, marginBottom: 14 }} />
              {cibi.map(mf => (
                <Scelta key={mf.id} nome={mf.nome} kcal={mf.kcal} onUsa={() => usa(mf)}
                  sotto={[mf.qta, `${r1(mf.prot)} g di proteine`].filter(Boolean).join(" · ")}>
                  <button onClick={() => setDaEliminare(mf)} aria-label={`Elimina ${mf.nome} dai tuoi alimenti`} style={tastoRiga}>×</button>
                </Scelta>
              ))}
              {piatti.map(r => {
                const p = totaliRicetta(r).perPorzione;
                return (
                  <Scelta key={r.id} nome={r.nome} kcal={p.kcal} sotto="Ricetta · 1 porzione"
                    onUsa={() => usa({ nome: r.nome, qta: "1 porzione", ...p })}>
                    <button onClick={() => setRicetta(r)} aria-label={`Modifica ${r.nome}`} style={tastoRiga}>✎</button>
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
              <div style={{ display: "flex", gap: 10, marginBottom: 14, marginTop: 6 }}>
                <label style={{ flex: 2 }}><span style={lbl}>Nome</span>
                  <input value={f.nome} onChange={e => set("nome", e.target.value)} placeholder="Petto di pollo" style={field} /></label>
                <label style={{ flex: 1 }}><span style={lbl}>Quantità</span>
                  <input value={f.qta} onChange={e => set("qta", e.target.value)} placeholder="150 g" style={field} /></label>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10, marginBottom: 16 }}>
                {[["kcal", "Calorie", "165"], ["prot", "Proteine (g)", "31"], ["carb", "Carboidrati (g)", "0"], ["gras", "Grassi (g)", "3,6"]].map(([k, l, ph]) => (
                  <label key={k}><span style={lbl}>{l}</span>
                    <CampoNumero value={f[k]} onChange={e => set(k, e.target.value)} placeholder={ph} style={field} /></label>
                ))}
              </div>
              <CampiMicro valori={f} onChange={(k, v) => set(k, v)} />
              {valido && (
                <div style={{ marginTop: spaceUi.block }}>
                  <ImpattoObiettivi voce={f} targetKcal={targetKcal} targetMacro={targetMacro} />
                </div>
              )}
              <label style={{ display: "flex", alignItems: "center", gap: 10, minHeight: TAP_MIN, cursor: "pointer" }}>
                <input type="checkbox" checked={salva} onChange={e => setSalva(e.target.checked)}
                  style={{ width: 20, height: 20, accentColor: LIME, flexShrink: 0 }} />
                <span style={{ fontSize: 14.5, color: ui.t2 }}>Salvalo fra i tuoi cibi, così lo riusi</span>
              </label>
            </>
          )}
        </div>

        <div style={{ flexShrink: 0, padding: "12px 20px calc(16px + env(safe-area-inset-bottom, 0px))", borderTop: `1px solid ${ui.hairline}`, display: "flex", gap: 10 }}>
          {nuovo ? (
            <button onClick={() => { if (valido) { onAdd({ ...f, pasto }, salva); onClose(); } }} disabled={!valido}
              style={{ ...secondario, height: 54, fontSize: 16.5, fontWeight: 700, background: valido ? LIME : ui.card2, color: valido ? "#0B0C0D" : ui.t2, cursor: valido ? "pointer" : "default" }}>
              {valido ? `Aggiungi ${r0(f.kcal)} kcal` : "Scrivi nome e calorie"}
            </button>
          ) : (
            <>
              <button onClick={() => setNuovo(true)} style={secondario}>Nuovo cibo</button>
              <button onClick={() => setRicetta({})} style={secondario}>Nuova ricetta</button>
            </>
          )}
          <button onClick={() => setScanner(true)} aria-label="Leggi il codice a barre"
            style={{ ...secondario, flex: "0 0 54px", display: "grid", placeItems: "center" }}><IconBarcode size={21} /></button>
        </div>
      </div>
      <div onClick={e => e.stopPropagation()}>
        <ConfirmDialog open={!!daEliminare} message={`Togliere «${daEliminare?.nome}» dai tuoi cibi? Nei giorni passati resta.`}
          confirmLabel="Togli" onConfirm={() => onRemoveMyFood(daEliminare.id)} onClose={() => setDaEliminare(null)} />
      </div>
    </div>
  );
}

// Modifica della quantità di una voce già registrata: i valori si riscalano in
// proporzione mentre scrivi, così vedi il risultato prima di confermare.
export function EditQtaModal({ voce, onSalva, onClose }) {
  const [q, setQ] = useState(() => String(numeroQta(voce.qta) || ""));
  const unita = unitaQta(voce.qta);
  const nuovaQta = `${q}${unita ? " " + unita : ""}`;
  const anteprima = riscalaVoce(voce, nuovaQta);
  const valido = numeroQta(q) > 0;

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 1000 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: "#141416", borderRadius: "16px 16px 0 0", padding: 18, width: "100%", maxWidth: 480, border: "1px solid #3A3A40", boxSizing: "border-box" }}>
        <div style={{ display: "flex", alignItems: "center", marginBottom: 4 }}>
          <span style={{ color: "#fff", fontSize: 16, fontWeight: 800, flex: 1 }}>{voce.nome}</span>
          <button onClick={onClose} aria-label="Chiudi" style={{ background: "transparent", border: "none", color: "#71717A", cursor: "pointer", padding: 0, display: "flex" }}><IconClose size={20} /></button>
        </div>
        <div style={{ fontSize: 12.5, color: "#71717A", marginBottom: 14 }}>Registrato con {voce.qta}</div>

        <div style={lbl}>Quantità{unita ? ` (${unita})` : ""}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button onClick={() => setQ(String(Math.max(0, (numeroQta(q) || 0) - 10)))} aria-label="Diminuisci"
            style={{ background: "#0A0A0B", border: "1px solid #3A3A40", borderRadius: 8, color: "#A1A1AA", width: 44, height: 44, fontSize: 18, cursor: "pointer", fontFamily: "inherit" }}>−</button>
          <CampoNumero value={q} onChange={e => setQ(e.target.value)} autoFocus
            style={{ ...field, flex: 1, textAlign: "center", fontFamily: "var(--font-display)", fontSize: 22 }} />
          <button onClick={() => setQ(String((numeroQta(q) || 0) + 10))} aria-label="Aumenta"
            style={{ background: "#0A0A0B", border: "1px solid #3A3A40", borderRadius: 8, color: "#A1A1AA", width: 44, height: 44, fontSize: 18, cursor: "pointer", fontFamily: "inherit" }}>+</button>
        </div>

        <div style={{ background: "#0A0A0B", borderRadius: 12, padding: 12, marginTop: 14, display: "flex", alignItems: "center", gap: 10 }}>
          <div>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 30, color: LIME, lineHeight: 1 }}>{r0(anteprima.kcal)}</div>
            <div style={{ fontSize: 11.5, color: "#71717A" }}>kcal</div>
          </div>
          <div style={{ display: "flex", gap: 12, marginLeft: "auto", textAlign: "right" }}>
            {[["C", anteprima.carb, C_CARB], ["P", anteprima.prot, C_PROT], ["G", anteprima.gras, C_GRAS]].map(([k, val, c]) => (
              <div key={k}>
                <div style={{ fontFamily: "var(--font-display)", fontSize: 17, color: c }}>{r1(val)}</div>
                <div style={{ fontSize: 11.5, color: "#71717A" }}>{k}</div>
              </div>
            ))}
          </div>
        </div>

        <button onClick={() => valido && onSalva(nuovaQta)} disabled={!valido}
          style={{ width: "100%", marginTop: 14, background: valido ? LIME : "#222226", color: valido ? "#1a1a00" : "#555", border: "none", borderRadius: 10, padding: "13px", fontWeight: 800, fontSize: 14, cursor: valido ? "pointer" : "default", fontFamily: "inherit" }}>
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
        <input type="number" inputMode="numeric" value={kcal} placeholder="2100"
          onChange={e => setKcal(e.target.value)}
          style={{ ...field, flex: 1 }} />
        <button onClick={() => { onSalva(Number(kcal) || 0); }} disabled={!cambiato}
          style={{
            height: 44, padding: "0 20px", borderRadius: radiusUi.chip, border: "none",
            background: cambiato ? ui.accent : ui.card2, color: cambiato ? "#0B0C0D" : ui.t4,
            fontWeight: 650, fontSize: 14, cursor: cambiato ? "pointer" : "default", fontFamily: "inherit",
          }}>
          Salva
        </button>
      </div>
    </div>
  );
}
