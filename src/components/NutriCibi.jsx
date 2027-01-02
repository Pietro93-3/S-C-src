// ─── CIBI E RICETTE ───────────────────────────────────────────────────────────
// Gestione della libreria personale: alimenti singoli e ricette composte.
// Una ricetta somma i suoi ingredienti e li divide per il numero di porzioni,
// così al diario si aggiunge una porzione e non l'intera preparazione.
import { useIndietro } from "./useIndietro.js";
import { CampoNumero } from "./CampoNumero.jsx";
import { useState } from "react";
import { ConfirmDialog } from "./ConfirmDialog.jsx";
import { IconPlus, IconClose } from "./icons.jsx";
import { totaliVoci, r0, r1 } from "../lib/nutrizione.js";
import { soloMicro } from "../lib/micronutrienti.js";

const LIME = "#CFEF32", C_CARB = "#2BC4A3", C_PROT = "#5B8DFF", C_GRAS = "#E98B5B";
const card = { background: "#141416", border: "1px solid #2A2A2E", borderRadius: 14 };
const field = { background: "#0A0A0B", border: "1px solid #3A3A40", borderRadius: 8, color: "#F2F3F5", fontSize: 15, padding: "9px 10px", fontFamily: "inherit", boxSizing: "border-box", width: "100%" };
const lbl = { fontSize: 13, color: "#8B9199", marginBottom: 4 };
const btnPrim = (attivo) => ({ width: "100%", background: attivo ? LIME : "#222226", color: attivo ? "#1a1a00" : "#8B9199", border: "none", borderRadius: 10, padding: "12px", fontWeight: 700, fontSize: 13, cursor: attivo ? "pointer" : "default", fontFamily: "inherit" });

function Macro({ v }) {
  return (
    <span style={{ fontSize: 13, color: "#8B9199" }}>
      C <span style={{ color: C_CARB }}>{r1(v.carb)}</span> · P <span style={{ color: C_PROT }}>{r1(v.prot)}</span> · G <span style={{ color: C_GRAS }}>{r1(v.gras)}</span>
    </span>
  );
}

