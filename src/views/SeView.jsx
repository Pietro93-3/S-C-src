// ─── CIRCUITI DI FORZA-RESISTENZA (SE) ────────────────────────────────────────
import { useState, useRef } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { SE_INTRO, SE_CLUSTERS, SE_PROGRAMMA, SE_FINISHER, SE_ESERCIZI_SUGGERITI, SE_BLOCCHI } from "../data/se.js";
import { sectionColor } from "../lib/tokens.js";

const VIOLA = sectionColor.se;

// ── Pannello intro metodologia ─────────────────────────────────────────────────
function IntroSE() {
  const [aperta, setAperta] = useState(false);
  return (
    <div style={{ background: "rgba(192,132,252,0.06)", border: "1px solid rgba(192,132,252,0.25)", borderRadius: 12, marginBottom: 10, overflow: "clip" }}>
      <button onClick={() => setAperta(a => !a)}
        style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "12px 14px", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 13, fontWeight: 800, color: VIOLA, textTransform: "uppercase", letterSpacing: 0.6 }}>{SE_INTRO.titolo}</span>
          <span style={{ display: "block", fontSize: 11.5, color: "#71717A", marginTop: 1 }}>Metodologia · principi guida</span>
        </span>
        <span style={{ color: VIOLA, fontSize: 13, flexShrink: 0, transform: aperta ? "rotate(90deg)" : "none", transition: "transform 150ms ease" }}>›</span>
      </button>
      {aperta && (
        <div style={{ padding: "0 14px 14px" }}>
          {SE_INTRO.paragrafi.map((p, i) => (
            <p key={i} style={{ fontSize: 12.5, color: "#bbb", lineHeight: 1.6, margin: "0 0 8px" }}>{p}</p>
          ))}
          <div style={{ background: "#0A0A0B", borderRadius: 8, padding: "8px 12px", marginTop: 4 }}>
            {SE_INTRO.principi.map((pr, i) => (
              <div key={i} style={{ fontSize: 12, color: VIOLA, fontWeight: 700, lineHeight: 1.8 }}>· {pr}</div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Pannello programmazione 4 settimane + Ab Triad ────────────────────────────
function ProgrammaSE() {
  const [aperto, setAperto] = useState(false);
  const [finisherAperto, setFinisherAperto] = useState(false);
  return (
    <div style={{ background: "rgba(192,132,252,0.04)", border: "1px solid rgba(192,132,252,0.3)", borderRadius: 12, marginBottom: 10, overflow: "clip" }}>
      <button onClick={() => setAperto(a => !a)}
        style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "12px 14px", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 13, fontWeight: 800, color: VIOLA, textTransform: "uppercase", letterSpacing: 0.6 }}>Programma — Blocco 4 Settimane</span>
          <span style={{ display: "block", fontSize: 11.5, color: "#71717A", marginTop: 1 }}>Progressione rep · riposi · finisher Ab Triad</span>
        </span>
        <span style={{ color: VIOLA, fontSize: 13, flexShrink: 0, transform: aperto ? "rotate(90deg)" : "none", transition: "transform 150ms ease" }}>›</span>
      </button>

      {aperto && (
        <div style={{ padding: "0 14px 14px" }}>
          <p style={{ fontSize: 12.5, color: "#999", lineHeight: 1.6, margin: "0 0 12px" }}>{SE_PROGRAMMA.intro}</p>

          {/* Tabella settimane */}
          <div style={{ background: "#0A0A0B", borderRadius: 10, overflow: "clip", marginBottom: 12 }}>
            {SE_PROGRAMMA.settimane.map((s, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", padding: "10px 12px", borderBottom: i < SE_PROGRAMMA.settimane.length - 1 ? "1px solid #1A1A1E" : "none" }}>
                <div style={{ width: 72, fontSize: 11, fontWeight: 800, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.5 }}>
                  Sett. {s.num}
                </div>
                <div style={{ flex: 1, fontSize: 15, fontWeight: 800, color: VIOLA, letterSpacing: 0.3 }}>
                  {s.target}
                </div>
                <div style={{ fontSize: 10, color: "#555", fontStyle: "italic" }}>
                  Gio 1-3-5
                </div>
              </div>
            ))}
          </div>

          <div style={{ background: "#0A0A0B", borderRadius: 8, padding: "8px 12px", marginBottom: 12 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 4 }}>Riposo</div>
            <div style={{ fontSize: 12.5, color: "#bbb" }}>{SE_PROGRAMMA.riposo}</div>
          </div>

          <div style={{ background: "rgba(192,132,252,0.06)", borderRadius: 8, padding: "10px 12px", marginBottom: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: VIOLA, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 4 }}>Progressione al blocco successivo</div>
            <div style={{ fontSize: 12.5, color: "#bbb", lineHeight: 1.6 }}>{SE_PROGRAMMA.progressione}</div>
          </div>

          {/* Ab Triad finisher */}
          <div style={{ background: "#111", border: "1px solid #2A2A2E", borderRadius: 10, overflow: "clip" }}>
            <button onClick={() => setFinisherAperto(a => !a)}
              style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "11px 12px", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
              <span style={{ flex: 1 }}>
                <span style={{ display: "block", fontSize: 12.5, fontWeight: 800, color: "#eee" }}>{SE_FINISHER.nome}</span>
                <span style={{ display: "block", fontSize: 11, color: "#71717A", marginTop: 1 }}>{SE_FINISHER.schema}</span>
              </span>
              <span style={{ color: "#555", fontSize: 13, transform: finisherAperto ? "rotate(90deg)" : "none", transition: "transform 150ms ease" }}>›</span>
            </button>
            {finisherAperto && (
              <div style={{ padding: "0 12px 12px" }}>
                <div style={{ background: "#0A0A0B", borderRadius: 8, padding: "8px 10px", marginBottom: 10 }}>
                  {SE_FINISHER.esercizi.map((e, i) => (
                    <div key={i} style={{ fontSize: 12.5, color: "#ddd", lineHeight: 1.8 }}>
                      <span style={{ color: VIOLA, fontWeight: 700, marginRight: 6 }}>{i + 1}.</span>{e}
                    </div>
                  ))}
                </div>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>Progressione</div>
                {SE_FINISHER.progressione.map((p, i) => (
                  <div key={i} style={{ fontSize: 12, color: "#bbb", lineHeight: 1.7, marginBottom: 2 }}>· {p}</div>
                ))}
                <div style={{ marginTop: 10, background: "rgba(88,166,255,0.06)", border: "1px solid rgba(88,166,255,0.2)", borderRadius: 8, padding: "8px 10px" }}>
                  <span style={{ fontSize: 10, fontWeight: 800, color: "#58A6FF", textTransform: "uppercase", letterSpacing: 0.5 }}>Versione più facile · </span>
                  <span style={{ fontSize: 12, color: "#bbb" }}>{SE_FINISHER.alternativa}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Card cluster predefinito ───────────────────────────────────────────────────
function ClusterCard({ cluster, onAdd }) {
  const [aperta, setAperta] = useState(false);
  const [aggiunto, setAggiunto] = useState(false);

  const handleAdd = () => {
    onAdd(cluster);
    setAggiunto(true);
    setTimeout(() => setAggiunto(false), 2000);
  };

  return (
    <div style={{ background: "#141416", border: `1px solid ${aperta ? `${cluster.colore}55` : "#2A2A2E"}`, borderRadius: 12, marginBottom: 10, overflow: "clip" }}>
      <button onClick={() => setAperta(a => !a)}
        style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", padding: "14px 14px", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
        <span style={{ width: 10, height: 10, borderRadius: "50%", flexShrink: 0, background: cluster.colore }} />
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 14.5, fontWeight: 700, color: "#fff", lineHeight: 1.3 }}>{cluster.nome}</span>
          <span style={{ display: "block", fontSize: 11.5, color: "#71717A", marginTop: 1 }}>{cluster.sottotitolo}</span>
        </span>
        <span style={{ color: "#5f5e5a", fontSize: 13, flexShrink: 0, transform: aperta ? "rotate(90deg)" : "none", transition: "transform 150ms ease" }}>›</span>
      </button>

      {aperta && (
        <div style={{ padding: "0 14px 14px" }}>
          <div style={{ background: "#0A0A0B", borderRadius: 10, padding: "10px 12px", marginBottom: 12 }}>
            {cluster.esercizi.map((ex, i) => (
              <div key={i} style={{ fontSize: 12.5, color: "#ddd", lineHeight: 1.8 }}>
                <span style={{ color: cluster.colore, fontWeight: 700, marginRight: 6 }}>{i + 1}.</span>{ex}
              </div>
            ))}
          </div>
          {cluster.note && (
            <p style={{ fontSize: 12.5, color: "#888", lineHeight: 1.6, margin: "0 0 12px", fontStyle: "italic" }}>{cluster.note}</p>
          )}
          <button onClick={handleAdd}
            style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", padding: "10px", background: aggiunto ? "rgba(63,185,80,0.12)" : `${cluster.colore}12`, border: `1px solid ${aggiunto ? "#3FB950" : cluster.colore}`, borderRadius: 8, color: aggiunto ? "#3FB950" : cluster.colore, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", transition: "all 200ms ease" }}>
            {aggiunto ? "✓ Aggiunto al diario" : "+ Aggiungi al diario"}
          </button>
        </div>
      )}
    </div>
  );
}

// ── Cluster personalizzato con chip suggeriti ──────────────────────────────────
const COLORE_CUSTOM = "#E8A838";

function ClusterPersonalizzato({ onAdd }) {
  const [aperto, setAperto] = useState(false);
  const [esercizi, setEsercizi] = useState([]);
  const [input, setInput] = useState("");
  const [showSuggeriti, setShowSuggeriti] = useState(true);
  const inputRef = useRef(null);

  const aggiungiEsercizio = (nome) => {
    const val = (nome ?? input).trim();
    if (!val || esercizi.includes(val)) return;
    setEsercizi(prev => [...prev, val]);
    if (!nome) { setInput(""); inputRef.current?.focus(); }
  };

  const rimuoviEsercizio = (i) => setEsercizi(prev => prev.filter((_, idx) => idx !== i));

  const handleAdd = () => onAdd({
    id: "personalizzato",
    nome: "Cluster Personalizzato",
    colore: COLORE_CUSTOM,
    esercizi,
  });

  const eserciziBlocco = esercizi.length >= 8;

  return (
    <div style={{ background: "#141416", border: `1px solid ${aperto ? `${COLORE_CUSTOM}55` : "#2A2A2E"}`, borderRadius: 12, marginBottom: 10, overflow: "clip" }}>
      <button onClick={() => setAperto(a => !a)}
        style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", padding: "14px 14px", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
        <span style={{ width: 10, height: 10, borderRadius: "50%", flexShrink: 0, background: COLORE_CUSTOM, boxShadow: `0 0 0 2px #141416, 0 0 0 3px ${COLORE_CUSTOM}88` }} />
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 14.5, fontWeight: 700, color: "#fff", lineHeight: 1.3 }}>Cluster Personalizzato</span>
          <span style={{ display: "block", fontSize: 11.5, color: "#71717A", marginTop: 1 }}>
            {esercizi.length === 0 ? "Crea il tuo circuito (3-8 esercizi)" : `${esercizi.length} esercizi selezionati`}
          </span>
        </span>
        <span style={{ color: "#5f5e5a", fontSize: 13, flexShrink: 0, transform: aperto ? "rotate(90deg)" : "none", transition: "transform 150ms ease" }}>›</span>
      </button>

      {aperto && (
        <div style={{ padding: "0 14px 14px" }}>

          {/* Lista esercizi aggiunti */}
          {esercizi.length > 0 && (
            <div style={{ background: "#0A0A0B", borderRadius: 10, padding: "10px 12px", marginBottom: 12 }}>
              {esercizi.map((ex, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, lineHeight: 1.9 }}>
                  <span style={{ color: COLORE_CUSTOM, fontWeight: 700, fontSize: 12.5, minWidth: 18 }}>{i + 1}.</span>
                  <span style={{ flex: 1, fontSize: 12.5, color: "#ddd" }}>{ex}</span>
                  <button onClick={() => rimuoviEsercizio(i)}
                    style={{ background: "none", border: "none", color: "#555", fontSize: 16, cursor: "pointer", padding: "0 2px", lineHeight: 1, flexShrink: 0 }}
                    aria-label="Rimuovi">×</button>
                </div>
              ))}
            </div>
          )}

          {/* Input libero */}
          {!eserciziBlocco && (
            <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
              <input
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); aggiungiEsercizio(); } }}
                placeholder="Scrivi un esercizio…"
                style={{ flex: 1, background: "#0A0A0B", border: "1px solid #3A3A40", borderRadius: 8, padding: "9px 12px", color: "#eee", fontSize: 13, fontFamily: "inherit", outline: "none" }}
              />
              <button onClick={() => aggiungiEsercizio()}
                style={{ background: `${COLORE_CUSTOM}18`, border: `1px solid ${COLORE_CUSTOM}`, borderRadius: 8, color: COLORE_CUSTOM, fontWeight: 800, fontSize: 18, width: 40, cursor: "pointer", flexShrink: 0, lineHeight: 1 }}>
                +
              </button>
            </div>
          )}

          {/* Chip esercizi suggeriti */}
          {!eserciziBlocco && (
            <div style={{ marginBottom: 12 }}>
              <button onClick={() => setShowSuggeriti(s => !s)}
                style={{ background: "none", border: "none", fontSize: 11, fontWeight: 700, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.5, cursor: "pointer", fontFamily: "inherit", padding: "0 0 6px", display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ transform: showSuggeriti ? "rotate(90deg)" : "none", display: "inline-block", transition: "transform 150ms ease" }}>›</span>
                Esercizi suggeriti
              </button>
              {showSuggeriti && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {SE_ESERCIZI_SUGGERITI.map(ex => {
                    const selezionato = esercizi.includes(ex);
                    return (
                      <button key={ex} onClick={() => aggiungiEsercizio(ex)} disabled={selezionato}
                        style={{
                          padding: "5px 10px", borderRadius: 20, fontSize: 11.5, fontWeight: 600, cursor: selezionato ? "default" : "pointer", fontFamily: "inherit",
                          background: selezionato ? `${COLORE_CUSTOM}22` : "#1A1A1E",
                          border: `1px solid ${selezionato ? COLORE_CUSTOM : "#3A3A40"}`,
                          color: selezionato ? COLORE_CUSTOM : "#aaa",
                          textDecoration: selezionato ? "line-through" : "none",
                          opacity: selezionato ? 0.6 : 1,
                        }}>
                        {ex}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {eserciziBlocco && (
            <p style={{ fontSize: 12, color: "#71717A", margin: "0 0 12px", fontStyle: "italic" }}>
              Massimo 8 esercizi raggiunto. Rimuovine uno per aggiungerne altri.
            </p>
          )}

          {esercizi.length === 0 && (
            <p style={{ fontSize: 12, color: "#555", margin: "0 0 12px", fontStyle: "italic" }}>
              Aggiungi almeno 3 esercizi (3-8 consigliati).
            </p>
          )}

          <button onClick={handleAdd} disabled={esercizi.length < 1}
            style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", padding: "10px", background: esercizi.length < 1 ? "transparent" : `${COLORE_CUSTOM}12`, border: `1px solid ${esercizi.length < 1 ? "#3A3A40" : COLORE_CUSTOM}`, borderRadius: 8, color: esercizi.length < 1 ? "#555" : COLORE_CUSTOM, fontSize: 13, fontWeight: 700, cursor: esercizi.length < 1 ? "default" : "pointer", fontFamily: "inherit", transition: "all 200ms ease" }}>
            + Aggiungi al diario
          </button>
        </div>
      )}
    </div>
  );
}

// ── Protocollo SE multi-blocco ────────────────────────────────────────────────
function ProtocolloSE({ state, onStart, onAvanza, onReset }) {
  const [aperto, setAperto] = useState(false);
  const [confermaReset, setConfermaReset] = useState(false);

  const bloccoAttivo = state ? SE_BLOCCHI[state.blocco - 1] : null;
  const repTarget = bloccoAttivo ? bloccoAttivo.reps[state.settimana - 1] : null;
  const isFine = state && state.blocco === 7 && state.settimana === 4;

  return (
    <div style={{ background: "rgba(192,132,252,0.04)", border: `1px solid ${state ? VIOLA : "rgba(192,132,252,0.25)"}`, borderRadius: 12, marginBottom: 10, overflow: "clip" }}>
      <button onClick={() => setAperto(a => !a)}
        style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "12px 14px", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
        <span style={{ flex: 1 }}>
          <span style={{ display: "block", fontSize: 13, fontWeight: 800, color: VIOLA, textTransform: "uppercase", letterSpacing: 0.6 }}>
            Protocollo FR — 7 Blocchi
            {state && <span style={{ marginLeft: 8, fontSize: 10, fontWeight: 700, background: `${VIOLA}20`, border: `1px solid ${VIOLA}`, borderRadius: 6, padding: "1px 6px", verticalAlign: "middle" }}>ATTIVO</span>}
          </span>
          <span style={{ display: "block", fontSize: 11.5, color: "#71717A", marginTop: 1 }}>
            {state ? `Blocco ${state.blocco} · Settimana ${state.settimana} · ${bloccoAttivo.circuiti}×${repTarget} reps` : "28 settimane · progressione completa"}
          </span>
        </span>
        <span style={{ color: VIOLA, fontSize: 13, flexShrink: 0, transform: aperto ? "rotate(90deg)" : "none", transition: "transform 150ms ease" }}>›</span>
      </button>

      {aperto && (
        <div style={{ padding: "0 14px 14px" }}>

          {/* Card stato attivo */}
          {state && (
            <div style={{ background: "#0A0A0B", borderRadius: 12, padding: "14px", marginBottom: 12 }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.6 }}>Blocco {state.blocco}</span>
                <span style={{ fontSize: 11, color: "#444" }}>·</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.6 }}>Settimana {state.settimana}</span>
              </div>
              <div style={{ fontSize: 32, fontWeight: 900, color: VIOLA, letterSpacing: -1, lineHeight: 1 }}>
                {bloccoAttivo.circuiti} × {repTarget} reps
              </div>
              <div style={{ fontSize: 11.5, color: "#71717A", marginTop: 4 }}>
                {bloccoAttivo.circuiti} circuiti · {bloccoAttivo.reps.join(" → ")} reps nel blocco
              </div>

              {/* Dot progress settimane */}
              <div style={{ display: "flex", gap: 6, marginTop: 12 }}>
                {[1, 2, 3, 4].map(s => (
                  <div key={s} style={{ height: 4, flex: 1, borderRadius: 2, background: s <= state.settimana ? VIOLA : "#2A2A2E" }} />
                ))}
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 3 }}>
                {bloccoAttivo.reps.map((r, i) => (
                  <span key={i} style={{ fontSize: 9.5, color: (i + 1) <= state.settimana ? VIOLA : "#444", fontWeight: 700 }}>{r}</span>
                ))}
              </div>

              {isFine && bloccoAttivo.note && (
                <div style={{ marginTop: 10, background: "rgba(192,132,252,0.08)", border: `1px solid ${VIOLA}44`, borderRadius: 8, padding: "8px 10px", fontSize: 12, color: "#bbb", lineHeight: 1.5 }}>
                  {bloccoAttivo.note}
                </div>
              )}

              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                {!isFine && (
                  <button onClick={onAvanza}
                    style={{ flex: 1, padding: "10px", background: `${VIOLA}14`, border: `1px solid ${VIOLA}`, borderRadius: 8, color: VIOLA, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                    {state.settimana < 4 ? `→ Settimana ${state.settimana + 1}` : `→ Blocco ${state.blocco + 1}`}
                  </button>
                )}
                {confermaReset ? (
                  <>
                    <button onClick={() => { onReset(); setConfermaReset(false); }}
                      style={{ flex: 1, padding: "10px", background: "#F85149", border: "1px solid #F85149", borderRadius: 8, color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                      Sì, abbandona
                    </button>
                    <button onClick={() => setConfermaReset(false)}
                      style={{ padding: "10px 14px", background: "transparent", border: "1px solid #3A3A40", borderRadius: 8, color: "#aaa", fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
                      No
                    </button>
                  </>
                ) : (
                  <button onClick={() => setConfermaReset(true)}
                    style={{ padding: "10px 14px", background: "transparent", border: "1px solid #3A3A40", borderRadius: 8, color: "#71717A", fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
                    Abbandona
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Griglia 7 blocchi */}
          <div style={{ fontSize: 10, fontWeight: 700, color: "#5f5e5a", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 8 }}>
            {state ? "Tutti i blocchi" : "Scegli da quale blocco iniziare"}
          </div>

          {[
            { label: "Fase 1 — 3 circuiti ↗", start: 0, end: 3, colore: "#58A6FF" },
            { label: "Fase 2 — 4-5 circuiti ↗", start: 3, end: 6, colore: "#F0883E" },
            { label: "Fase 3 — Completamento", start: 6, end: 7, colore: VIOLA },
          ].map(fase => (
            <div key={fase.label} style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: fase.colore, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>{fase.label}</div>
              {SE_BLOCCHI.slice(fase.start, fase.end).map(b => {
                const isAttivo = state && state.blocco === b.num;
                return (
                  <div key={b.num} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", marginBottom: 4, background: isAttivo ? `${VIOLA}10` : "#111", border: `1px solid ${isAttivo ? VIOLA : "#2A2A2E"}`, borderRadius: 8 }}>
                    <div style={{ minWidth: 52, fontSize: 11, fontWeight: 800, color: isAttivo ? VIOLA : "#71717A", textTransform: "uppercase", letterSpacing: 0.4 }}>Bl. {b.num}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 12.5, fontWeight: 700, color: isAttivo ? VIOLA : "#ccc" }}>
                        {b.circuiti} × {b.reps.join(" / ")}
                      </div>
                    </div>
                    {!state && (
                      <button onClick={() => onStart(b.num)}
                        style={{ padding: "4px 10px", background: `${fase.colore}14`, border: `1px solid ${fase.colore}`, borderRadius: 6, color: fase.colore, fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", flexShrink: 0 }}>
                        Avvia
                      </button>
                    )}
                    {isAttivo && (
                      <span style={{ fontSize: 10, fontWeight: 700, color: VIOLA, background: `${VIOLA}20`, borderRadius: 4, padding: "2px 6px" }}>QUI</span>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Vista principale ──────────────────────────────────────────────────────────
export function SeView() {
  const { setView, addSeToDay, selectedDay, todayKeyNow, seProtocolloState, startSeProtocollo, avanzaSeSettimana, resetSeProtocollo, frState, setShowSchemaSetup } = useAppContext();
  const targetDay = selectedDay || todayKeyNow();

  const handleAdd = (cluster) => {
    addSeToDay(targetDay, cluster);
    setView("calendar");
  };

  return (
    <div style={{ padding: "16px 0 24px" }}>
      <div style={{ fontFamily: "var(--font-display)", fontSize: 23, fontWeight: 600, letterSpacing: 0.3, color: VIOLA, marginBottom: 4 }}>Circuiti di Forza-Resistenza</div>
      <div style={{ fontSize: 12.5, color: "#A1A1AA", lineHeight: 1.5, marginBottom: 16 }}>
        Circuiti FR: alta intensità, basso carico, alte ripetizioni. Scegli un cluster e aggiungilo al diario.
      </div>

      <IntroSE />

      {/* Il protocollo FR ora si avvia dai Protocolli ibridi (sessioni nel diario).
          Il vecchio tracker manuale resta visibile solo se era già in uso. */}
      <button onClick={() => setShowSchemaSetup("fr")}
        style={{ display: "block", width: "100%", textAlign: "left", background: "rgba(192,132,252,0.06)", border: `1px solid ${VIOLA}`, borderRadius: 12, padding: "13px 14px", marginBottom: 10, cursor: "pointer", fontFamily: "inherit", boxSizing: "border-box" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 800, color: VIOLA, textTransform: "uppercase", letterSpacing: 0.6 }}>Protocollo Circuiti FR</span>
          {frState && <span style={{ fontSize: 9, fontWeight: 700, color: "#3FB950", border: "1px solid rgba(63,185,80,0.4)", borderRadius: 8, padding: "1px 6px", marginLeft: "auto" }}>ATTIVO</span>}
        </div>
        <div style={{ fontSize: 11.5, color: "#A1A1AA", lineHeight: 1.5, marginTop: 3 }}>
          {frState
            ? `Blocco ${frState.blocco} in corso — apri per gestirlo`
            : "Blocco di 4 settimane pianificato nel diario: 3 sessioni/sett col cluster che scegli + finisher. Si avvia da qui o dai Protocolli ibridi →"}
        </div>
      </button>
      {seProtocolloState && (
        <ProtocolloSE state={seProtocolloState} onStart={startSeProtocollo} onAvanza={avanzaSeSettimana} onReset={resetSeProtocollo} />
      )}
      <ProgrammaSE />

      <div style={{ fontSize: 10, fontWeight: 700, color: "#5f5e5a", textTransform: "uppercase", letterSpacing: 0.8, padding: "8px 0 8px" }}>
        Cluster predefiniti
      </div>

      {SE_CLUSTERS.map(cluster => (
        <ClusterCard key={cluster.id} cluster={cluster} onAdd={handleAdd} />
      ))}

      <div style={{ fontSize: 10, fontWeight: 700, color: "#5f5e5a", textTransform: "uppercase", letterSpacing: 0.8, padding: "8px 0 8px" }}>
        Cluster personalizzato
      </div>

      <ClusterPersonalizzato onAdd={handleAdd} />

      <button onClick={() => setView("calendar")}
        style={{ marginTop: 8, background: "none", border: "none", color: "#71717A", fontSize: 13, cursor: "pointer", fontFamily: "inherit", padding: "8px 0" }}>
        ← Torna al diario
      </button>
    </div>
  );
}
