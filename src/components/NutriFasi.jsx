// ─── FASE NUTRIZIONALE ────────────────────────────────────────────────────────
// Sceglie una fase (massa, definizione, minicut, diet break, reverse,
// mantenimento, ricomposizione) e ne ricava calorie e macro partendo dal
// fabbisogno — meglio se quello reale misurato che quello teorico.
// Applica da sé i limiti di sicurezza e confronta l'andamento reale del peso
// con quello atteso dalla fase.
import { useState } from "react";
import { IconClose } from "./icons.jsx";
import { FASI, LIVELLI_ESPERIENZA, LIMITE_KCAL_KG, calcolaFase, verificaAndamento, progressoFase, suggerimentoAggiustamento } from "../lib/fasiNutrizionali.js";
import { diagnosiFase } from "../lib/diagnosiFase.js";

const LIME = "#CFEF32", C_CARB = "#58A6FF", C_PROT = "#B47FE0", C_GRAS = "#F0883E", ACQUA = "#2DD4BF";
const card = { background: "#141416", border: "1px solid #2A2A2E", borderRadius: 14 };
const field = { background: "#0A0A0B", border: "1px solid #3A3A40", borderRadius: 8, color: "#fff", fontSize: 16, padding: "9px 10px", fontFamily: "inherit", boxSizing: "border-box", width: "100%" };
const lbl = { fontSize: 12, color: "#71717A", marginBottom: 4 };
const titolo = { ...lbl, textTransform: "uppercase", letterSpacing: 0.6, fontWeight: 700 };

// Applicando una correzione alle calorie i macro vanno ricalcolati: le proteine
// restano legate al peso, i grassi alla quota della fase, i carboidrati assorbono
// la differenza — è lì che ha senso togliere o aggiungere energia.
function macroPerKcal(kcal, calcolo, peso) {
  const prot = Math.round(peso * calcolo.fase.protPerKg);
  const gras = Math.max(Math.round(peso * 0.5), Math.round(kcal * (calcolo.fase.grassiPct / 100) / 9));
  const carb = Math.max(0, Math.round((kcal - prot * 4 - gras * 9) / 4));
  return { carb, prot, gras };
}

const COL_FASE = { massa: "#B47FE0", definizione: "#58A6FF", minicut: "#F0883E", dietbreak: ACQUA, reverse: "#3FB950", mantenimento: "#A1A1AA", ricomposizione: LIME };