// Modal di creazione/modifica di una ricetta
export function RicettaModal({ iniziale, myFoods, onSalva, onElimina, onClose }) {
  useIndietro(onClose);
  const [nome, setNome] = useState(iniziale?.nome || "");
  const [porzioni, setPorzioni] = useState(String(iniziale?.porzioni || 1));
  const [ing, setIng] = useState(iniziale?.ingredienti || []);
  const [nuovo, setNuovo] = useState({ nome: "", qta: "", kcal: "", carb: "", prot: "", gras: "" });
  const [chiede, setChiede] = useState(false);
  const [mostraLibreria, setMostraLibreria] = useState(false);

  const setN = (k, v) => setNuovo(p => ({ ...p, [k]: v }));
  const aggiungiIng = (i) => { setIng(prev => [...prev, i]); setNuovo({ nome: "", qta: "", kcal: "", carb: "", prot: "", gras: "" }); };
  const rimuoviIng = (idx) => setIng(prev => prev.filter((_, i) => i !== idx));

  const tot = totaliVoci(ing);
  const nP = Math.max(1, Number(porzioni) || 1);
  const perPorzione = { kcal: Math.round(tot.kcal / nP), carb: r1(tot.carb / nP), prot: r1(tot.prot / nP), gras: r1(tot.gras / nP) };
  const valido = nome.trim() && ing.length > 0;
  const ingValido = nuovo.nome.trim() && Number(nuovo.kcal) > 0;

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 1000 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: "#141416", borderRadius: "16px 16px 0 0", padding: 18, width: "100%", maxWidth: 480, border: "1px solid #3A3A40", maxHeight: "90vh", overflowY: "auto", boxSizing: "border-box" }}>
        <div style={{ display: "flex", alignItems: "center", marginBottom: 14 }}>
          <span style={{ color: "#F2F3F5", fontSize: 15, fontWeight: 700, flex: 1 }}>{iniziale ? "Modifica ricetta" : "Nuova ricetta"}</span>
          <button onClick={onClose} aria-label="Chiudi" style={{ background: "transparent", border: "none", color: "#8B9199", cursor: "pointer", padding: 0, display: "flex" }}><IconClose size={20} /></button>
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
          <div style={{ flex: 2 }}><div style={lbl}>Nome della ricetta</div>
            <input value={nome} onChange={e => setNome(e.target.value)} placeholder="Pancake proteici" style={field} /></div>
          <div style={{ width: 90 }}><div style={lbl}>Porzioni</div>
            <CampoNumero intero min="1" value={porzioni} onChange={e => setPorzioni(e.target.value)} style={field} /></div>
        </div>

        {/* Ingredienti inseriti */}
        {ing.length > 0 && (
          <div style={{ ...card, marginBottom: 12, overflow: "hidden" }}>
            {ing.map((i, idx) => (
              <div key={idx} style={{ display: "flex", alignItems: "center", padding: "8px 11px", borderBottom: idx < ing.length - 1 ? "1px solid #1a1a1d" : "none" }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, color: "#F2F3F5" }}>{i.nome}</div>
                  <div>{i.qta ? <span style={{ fontSize: 13, color: "#8B9199" }}>{i.qta} · </span> : null}<Macro v={i} /></div>
                </div>
                <span style={{ fontFamily: "var(--font-display)", fontSize: 15, color: "#F2F3F5", marginRight: 8 }}>{r0(i.kcal)}</span>
                <button onClick={() => rimuoviIng(idx)} aria-label="Rimuovi" style={{ background: "transparent", border: "none", color: "#F85149", fontSize: 15, cursor: "pointer", padding: "0 2px", lineHeight: 1 }}>×</button>
              </div>
            ))}
          </div>
        )}

        {/* Aggiunta da libreria */}
        {myFoods.length > 0 && (
          <>
            <button onClick={() => setMostraLibreria(v => !v)}
              style={{ width: "100%", marginBottom: 10, background: "transparent", border: "1px solid #3A3A40", borderRadius: 10, color: "#A3A9B1", padding: "9px", fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
              {mostraLibreria ? "Nascondi i miei alimenti" : "Aggiungi dai miei alimenti"}
            </button>
            {mostraLibreria && (
              <div style={{ maxHeight: 160, overflowY: "auto", marginBottom: 12, ...card }}>
                {myFoods.map(mf => (
                  <button key={mf.id} onClick={() => aggiungiIng({ nome: mf.nome, qta: mf.qta, kcal: mf.kcal, carb: mf.carb, prot: mf.prot, gras: mf.gras, ...soloMicro(mf) })}
                    style={{ display: "flex", width: "100%", alignItems: "center", gap: 8, padding: "8px 11px", background: "transparent", border: "none", borderBottom: "1px solid #1a1a1d", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, color: "#F2F3F5" }}>{mf.nome}</div>
                      <div style={{ fontSize: 13, color: "#8B9199" }}>{mf.qta}</div>
                    </div>
                    <span style={{ fontFamily: "var(--font-display)", fontSize: 15, color: LIME }}>{r0(mf.kcal)}</span>
                    <IconPlus size={14} />
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {/* Nuovo ingrediente a mano */}
        <div style={{ ...lbl, fontWeight: 700 }}>Aggiungi ingrediente</div>
        <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
          <input value={nuovo.nome} onChange={e => setN("nome", e.target.value)} placeholder="Ingrediente" style={{ ...field, flex: 2 }} />
          <input value={nuovo.qta} onChange={e => setN("qta", e.target.value)} placeholder="50 g" style={{ ...field, flex: 1 }} />
        </div>
        <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
          {[["Kcal", "kcal"], ["C", "carb"], ["P", "prot"], ["G", "gras"]].map(([label, k]) => (
            <CampoNumero key={k} value={nuovo[k]} onChange={e => setN(k, e.target.value)} placeholder={label} style={{ ...field, flex: 1 }} />
          ))}
        </div>
        <button onClick={() => ingValido && aggiungiIng({ ...nuovo, kcal: Number(nuovo.kcal) || 0, carb: Number(nuovo.carb) || 0, prot: Number(nuovo.prot) || 0, gras: Number(nuovo.gras) || 0 })}
          disabled={!ingValido}
          style={{ width: "100%", marginBottom: 14, background: "transparent", border: `1px solid ${ingValido ? LIME : "#2A2A2E"}`, borderRadius: 10, color: ingValido ? LIME : "#8B9199", padding: "9px", fontSize: 13, fontWeight: 700, cursor: ingValido ? "pointer" : "default", fontFamily: "inherit" }}>
          Aggiungi alla ricetta
        </button>

        {/* Riepilogo */}
        {ing.length > 0 && (
          <div style={{ background: "#0A0A0B", borderRadius: 12, padding: 12, marginBottom: 14, display: "flex", alignItems: "center" }}>
            <div>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 26, color: LIME, lineHeight: 1 }}>{perPorzione.kcal}</div>
              <div style={{ fontSize: 13, color: "#8B9199" }}>kcal per porzione</div>
            </div>
            <div style={{ marginLeft: "auto", textAlign: "right" }}>
              <Macro v={perPorzione} />
              <div style={{ fontSize: 13, color: "#8B9199", marginTop: 3 }}>totale {r0(tot.kcal)} kcal · {nP} porzioni</div>
            </div>
          </div>
        )}

        <button onClick={() => valido && onSalva({ id: iniziale?.id, nome, porzioni: nP, ingredienti: ing })} disabled={!valido} style={btnPrim(valido)}>
          Salva ricetta
        </button>
        {iniziale?.id && onElimina && <button onClick={() => setChiede(true)} style={{ width: "100%", minHeight: 44, marginTop: 8, background: "transparent", border: "none", color: "#F85149", fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Elimina ricetta</button>}
        <ConfirmDialog open={chiede} message={`Eliminare la ricetta «${iniziale?.nome}»? Nei giorni passati resta.`} confirmLabel="Elimina" onConfirm={() => onElimina(iniziale.id)} onClose={() => setChiede(false)} />
      </div>
    </div>
  );
}

