// ─── CIBI E RICETTE ───────────────────────────────────────────────────────────
// Gestione della libreria personale: alimenti singoli e ricette composte.
// Una ricetta somma i suoi ingredienti e li divide per il numero di porzioni,
// così al diario si aggiunge una porzione e non l'intera preparazione.
import { useState, useMemo } from "react";
import { IconPlus, IconClose } from "./icons.jsx";
import { ConfirmDialog } from "./ConfirmDialog.jsx";
import { totaliRicetta, totaliVoci, r0, r1 } from "../lib/nutrizione.js";

const LIME = "#CFEF32", C_CARB = "#58A6FF", C_PROT = "#B47FE0", C_GRAS = "#F0883E";
const card = { background: "#141416", border: "1px solid #2A2A2E", borderRadius: 14 };
const field = { background: "#0A0A0B", border: "1px solid #3A3A40", borderRadius: 8, color: "#fff", fontSize: 16, padding: "9px 10px", fontFamily: "inherit", boxSizing: "border-box", width: "100%" };
const lbl = { fontSize: 12, color: "#71717A", marginBottom: 4 };
const btnPrim = (attivo) => ({ width: "100%", background: attivo ? LIME : "#222226", color: attivo ? "#1a1a00" : "#555", border: "none", borderRadius: 10, padding: "12px", fontWeight: 800, fontSize: 13.5, cursor: attivo ? "pointer" : "default", fontFamily: "inherit" });

function Macro({ v }) {
  return (
    <span style={{ fontSize: 11.5, color: "#5f5e5a" }}>
      C <span style={{ color: C_CARB }}>{r1(v.carb)}</span> · P <span style={{ color: C_PROT }}>{r1(v.prot)}</span> · G <span style={{ color: C_GRAS }}>{r1(v.gras)}</span>
    </span>
  );
}

// Modal di creazione/modifica di un alimento singolo
function AlimentoModal({ iniziale, onSalva, onClose }) {
  const [f, setF] = useState(() => iniziale || { nome: "", qta: "", kcal: "", carb: "", prot: "", gras: "" });
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  const valido = String(f.nome).trim() && Number(f.kcal) > 0;
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 1000 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: "#141416", borderRadius: "16px 16px 0 0", padding: 18, width: "100%", maxWidth: 480, border: "1px solid #3A3A40", boxSizing: "border-box" }}>
        <div style={{ display: "flex", alignItems: "center", marginBottom: 14 }}>
          <span style={{ color: "#fff", fontSize: 16, fontWeight: 800, flex: 1 }}>{iniziale ? "Modifica alimento" : "Nuovo alimento"}</span>
          <button onClick={onClose} aria-label="Chiudi" style={{ background: "transparent", border: "none", color: "#71717A", cursor: "pointer", padding: 0, display: "flex" }}><IconClose size={20} /></button>
        </div>
        <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
          <div style={{ flex: 2 }}><div style={lbl}>Nome</div>
            <input value={f.nome} onChange={e => set("nome", e.target.value)} placeholder="Petto di pollo" style={field} /></div>
          <div style={{ flex: 1 }}><div style={lbl}>Quantità</div>
            <input value={f.qta} onChange={e => set("qta", e.target.value)} placeholder="150 g" style={field} /></div>
        </div>
        <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
          {[["Kcal", "kcal", "#fff"], ["Carb g", "carb", C_CARB], ["Prot g", "prot", C_PROT], ["Gras g", "gras", C_GRAS]].map(([label, k, col]) => (
            <div key={k} style={{ flex: 1 }}>
              <div style={{ ...lbl, color: col === "#fff" ? "#71717A" : col }}>{label}</div>
              <input type="number" inputMode="decimal" value={f[k]} onChange={e => set(k, e.target.value)} style={field} />
            </div>
          ))}
        </div>
        <button onClick={() => valido && onSalva(f)} disabled={!valido} style={btnPrim(valido)}>Salva</button>
      </div>
    </div>
  );
}