export function FaseNutrizionale({ profile, tdeeReale, tdeeTeorico, trendRealeKgSett, nutriGoals, onApplica, bwLog = {}, foodLog = {}, oggiKey, onCambiaPartenza }) {
  const [aperto, setAperto] = useState(false);
  const [modificaData, setModificaData] = useState(false);
  const faseId = nutriGoals?.fase || null;
  const livello = nutriGoals?.livello || profile?.livelloEsperienza || "intermedio";
  const settimanaReverse = Number(nutriGoals?.settimanaReverse) || 1;

  const peso = Number(profile?.weight) || 0;
  const sesso = profile?.sex === "F" ? "F" : "M";
  // Il fabbisogno reale misurato è più affidabile della formula: si preferisce quello
  const base = tdeeReale > 0 ? tdeeReale : tdeeTeorico;
  const daMisura = tdeeReale > 0;

  const calcolo = faseId && base > 0 && peso > 0
    ? calcolaFase({ faseId, livello, tdee: base, pesoKg: peso, sesso, settimanaReverse })
    : null;
  // Progresso misurato dal giorno di partenza della fase, non su una finestra mobile
  const prog = calcolo ? progressoFase({ bwLog, faseDal: nutriGoals?.faseDal, oggiKey, calcolo }) : null;
  // Se la fase ha una partenza, il confronto usa il suo andamento reale
  const trendDaUsare = prog?.pronto && prog.trendKgSett != null ? prog.trendKgSett : trendRealeKgSett;
  const andamento = calcolo ? verificaAndamento({ calcolo, trendRealeKgSett: trendDaUsare }) : null;
  // Diagnosi della fase: stallo, aderenza mancata, deficit troppo lungo.
  const diagnosi = calcolo ? diagnosiFase({ calcolo, prog, foodLog, obiettivoKcal: nutriGoals?.kcal || calcolo.kcal, oggiKey }) : null;
  // Quando la diagnosi dice di NON toccare le calorie — perché il piano non è
  // stato seguito, o perché dopo mesi serve una pausa — la correzione calorica
  // non va mostrata: due consigli opposti nella stessa schermata si annullano.
  const diagnosiSostituisce = diagnosi && (diagnosi.id === 'aderenza' || diagnosi.id === 'diet_break');

  // Senza i dati del profilo la card non ha nulla da dire, e la richiesta di
  // compilarli è già scritta nella card qui sopra: ripeterla sarebbe rumore.
  if (peso <= 0 || base <= 0) return null;

  const limite = Math.round(peso * LIMITE_KCAL_KG[sesso] / 10) * 10;

  return (
    <div style={{ ...card, padding: 14, marginBottom: 12, borderColor: calcolo ? `${COL_FASE[faseId]}55` : "#2A2A2E" }}>
      <div style={{ display: "flex", alignItems: "center", marginBottom: 8 }}>
        <span style={{ ...titolo, marginBottom: 0, flex: 1, color: calcolo ? COL_FASE[faseId] : "#71717A" }}>Fase nutrizionale</span>
        <button onClick={() => setAperto(true)}
          style={{ background: "transparent", border: "1px solid #3A3A40", borderRadius: 8, color: "#F2F3F5", fontSize: 14.5, fontWeight: 600, minHeight: 44, padding: "0 16px", cursor: "pointer", fontFamily: "inherit" }}>
          {calcolo ? "cambia" : "scegli"}
        </button>
      </div>

      {!calcolo ? (
        <div style={{ fontSize: 12, color: "#71717A", lineHeight: 1.6 }}>
          Scegli una fase e l'app calcola calorie e macro dal tuo fabbisogno, applicando i limiti di sicurezza.
        </div>
      ) : (
        <>
          <div style={{ display: "flex", alignItems: "baseline", gap: 7, flexWrap: "wrap" }}>
            <span style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 600, color: COL_FASE[faseId] }}>{calcolo.fase.nome}</span>
            {calcolo.fase.tipo === "surplus" && (
              <span style={{ fontSize: 11, color: "#71717A" }}>· {LIVELLI_ESPERIENZA.find(l => l.id === livello)?.label}</span>
            )}
          </div>
          <div style={{ fontSize: 11.5, color: "#A1A1AA", marginTop: 3, lineHeight: 1.5 }}>{calcolo.fase.sommario}</div>

          <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 10 }}>
            <span style={{ fontFamily: "var(--font-display)", fontSize: 34, fontWeight: 600, color: LIME, lineHeight: 1 }}>{calcolo.kcal}</span>
            <span style={{ fontSize: 11.5, color: "#71717A" }}>kcal</span>
            <span style={{ fontSize: 11.5, color: calcolo.scostamento > 0 ? "#3FB950" : calcolo.scostamento < 0 ? C_CARB : "#71717A" }}>
              {calcolo.scostamento > 0 ? "+" : ""}{calcolo.scostamento} sul fabbisogno
            </span>
          </div>
          <div style={{ fontSize: 11.5, color: "#5f5e5a", marginTop: 3 }}>
            Calcolate sul fabbisogno {daMisura ? "reale misurato" : "teorico"} di {base} kcal
            {calcolo.intervallo && ` · intervallo utile ${calcolo.intervallo[0]}-${calcolo.intervallo[1]}`}
          </div>

          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            {[["Carb", calcolo.macro.carb, C_CARB], ["Prot", calcolo.macro.prot, C_PROT], ["Gras", calcolo.macro.gras, C_GRAS]].map(([n, v, c]) => (
              <div key={n} style={{ flex: 1, background: "#0A0A0B", borderRadius: 10, padding: "9px 6px", textAlign: "center" }}>
                <div style={{ fontFamily: "var(--font-display)", fontSize: 19, color: c }}>{v}<span style={{ fontSize: 11.5, color: "#5f5e5a" }}> g</span></div>
                <div style={{ fontSize: 11.5, color: "#71717A" }}>{n}</div>
              </div>
            ))}
          </div>
          <div style={{ fontSize: 11.5, color: "#5f5e5a", marginTop: 6 }}>
            Proteine {calcolo.protPerKg} g per kg · durata consigliata {calcolo.durataSett[0]}-{calcolo.durataSett[1]} settimane
          </div>

          {calcolo.trendKgSett && (
            <div style={{ fontSize: 11, color: "#A1A1AA", marginTop: 8, lineHeight: 1.5 }}>
              Andamento atteso: <strong style={{ color: "#ededed" }}>
                {calcolo.trendKgSett[0] > 0 ? "+" : ""}{calcolo.trendKgSett[0]} / {calcolo.trendKgSett[1] > 0 ? "+" : ""}{calcolo.trendKgSett[1]} kg a settimana
              </strong>
            </div>
          )}

          {/* Da quando è iniziata la fase: settimana, peso di partenza, scostamento */}
          {prog && (
            <div style={{ marginTop: 10, padding: "10px 12px", borderRadius: 10, background: "#0A0A0B", border: "1px solid #1f1f22" }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginBottom: prog.pronto ? 8 : 0 }}>
                <span style={{ fontSize: 11.5, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.5, fontWeight: 700 }}>
                  Settimana {prog.settimane}
                  {calcolo.durataSett && <span style={{ fontWeight: 400 }}> di {calcolo.durataSett[0]}-{calcolo.durataSett[1]}</span>}
                </span>
                <button onClick={() => setModificaData(v => !v)}
                  style={{ marginLeft: "auto", background: "transparent", border: "none", color: "#5f5e5a", fontSize: 12, cursor: "pointer", fontFamily: "inherit", padding: 0, textDecoration: "underline" }}>
                  dal {prog.faseDal.split("-").reverse().join("/")}
                </button>
              </div>

              {modificaData && (
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 9 }}>
                  <input type="date" value={prog.faseDal} max={oggiKey}
                    onChange={e => e.target.value && onCambiaPartenza?.(e.target.value)}
                    style={{ ...field, flex: 1, colorScheme: "dark", fontSize: 12.5 }} />
                  <button onClick={() => setModificaData(false)}
                    style={{ background: "transparent", border: "1px solid #3A3A40", borderRadius: 8, color: "#A1A1AA", fontSize: 11, padding: "6px 10px", cursor: "pointer", fontFamily: "inherit" }}>ok</button>
                </div>
              )}

              {prog.pronto ? (
                <>
                  <div style={{ display: "flex", gap: 8 }}>
                    <div style={{ flex: 1, textAlign: "center" }}>
                      <div style={{ fontFamily: "var(--font-display)", fontSize: 17, color: "#A1A1AA" }}>{prog.pesoIniziale}</div>
                      <div style={{ fontSize: 11.5, color: "#5f5e5a" }}>partenza</div>
                    </div>
                    <div style={{ flex: 1, textAlign: "center" }}>
                      <div style={{ fontFamily: "var(--font-display)", fontSize: 17, color: "#ededed" }}>{prog.pesoAttuale}</div>
                      <div style={{ fontSize: 11.5, color: "#5f5e5a" }}>oggi</div>
                    </div>
                    <div style={{ flex: 1, textAlign: "center" }}>
                      <div style={{ fontFamily: "var(--font-display)", fontSize: 17, color: prog.deltaKg > 0 ? "#3FB950" : prog.deltaKg < 0 ? C_CARB : "#A1A1AA" }}>
                        {prog.deltaKg > 0 ? "+" : ""}{prog.deltaKg}
                      </div>
                      <div style={{ fontSize: 11.5, color: "#5f5e5a" }}>kg</div>
                    </div>
                    <div style={{ flex: 1, textAlign: "center" }}>
                      <div style={{ fontFamily: "var(--font-display)", fontSize: 17, color: "#ededed" }}>
                        {prog.trendKgSett > 0 ? "+" : ""}{prog.trendKgSett}
                      </div>
                      <div style={{ fontSize: 11.5, color: "#5f5e5a" }}>kg/sett</div>
                    </div>
                  </div>
                  {prog.attesoOra && (
                    <div style={{ fontSize: 12, color: "#5f5e5a", marginTop: 8, lineHeight: 1.5 }}>
                      Secondo la fase oggi dovresti essere fra <strong style={{ color: "#A1A1AA" }}>{prog.attesoOra[0]}</strong> e <strong style={{ color: "#A1A1AA" }}>{prog.attesoOra[1]} kg</strong>.
                    </div>
                  )}
                  {prog.oltreDurata && (
                    <div style={{ fontSize: 12, color: COL_FASE[faseId], marginTop: 6, lineHeight: 1.5 }}>
                      Sei oltre la durata consigliata: valuta di cambiare fase.
                      {calcolo.fase.avvisoDurata ? ` ${calcolo.fase.avvisoDurata}` : ""}
                    </div>
                  )}
                </>
              ) : (
                <div style={{ fontSize: 12, color: "#5f5e5a", lineHeight: 1.5 }}>
                  {prog.motivo}: pesati per vedere l'andamento da quando è iniziata la fase.
                </div>
              )}
            </div>
          )}

          {/* Avvisi di sicurezza */}
          {calcolo.avvisi.map((a, i) => (
            <div key={i} style={{ fontSize: 11, color: a.livello === "alto" ? "#F85149" : "#F0883E", marginTop: 8, lineHeight: 1.55, background: a.livello === "alto" ? "rgba(248,81,73,0.07)" : "transparent", padding: a.livello === "alto" ? "8px 10px" : 0, borderRadius: 8 }}>
              {a.testo}
            </div>
          ))}

          {/* Diagnosi: viene PRIMA della correzione perché a volte dice di non
              correggere affatto — quando il piano non è stato seguito, o quando
              dopo mesi di deficit la risposta è una pausa e non un altro taglio. */}
          {(() => {
            const d = diagnosi;
            if (!d) return null;
            const colore = d.gravita === "consigliata" ? "#F0883E" : d.gravita === "attenzione" ? "#E8A838" : "#58A6FF";
            return (
              <div style={{ marginTop: 10, padding: "11px 12px", borderRadius: 10, background: `${colore}12`, border: `1px solid ${colore}55` }}>
                <div style={{ fontSize: 12.5, fontWeight: 800, color: colore, lineHeight: 1.4 }}>{d.titolo}</div>
                <div style={{ fontSize: 11.5, color: "#bbb", lineHeight: 1.6, marginTop: 4 }}>{d.testo}</div>
                {d.azione?.fase && (
                  <button onClick={() => onApplica({ soloSelezione: true, fase: d.azione.fase, livello, settimanaReverse })}
                    style={{ width: "100%", marginTop: 9, background: colore, color: "#1a1a00", border: "none", borderRadius: 9, padding: "9px", fontWeight: 800, fontSize: 12.5, cursor: "pointer", fontFamily: "inherit" }}>
                    {d.azione.etichetta}
                  </button>
                )}
              </div>
            );
          })()}

          {/* Correzione proposta quando l'andamento si scosta da quello atteso */}
          {(() => {
            if (diagnosiSostituisce) return null;
            const sugg = suggerimentoAggiustamento({ calcolo, prog, kcalAttuali: nutriGoals?.kcal });
            if (!sugg?.serve) return null;
            return (
              <div style={{ marginTop: 10, padding: "10px 12px", borderRadius: 10, background: "rgba(207,240,50,0.06)", border: `1px solid ${LIME}44` }}>
                <div style={{ fontSize: 12, color: "#ededed", lineHeight: 1.5 }}>{sugg.testo}</div>
                <div style={{ fontSize: 12, color: "#5f5e5a", marginTop: 3 }}>{sugg.dettaglio}</div>
                <button onClick={() => onApplica({
                  kcal: sugg.nuoveKcal,
                  ...macroPerKcal(sugg.nuoveKcal, calcolo, peso),
                  fase: faseId, livello, settimanaReverse,
                })}
                  style={{ width: "100%", marginTop: 9, background: LIME, color: "#1a1a00", border: "none", borderRadius: 9, padding: "9px", fontWeight: 800, fontSize: 12.5, cursor: "pointer", fontFamily: "inherit" }}>
                  Applica {sugg.delta > 0 ? "+" : ""}{sugg.delta} kcal
                </button>
              </div>
            );
          })()}

          {/* Confronto con l'andamento reale */}
          {andamento && (
            <div style={{ marginTop: 10, padding: "9px 11px", borderRadius: 8, background: andamento.stato === "in linea" ? "rgba(63,185,80,0.07)" : "rgba(240,136,62,0.07)", border: `1px solid ${andamento.stato === "in linea" ? "#3FB95044" : "#F0883E44"}` }}>
              <div style={{ fontSize: 11.5, color: andamento.stato === "in linea" ? "#3FB950" : "#F0883E", fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 3 }}>
                Andamento {andamento.stato}
              </div>
              <div style={{ fontSize: 11.5, color: "#A1A1AA", lineHeight: 1.55 }}>{andamento.testo}</div>
            </div>
          )}

          <div style={{ fontSize: 12, color: "#5f5e5a", marginTop: 10, lineHeight: 1.55, borderTop: "1px solid #1f1f22", paddingTop: 8 }}>
            {calcolo.fase.note}
          </div>

          <button onClick={() => onApplica({ kcal: calcolo.kcal, ...calcolo.macro, fase: faseId, livello, settimanaReverse })}
            style={{ width: "100%", marginTop: 12, background: "transparent", border: `1px solid ${COL_FASE[faseId]}`, borderRadius: 10, color: COL_FASE[faseId], padding: "10px", fontWeight: 700, fontSize: 12.5, cursor: "pointer", fontFamily: "inherit" }}>
            Usa questi valori come obiettivo
          </button>
        </>
      )}

      {aperto && (
        <SceltaFase attuale={faseId} livello={livello} peso={peso} sesso={sesso} base={base} limite={limite}
          settimanaReverse={settimanaReverse}
          onChiudi={() => setAperto(false)}
          onScegli={(id, liv, sett) => { onApplica({ fase: id, livello: liv, settimanaReverse: sett, soloSelezione: true }); setAperto(false); }} />
      )}
    </div>
  );
}

