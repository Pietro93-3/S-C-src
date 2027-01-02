// ─── CONDIZIONAMENTO ──────────────────────────────────────────────────────────
// In cima i circuiti che si fanno, poi tutti per tipo, in sezioni che si aprono.
import { useIndietro } from "../components/useIndietro.js";
import { useAggiungiCircuito } from "../components/useAggiungiCircuito.js";
import { testoEn } from "../lib/nomiEsercizi.js";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { COND_WORKOUTS, COND_CATEGORIE } from "../data/conditioning.js";
import { voltePerCircuito, ordineSoliti, quandoUltima, CIRCUITI_SOLITI_MAX } from "../lib/circuitiSoliti.js";
import { rigaCircuito } from "../lib/rigaCircuito.js";
import { pastiglia } from "../lib/stiliSetup.js";
import { etichettaRisultato } from "../components/CircuitoChiuso.jsx";
import { ui, radiusUi } from "../lib/tokens.js";
import { versioni } from "../lib/versioni.js";
import { FormFasi } from "../components/FormFasi.jsx";
import { PannelloMiei, MieiDelTipo, SchedaMia } from "../components/MieiCircuiti.jsx";
import { WodPanel } from "../components/WodPanel.jsx";

const riga = { display: "flex", alignItems: "center", gap: 10, width: "100%", minHeight: 50, padding: "6px 0", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" };
const riquadro = { background: ui.card, borderRadius: radiusUi.card, padding: "2px 16px", marginBottom: 16 };
const titoletto = { fontSize: 13, color: ui.t2, margin: "0 2px 8px" };
const Freccia = ({ su }) => <span aria-hidden="true" style={{ color: ui.t2, fontSize: 17, flexShrink: 0, transform: su ? "rotate(90deg)" : "none", transition: "transform 180ms ease-out" }}>›</span>;

// Le versioni si leggono e si scelgono nello stesso posto, una volta sola
function ScegliVersione({ lista, scelta, onScelta }) {
  return (
    <div role="radiogroup" aria-label="Versione" style={{ background: ui.inset, borderRadius: radiusUi.chip, padding: "0 14px", marginTop: 4 }}>
      {lista.map((v, i) => {
        const on = v.id === scelta;
        return (
          <button key={v.id} role="radio" aria-checked={on} onClick={() => onScelta(v.id)}
            style={{ ...riga, alignItems: "flex-start", gap: 12, minHeight: 48, padding: "11px 0", borderTop: i ? `1px solid ${ui.hairline}` : "none" }}>
            <span aria-hidden="true" style={{ width: 18, height: 18, marginTop: 1, flexShrink: 0, borderRadius: 999, boxSizing: "border-box", border: on ? `6px solid ${ui.accent}` : "2px solid #3A3A40" }} />
            <span style={{ flex: 1, minWidth: 0, fontSize: 13, lineHeight: 1.5, color: ui.t2 }}><b style={{ fontWeight: 650, color: on ? ui.accent : ui.t1 }}>{v.label}</b>  {v.testo ? testoEn(v.testo) : "come scritto sopra"}</span>
          </button>
        );
      })}
    </div>
  );
}

// Cosa si fa, in una riga: la prima dello schema che non sia il riscaldamento né un'intestazione
function inBreve(w) {
  const righe = (w.schema || []).filter(r => !/riscaldamento|^Protocollo:?$|^Preparazione/i.test(r));
  const k = righe.findIndex(r => !/^(Protocollo: |Completa |A tempo|Scala crescente|Ogni minuto|Per lato|Per tempo|Parte A — |AMRAP:|\d+(-\d+)? (round|minuti)\.?$|\d+ round:)/.test(r));
  if (k < 0) return rigaCircuito(righe[0] || "");
  return [...(k ? [righe[0]] : []), righe[k]].map(r => rigaCircuito(r).replace(/[:.]$/, "")).join(" · ");
}

function CondCard({ workout, onAdd, ultima, prima }) {
  const [aperta, setAperta] = useState(false);
  const lista = versioni(workout), [scelta, setScelta] = useState(lista[0].id);

  return (
    <div style={{ borderTop: prima ? "none" : `1px solid ${ui.hairline}` }}>
      <button onClick={() => { setAperta(a => !a); }} aria-expanded={aperta} style={riga}>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 15, fontWeight: 600, color: ui.t1 }}>{testoEn(workout.nome)}</span>
          <span style={{ display: "block", fontSize: 13, color: ui.t2, marginTop: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{ultima || inBreve(workout)}</span>
        </span>
        <Freccia su={aperta} />
      </button>

      {aperta && (
        <div style={{ padding: "4px 0 14px" }}>
          {workout.schema && workout.schema.length > 0 && (
            <div style={{ background: ui.inset, borderRadius: radiusUi.chip, padding: "13px 15px", marginBottom: 14 }}>
              {workout.schema.map((r, ri) => (
                <div key={ri} style={{ fontSize: 13, color: ri === 0 ? ui.t1 : ui.t2, lineHeight: 1.7, fontWeight: ri === 0 ? 600 : 400 }}>{rigaCircuito(r)}</div>
              ))}
            </div>
          )}
          {workout.corpo.map((p, pi) => (
            <p key={pi} style={{ fontSize: 13, lineHeight: 1.55, color: ui.t2, margin: "0 0 10px" }}>{testoEn(p)}</p>
          ))}
          {lista.length > 1 && <ScegliVersione lista={lista} scelta={scelta} onScelta={setScelta} />}
          <button onClick={() => onAdd(workout, lista.find(v => v.id === scelta))}
            style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, width: "100%", marginTop: 14, height: 46, background: ui.accent, border: "none", borderRadius: radiusUi.chip, color: "#0B0C0D", fontSize: 15, fontWeight: 650, cursor: "pointer", fontFamily: "inherit" }}>
            + Aggiungi al diario
          </button>
        </div>
      )}
    </div>
  );
}