// Modal di creazione/modifica di una ricetta
export function RicettaModal({ iniziale, myFoods, onSalva, onClose }) {
  const [nome, setNome] = useState(iniziale?.nome || "");
  const [porzioni, setPorzioni] = useState(String(iniziale?.porzioni || 1));
  const [ing, setIng] = useState(iniziale?.ingredienti || []);
  const [nuovo, setNuovo] = useState({ nome: "", qta: "", kcal: "", carb: "", prot: "", gras: "" });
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
          <span style={{ color: "#fff", fontSize: 16, fontWeight: 800, flex: 1 }}>{iniziale ? "Modifica ricetta" : "Nuova ricetta"}</span>
          <button onClick={onClose} aria-label="Chiudi" style={{ background: "transparent", border: "none", color: "#71717A", cursor: "pointer", padding: 0, display: "flex" }}><IconClose size={20} /></button>
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
          <div style={{ flex: 2 }}><div style={lbl}>Nome della ricetta</div>
            <input value={nome} onChange={e => setNome(e.target.value)} placeholder="Pancake proteici" style={field} /></div>
          <div style={{ width: 90 }}><div style={lbl}>Porzioni</div>
            <input type="number" inputMode="numeric" min="1" value={porzioni} onChange={e => setPorzioni(e.target.value)} style={field} /></div>
        </div>

        {/* Ingredienti inseriti */}
        {ing.length > 0 && (
          <div style={{ ...card, marginBottom: 12, overflow: "hidden" }}>
            {ing.map((i, idx) => (
              <div key={idx} style={{ display: "flex", alignItems: "center", padding: "8px 11px", borderBottom: idx < ing.length - 1 ? "1px solid #1a1a1d" : "none" }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12.5, color: "#ededed" }}>{i.nome}</div>
                  <div>{i.qta ? <span style={{ fontSize: 11.5, color: "#5f5e5a" }}>{i.qta} · </span> : null}<Macro v={i} /></div>
                </div>
                <span style={{ fontFamily: "var(--font-display)", fontSize: 14, color: "#e8e8e8", marginRight: 8 }}>{r0(i.kcal)}</span>
                <button onClick={() => rimuoviIng(idx)} aria-label="Rimuovi" style={{ background: "transparent", border: "none", color: "#F85149", fontSize: 16, cursor: "pointer", padding: "0 2px", lineHeight: 1 }}>×</button>
              </div>
            ))}
          </div>
        )}

        {/* Aggiunta da libreria */}
        {myFoods.length > 0 && (
          <>
            <button onClick={() => setMostraLibreria(v => !v)}
              style={{ width: "100%", marginBottom: 10, background: "transparent", border: "1px solid #3A3A40", borderRadius: 10, color: "#A1A1AA", padding: "9px", fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>
              {mostraLibreria ? "Nascondi i miei alimenti" : "Aggiungi dai miei alimenti"}
            </button>
            {mostraLibreria && (
              <div style={{ maxHeight: 160, overflowY: "auto", marginBottom: 12, ...card }}>
                {myFoods.map(mf => (
                  <button key={mf.id} onClick={() => aggiungiIng({ nome: mf.nome, qta: mf.qta, kcal: mf.kcal, carb: mf.carb, prot: mf.prot, gras: mf.gras })}
                    style={{ display: "flex", width: "100%", alignItems: "center", gap: 8, padding: "8px 11px", background: "transparent", border: "none", borderBottom: "1px solid #1a1a1d", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12.5, color: "#ededed" }}>{mf.nome}</div>
                      <div style={{ fontSize: 11.5, color: "#5f5e5a" }}>{mf.qta}</div>
                    </div>
                    <span style={{ fontFamily: "var(--font-display)", fontSize: 14, color: LIME }}>{r0(mf.kcal)}</span>
                    <IconPlus size={14} />
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {/* Nuovo ingrediente a mano */}
        <div style={{ ...lbl, textTransform: "uppercase", letterSpacing: 0.6, fontWeight: 700 }}>Aggiungi ingrediente</div>
        <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
          <input value={nuovo.nome} onChange={e => setN("nome", e.target.value)} placeholder="Ingrediente" style={{ ...field, flex: 2 }} />
          <input value={nuovo.qta} onChange={e => setN("qta", e.target.value)} placeholder="50 g" style={{ ...field, flex: 1 }} />
        </div>
        <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
          {[["Kcal", "kcal"], ["C", "carb"], ["P", "prot"], ["G", "gras"]].map(([label, k]) => (
            <input key={k} type="number" inputMode="decimal" value={nuovo[k]} onChange={e => setN(k, e.target.value)} placeholder={label} style={{ ...field, flex: 1 }} />
          ))}
        </div>
        <button onClick={() => ingValido && aggiungiIng({ ...nuovo, kcal: Number(nuovo.kcal) || 0, carb: Number(nuovo.carb) || 0, prot: Number(nuovo.prot) || 0, gras: Number(nuovo.gras) || 0 })}
          disabled={!ingValido}
          style={{ width: "100%", marginBottom: 14, background: "transparent", border: `1px solid ${ingValido ? LIME : "#2A2A2E"}`, borderRadius: 10, color: ingValido ? LIME : "#555", padding: "9px", fontSize: 12.5, fontWeight: 700, cursor: ingValido ? "pointer" : "default", fontFamily: "inherit" }}>
          Aggiungi alla ricetta
        </button>

        {/* Riepilogo */}
        {ing.length > 0 && (
          <div style={{ background: "#0A0A0B", borderRadius: 12, padding: 12, marginBottom: 14, display: "flex", alignItems: "center" }}>
            <div>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 26, color: LIME, lineHeight: 1 }}>{perPorzione.kcal}</div>
              <div style={{ fontSize: 11.5, color: "#71717A" }}>kcal per porzione</div>
            </div>
            <div style={{ marginLeft: "auto", textAlign: "right" }}>
              <Macro v={perPorzione} />
              <div style={{ fontSize: 11.5, color: "#5f5e5a", marginTop: 3 }}>totale {r0(tot.kcal)} kcal · {nP} porzioni</div>
            </div>
          </div>
        )}

        <button onClick={() => valido && onSalva({ id: iniziale?.id, nome, porzioni: nP, ingredienti: ing })} disabled={!valido} style={btnPrim(valido)}>
          Salva ricetta
        </button>
      </div>
    </div>
  );
}

export function CibiTab({ myFoods, recipes, addMyFood, updateMyFood, removeMyFood, saveRecipe, removeRecipe }) {
  const [sub, setSub] = useState("alimenti");
  const [cerca, setCerca] = useState("");
  const [modAlimento, setModAlimento] = useState(null);   // { iniziale } oppure { nuovo: true }
  const [modRicetta, setModRicetta] = useState(null);
  // Un alimento o una ricetta cancellati non si recuperano: si chiede conferma
  const [daEliminare, setDaEliminare] = useState(null);

  const filtro = (s) => s.toLowerCase().includes(cerca.trim().toLowerCase());
  const alimentiFiltrati = useMemo(() => myFoods.filter(f => filtro(f.nome)), [myFoods, cerca]);
  const ricetteFiltrate = useMemo(() => recipes.filter(r => filtro(r.nome)), [recipes, cerca]);

  return (
    <>
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        {[["alimenti", `Alimenti (${myFoods.length})`], ["ricette", `Ricette (${recipes.length})`]].map(([id, label]) => {
          const sel = sub === id;
          return (
            <button key={id} onClick={() => setSub(id)}
              style={{ flex: 1, padding: "8px 0", borderRadius: 9, border: "none", background: sel ? "#222226" : "transparent", color: sel ? "#ededed" : "#71717A", fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>
              {label}
            </button>
          );
        })}
      </div>

      {(myFoods.length > 3 || recipes.length > 3) && (
        <input value={cerca} onChange={e => setCerca(e.target.value)} placeholder="Cerca…" style={{ ...field, marginBottom: 12 }} />
      )}

      {sub === "alimenti" ? (
        <>
          <button onClick={() => setModAlimento({ nuovo: true })}
            style={{ width: "100%", marginBottom: 12, background: "transparent", border: `1px solid ${LIME}66`, borderRadius: 10, color: LIME, padding: "11px", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: 7 }}>
            <IconPlus size={16} /> Nuovo alimento
          </button>

          {alimentiFiltrati.length === 0 ? (
            <div style={{ ...card, padding: 20, textAlign: "center", fontSize: 12.5, color: "#71717A", lineHeight: 1.6 }}>
              {myFoods.length === 0
                ? "Nessun alimento salvato. Quelli che aggiungi al diario finiscono qui e si riusano con un tap."
                : "Nessun risultato."}
            </div>
          ) : (
            <div style={{ ...card, overflow: "hidden" }}>
              {alimentiFiltrati.map((f, i) => (
                <div key={f.id} style={{ display: "flex", alignItems: "center", padding: "10px 13px", borderBottom: i < alimentiFiltrati.length - 1 ? "1px solid #1a1a1d" : "none" }}>
                  <button onClick={() => setModAlimento({ iniziale: f })} style={{ flex: 1, minWidth: 0, textAlign: "left", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", padding: 0 }}>
                    <div style={{ fontSize: 13, color: "#ededed" }}>{f.nome}</div>
                    <div>{f.qta ? <span style={{ fontSize: 11.5, color: "#5f5e5a" }}>{f.qta} · </span> : null}<Macro v={f} /></div>
                  </button>
                  <span style={{ fontFamily: "var(--font-display)", fontSize: 15, color: LIME, marginRight: 10 }}>{r0(f.kcal)}</span>
                  <button onClick={() => setDaEliminare({ tipo: "alimento", id: f.id, nome: f.nome })} aria-label="Elimina" style={{ background: "transparent", border: "none", color: "#F85149", fontSize: 16, cursor: "pointer", padding: "0 2px", lineHeight: 1 }}>×</button>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <button onClick={() => setModRicetta({ nuovo: true })}
            style={{ width: "100%", marginBottom: 12, background: "transparent", border: `1px solid ${LIME}66`, borderRadius: 10, color: LIME, padding: "11px", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: 7 }}>
            <IconPlus size={16} /> Nuova ricetta
          </button>

          {ricetteFiltrate.length === 0 ? (
            <div style={{ ...card, padding: 20, textAlign: "center", fontSize: 12.5, color: "#71717A", lineHeight: 1.6 }}>
              {recipes.length === 0
                ? "Nessuna ricetta. Componi i tuoi piatti abituali una volta sola: al diario aggiungi una porzione con un tap."
                : "Nessun risultato."}
            </div>
          ) : (
            ricetteFiltrate.map(r => {
              const t = totaliRicetta(r);
              return (
                <div key={r.id} style={{ ...card, padding: "11px 13px", marginBottom: 8, display: "flex", alignItems: "center" }}>
                  <button onClick={() => setModRicetta({ iniziale: r })} style={{ flex: 1, minWidth: 0, textAlign: "left", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", padding: 0 }}>
                    <div style={{ fontSize: 13.5, color: "#ededed", fontWeight: 700 }}>{r.nome}</div>
                    <div style={{ fontSize: 11.5, color: "#5f5e5a", marginTop: 2 }}>
                      {r.ingredienti.length} ingredienti · {r.porzioni} porzion{r.porzioni === 1 ? "e" : "i"}
                    </div>
                    <div style={{ marginTop: 2 }}><Macro v={t.perPorzione} /></div>
                  </button>
                  <div style={{ textAlign: "right", marginRight: 10 }}>
                    <div style={{ fontFamily: "var(--font-display)", fontSize: 17, color: LIME }}>{t.perPorzione.kcal}</div>
                    <div style={{ fontSize: 11.5, color: "#5f5e5a" }}>a porzione</div>
                  </div>
                  <button onClick={() => setDaEliminare({ tipo: "ricetta", id: r.id, nome: r.nome, n: r.ingredienti.length })} aria-label="Elimina" style={{ background: "transparent", border: "none", color: "#F85149", fontSize: 16, cursor: "pointer", padding: "0 2px", lineHeight: 1 }}>×</button>
                </div>
              );
            })
          )}
        </>
      )}

      {modAlimento && (
        <AlimentoModal iniziale={modAlimento.iniziale} onClose={() => setModAlimento(null)}
          onSalva={(f) => {
            if (modAlimento.iniziale) updateMyFood(modAlimento.iniziale.id, { nome: f.nome, qta: f.qta, kcal: Number(f.kcal) || 0, carb: Number(f.carb) || 0, prot: Number(f.prot) || 0, gras: Number(f.gras) || 0 });
            else addMyFood(f);
            setModAlimento(null);
          }} />
      )}
      <ConfirmDialog
        open={!!daEliminare}
        danger
        confirmLabel="Elimina"
        message={!daEliminare ? "" : daEliminare.tipo === "ricetta"
          ? `Eliminare la ricetta "${daEliminare.nome}" con i suoi ${daEliminare.n} ingredienti? Non si può annullare.`
          : `Eliminare "${daEliminare.nome}" dai tuoi alimenti? Resta nei giorni in cui l'hai già registrato.`}
        onConfirm={() => {
          if (daEliminare?.tipo === "ricetta") removeRecipe(daEliminare.id);
          else if (daEliminare) removeMyFood(daEliminare.id);
        }}
        onClose={() => setDaEliminare(null)}
      />

      {modRicetta && (
        <RicettaModal iniziale={modRicetta.iniziale} myFoods={myFoods} onClose={() => setModRicetta(null)}
          onSalva={(r) => { saveRecipe(r); setModRicetta(null); }} />
      )}
    </>
  );
}