function SceltaFase({ attuale, livello, peso, sesso, base, limite, settimanaReverse, onChiudi, onScegli }) {
  const [sel, setSel] = useState(attuale || "mantenimento");
  const [liv, setLiv] = useState(livello);
  const [sett, setSett] = useState(String(settimanaReverse));
  const f = FASI.find(x => x.id === sel);
  const anteprima = calcolaFase({ faseId: sel, livello: liv, tdee: base, pesoKg: peso, sesso, settimanaReverse: Number(sett) || 1 });

  return (
    <div onClick={onChiudi} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 1000 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: "#141416", borderRadius: "16px 16px 0 0", padding: 18, width: "100%", maxWidth: 480, border: "1px solid #3A3A40", maxHeight: "90vh", overflowY: "auto", boxSizing: "border-box" }}>
        <div style={{ display: "flex", alignItems: "center", marginBottom: 14 }}>
          <span style={{ color: "#fff", fontSize: 16, fontWeight: 800, flex: 1 }}>Scegli la fase</span>
          <button onClick={onChiudi} aria-label="Chiudi" style={{ background: "transparent", border: "none", color: "#71717A", cursor: "pointer", padding: 0, display: "flex" }}><IconClose size={20} /></button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 7, marginBottom: 14 }}>
          {FASI.map(x => {
            const s = sel === x.id;
            return (
              <button key={x.id} onClick={() => setSel(x.id)}
                style={{ textAlign: "left", background: s ? "rgba(255,255,255,0.03)" : "transparent", border: `1.5px solid ${s ? COL_FASE[x.id] : "#2A2A2E"}`, borderRadius: 11, padding: "10px 12px", cursor: "pointer", fontFamily: "inherit" }}>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: s ? COL_FASE[x.id] : "#ededed" }}>{x.nome}</div>
                <div style={{ fontSize: 11, color: "#71717A", marginTop: 2, lineHeight: 1.45 }}>{x.sommario}</div>
              </button>
            );
          })}
        </div>

        {f?.tipo === "surplus" && (
          <>
            <div style={titolo}>Livello di esperienza</div>
            <div style={{ fontSize: 12, color: "#5f5e5a", marginBottom: 7, lineHeight: 1.5 }}>
              Il surplus utile si riduce con l'esperienza: chi è avanzato costruisce muscolo più lentamente e con un surplus ampio guadagnerebbe soprattutto grasso.
            </div>
            <select value={liv} onChange={e => setLiv(e.target.value)} style={{ ...field, marginBottom: 14, cursor: "pointer" }}>
              {LIVELLI_ESPERIENZA.map(l => <option key={l.id} value={l.id}>{l.label} — {l.desc}</option>)}
            </select>
          </>
        )}

        {f?.tipo === "risalita" && (
          <>
            <div style={titolo}>Settimana di risalita</div>
            <div style={{ fontSize: 12, color: "#5f5e5a", marginBottom: 7, lineHeight: 1.5 }}>
              Le calorie salgono di circa il 7% a settimana fino a tornare al mantenimento. Aggiorna questo numero ogni settimana.
            </div>
            <input type="number" inputMode="numeric" min="1" max="12" value={sett} onChange={e => setSett(e.target.value)} style={{ ...field, marginBottom: 14 }} />
          </>
        )}

        {anteprima && (
          <div style={{ background: "#0A0A0B", borderRadius: 12, padding: 12, marginBottom: 14 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
              <span style={{ fontFamily: "var(--font-display)", fontSize: 28, color: LIME, lineHeight: 1 }}>{anteprima.kcal}</span>
              <span style={{ fontSize: 11, color: "#71717A" }}>kcal</span>
              <span style={{ marginLeft: "auto", fontSize: 11, color: "#A1A1AA" }}>
                C {anteprima.macro.carb} · P {anteprima.macro.prot} · G {anteprima.macro.gras}
              </span>
            </div>
            {anteprima.correttaAlLimite && (
              <div style={{ fontSize: 12, color: "#F85149", marginTop: 7, lineHeight: 1.5 }}>
                Alzate al limite di sicurezza di {limite} kcal ({LIMITE_KCAL_KG[sesso]} kcal per kg).
              </div>
            )}
          </div>
        )}

        <button onClick={() => onScegli(sel, liv, Number(sett) || 1)}
          style={{ width: "100%", background: LIME, color: "#1a1a00", border: "none", borderRadius: 10, padding: "13px", fontWeight: 800, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
          Imposta {f?.nome}
        </button>

        <div style={{ fontSize: 11.5, color: "#5f5e5a", marginTop: 12, lineHeight: 1.55 }}>
          Valori di riferimento tratti dalle raccomandazioni per atleti natural. Sono medie di popolazione, non prescrizioni
          individuali: verifica sul campo e regola in base a come risponde il tuo peso. In caso di condizioni mediche, senti un professionista.
        </div>
      </div>
    </div>
  );
}