// Sigla e nome in parole: chi non conosce le sigle sceglie lo stesso
const SEZIONI = [
  ["cbi", "Lento", "CBI · costruisce la base"],
  ["cai", "Intenso", "CAI · fiato e velocità"],
  ["wc", "Forza e fiato", "Work Capacity · pesi e corpo libero"],
  ["power", "Esplosivo", "Power · gesti veloci, pause lunghe"],
  ["finisher", "Finisher", "Pochi minuti a fine allenamento"],
  ["wod", "WOD", "Prove classiche, o una a caso"],
  ["mio", "I miei", "Quelli che crei tu"],
];

export function ConditioningView() {
  const { setView, selectedDay, todayKeyNow, mieiCircuiti, salvaCircuito, sessions, timerWodLog } = useAppContext();
  const [forma, setForma] = useState(null); // cardio in creazione o modifica
  useIndietro(() => setForma(null), !!forma);
  const aggiungi = useAggiungiCircuito();
  const targetDay = selectedDay || todayKeyNow();
  const handleAdd = (workout, versione) => {
    aggiungi(targetDay, workout, versione);
    setView("calendar");
  };

  const [spin, setSpin] = useState(() => { try { return localStorage.getItem("sc_cond_spin") === "1"; } catch { return false; } });
  const scegliSpin = v => { setSpin(v); try { localStorage.setItem("sc_cond_spin", v ? "1" : "0"); } catch { /* vale solo per ora */ } };
  const perSpin = w => w.mezzo === "cyclette" || w.spin;
  const mioSpin = c => c.cfg?.mezzo === "cyclette";
  const lista = k => COND_WORKOUTS.filter(w => w.categoria === k && (!spin || perSpin(w)));

  // Una sezione aperta alla volta. Se sopra se ne chiude una lunga, quella toccata finirebbe fuori schermo
  const [su, setSu_] = useState(() => { try { return sessionStorage.getItem("sc_cond_aperta"); } catch { return null; } });
  const setSu = k => { setSu_(k); try { k ? sessionStorage.setItem("sc_cond_aperta", k) : sessionStorage.removeItem("sc_cond_aperta"); } catch { /* vale solo per ora */ } };
  const posto = useRef(null);
  useEffect(() => { if (su && posto.current?.getBoundingClientRect().top < 0) posto.current.scrollIntoView?.({ block: "start" }); }, [su]);

  const volte = useMemo(() => voltePerCircuito(sessions, timerWodLog), [sessions, timerWodLog]);
  const soliti = ordineSoliti(volte).map(id => {
    const w = COND_WORKOUTS.find(x => x.id === id), c = w ? null : mieiCircuiti.find(x => x.id === id);
    return (w && (!spin || perSpin(w))) || (c && (!spin || mioSpin(c))) ? { id, w, c } : null;
  }).filter(Boolean).slice(0, CIRCUITI_SOLITI_MAX);
  const ultima = ({ volte: n, data, min, risultato }) => `${n} ${n === 1 ? "volta" : "volte"} · ${quandoUltima(data)}${min ? `, ${min} min` : risultato ? `, ${etichettaRisultato(risultato).toLowerCase()}` : ""}`;

  if (forma) return (
    <div style={{ padding: "8px 0 24px" }}>
      <FormFasi iniziale={forma} onAnnulla={() => setForma(null)} onSalva={c => { salvaCircuito(c); setForma(null); }} />
    </div>
  );

  const sezioni = SEZIONI.filter(([k]) => !spin || (k === "mio" ? mieiCircuiti.some(mioSpin) : lista(k).length > 0));
  return (
    <div style={{ padding: "16px 0 24px" }}>
      <h1 style={{ margin: "0 0 12px", fontSize: 20, lineHeight: 1.25, fontWeight: 700, letterSpacing: "-0.02em", color: ui.t1 }}>Condizionamento</h1>
      <div role="radiogroup" aria-label="Quali circuiti" style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        {[[false, "Tutti"], [true, "Spinbike"]].map(([v, nome]) => (
          <button key={nome} className="tocco" role="radio" aria-checked={spin === v} onClick={() => scegliSpin(v)}
            style={{ ...pastiglia, background: spin === v ? "rgba(207,239,50,0.14)" : ui.card, color: spin === v ? ui.accent : ui.t2 }}>{nome}</button>
        ))}
      </div>

      {soliti.length > 0 && (
        <>
          <div style={titoletto}>I soliti</div>
          <div style={riquadro}>
            {soliti.map(({ id, w, c }, i) => (w
              ? <CondCard key={id} workout={w} onAdd={handleAdd} ultima={ultima(volte[id])} prima={!i} />
              : <SchedaMia key={id} c={c} giorno={targetDay} onModifica={setForma} ultima={ultima(volte[id])} prima={!i} />))}
          </div>
          <div style={titoletto}>Per tipo</div>
        </>
      )}
      <div style={riquadro}>
        {sezioni.map(([k, nome, sotto], i) => {
          const on = su === k, n = k === "wod" ? 0 : k === "mio" ? mieiCircuiti.length : lista(k).length;
          return (
            <div key={k} ref={on ? posto : null} style={{ borderTop: i ? `1px solid ${ui.hairline}` : "none", scrollMarginTop: 12 }}>
              <button onClick={() => setSu(on ? null : k)} aria-expanded={on} style={{ ...riga, minHeight: 54 }}>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: "block", fontSize: 15, fontWeight: 650, color: on ? ui.accent : ui.t1 }}>{nome}</span>
                  <span style={{ display: "block", fontSize: 13, color: ui.t2, marginTop: 1 }}>{sotto}</span>
                </span>
                {n > 0 && <span style={{ fontSize: 13, color: ui.t2 }}>{n}</span>}
                <Freccia su={on} />
              </button>
              {on && (
                <div style={{ paddingBottom: 8 }}>
                  {k === "wod" ? <WodPanel /> : k === "mio" ? <PannelloMiei giorno={targetDay} onForma={setForma} /> : (
                    <>
                      <p style={{ fontSize: 13, lineHeight: 1.5, color: ui.t2, margin: "0 0 10px" }}>{COND_CATEGORIE[k].intro}</p>
                      {(k === "cbi" || k === "cai") && <MieiDelTipo tipo={k} giorno={targetDay} onForma={setForma} />}
                      {lista(k).map(w => <CondCard key={w.id} workout={w} onAdd={handleAdd} />)}
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
