// ─── FASE ─────────────────────────────────────────────────────────────────────
// Si sceglie una fase, si vede cosa comporta, si parte. Una volta partita la
// pagina risponde a una cosa sola: sta andando come previsto?
import { temaAttivo } from "../lib/tema.js";
import { useState } from "react";
import { MACRO, Segmento, card, primario, testo, titolo, virgola, conSegno } from "./NutriBase.jsx";
import { CardOpzione } from "./NutriPrimitive.jsx";
import { Dato, Grande } from "./NutriGrafici.jsx";
import { FASI, LIVELLI_ESPERIENZA, calcolaFase, verificaAndamento, progressoFase } from "../lib/fasiNutrizionali.js";
import { diagnosiFase } from "../lib/diagnosiFase.js";
import { giorniTra } from "../lib/dateKeys.js";
import { ui } from "../lib/tokens.js";

const link = { minHeight: 44, border: "none", background: "transparent", padding: 0, color: ui.accent, fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" };
const trattino = ([a, b], f = virgola) => (a === b ? f(a) : `${f(a)} / ${f(b)}`);
const durata = ([a, b]) => `${a}-${b} settimane`;
const Avvisi = ({ avvisi }) => avvisi.map((a, i) => <p key={i} style={{ ...testo, marginTop: 10, color: a.livello === "alto" ? ui.orange : ui.t2 }}>{a.testo}</p>);

function Anteprima({ id, dati, onIndietro, onParti }) {
  const [livello, setLivello] = useState(dati.livello);
  const c = calcolaFase({ ...dati, faseId: id, livello, settimanaReverse: 1 });
  return (
    <>
      <button onClick={onIndietro} style={link}>Tutte le fasi</button>
      <h2 style={{ ...titolo, fontSize: 20, marginTop: 8 }}>{c.fase.nome}</h2>
      <p style={{ ...testo, margin: "6px 0 18px" }}>{c.fase.sommario}.</p>
      {c.fase.tipo === "surplus" && (
        <div style={{ marginBottom: 20 }}>
          <Segmento valore={livello} onChange={setLivello} opzioni={LIVELLI_ESPERIENZA.map(l => [l.id, l.label])} etichetta="Esperienza" />
          <p style={{ ...testo, marginTop: 8 }}>{LIVELLI_ESPERIENZA.find(l => l.id === livello)?.desc}.</p>
        </div>
      )}
      <div style={{ ...card, padding: "16px 20px" }}>
        <Grande valore={c.kcal} unita="kcal al giorno" sotto={Math.abs(c.scostamento) < 20 ? "Quante ne consumi" : `${conSegno(Math.round(c.scostamento / 10) * 10, 0)} rispetto a quante ne consumi`} />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10, fontSize: 15, color: ui.t2 }}>
          {MACRO.map(([k, nome]) => <div key={k}><span style={{ display: "block", fontSize: 17, fontWeight: 600, color: ui.t1 }}>{c.macro[k]} g</span>{nome}</div>)}
        </div>
      </div>
      <div style={{ marginTop: 8 }}>
        <Dato nome="Quanto dura" valore={durata(c.durataSett)} />
        {c.trendKgSett && <Dato nome="Peso atteso" valore={`${trattino(c.trendKgSett, n => conSegno(n, 2))} kg a settimana`} ultima />}
      </div>
      <Avvisi avvisi={c.avvisi} />
      <p style={{ ...testo, marginTop: 10 }}>{c.fase.note}</p>
      <button onClick={() => onParti({ fase: id, livello, kcal: c.kcal, ...c.macro })} style={{ ...primario, marginTop: 20 }}>Inizia con {c.kcal} kcal</button>
      <p style={{ ...testo, fontSize: 13, marginTop: 12 }}>Sono valori medi per chi si allena coi pesi, non una prescrizione. Con un problema di salute, senti prima un medico.</p>
    </>
  );
}

export function FaseNutrizionale({ profile, stima, mantenimento, consiglio, onConsiglio, nutriGoals, onApplica, bwLog = {}, foodLog = {}, oggiKey, onCambiaPartenza }) {
  const faseId = nutriGoals?.fase || null;
  const [cambia, setCambia] = useState(false);
  const [vista, setVista] = useState(null);
  const pesoKg = Number(profile?.weight) || 0, sesso = profile?.sex === "F" ? "F" : "M";
  if (pesoKg <= 0 || !(mantenimento > 0)) return <p style={testo}>Completa prima "I tuoi dati": le calorie della fase partono da lì.</p>;

  const dal = nutriGoals?.faseDal;
  const dati = { livello: nutriGoals?.livello || profile?.livelloEsperienza || "intermedio", tdee: mantenimento, pesoKg, sesso, massaGrassa: stima?.pronto ? stima.massaGrassa : null };
  // Nella reverse diet le calorie salgono ogni settimana: la settimana la dice la data di inizio
  const calcolo = faseId ? calcolaFase({ ...dati, faseId, settimanaReverse: dal ? Math.floor(Math.max(0, giorniTra(dal, oggiKey)) / 7) + 1 : 1 }) : null;

  if (vista) return <Anteprima id={vista} dati={dati} onIndietro={() => setVista(null)} onParti={v => { onApplica(v); setVista(null); setCambia(false); }} />;
  if (!calcolo || cambia) return (
    <>
      <p style={{ ...testo, marginBottom: 14 }}>Una fase decide calorie e macro per qualche settimana, e controlla che il peso la segua.</p>
      {FASI.map(f => <CardOpzione key={f.id} titolo={f.nome} descrizione={f.sommario} selezionata={f.id === faseId} onClick={() => setVista(f.id)} />)}
      {calcolo && (
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
          <button onClick={() => setCambia(false)} style={link}>Resta in {calcolo.fase.nome.toLowerCase()}</button>
          <button onClick={() => { onApplica({ fase: null, soloSelezione: true }); setCambia(false); }} style={{ ...link, color: ui.t2 }}>Nessuna fase</button>
        </div>
      )}
    </>
  );

  const prog = progressoFase({ bwLog, faseDal: dal, oggiKey, calcolo });
  // Nelle prime due settimane le pesate misurano soprattutto acqua: non si giudica
  const presto = (prog?.giorni ?? 0) < 14;
  const andamento = verificaAndamento({ calcolo, trendRealeKgSett: stima?.pronto && !presto ? stima.pendenzaKgSett : null });
  const d = diagnosiFase({ calcolo, prog, foodLog, obiettivoKcal: nutriGoals?.kcal || calcolo.kcal, oggiKey });
  // Se il piano non è stato seguito, o serve una pausa, correggere le calorie sarebbe
  // il consiglio opposto: si mostra una cosa sola.
  const primaLaDiagnosi = d && (["aderenza", "diet_break"].includes(d.id) || !consiglio);
  const usa = (kcal, su) => <button onClick={su} style={{ ...primario, marginTop: 14 }}>Passa a {kcal} kcal</button>;
  const daFase = calcolo.fase.tipo === "risalita" || !stima?.pronto;

  return (
    <>
      <h2 style={{ ...titolo, fontSize: 20 }}>{calcolo.fase.nome}</h2>
      <p style={{ ...testo, marginTop: 4 }}>{prog ? `Settimana ${prog.settimane}, di solito dura ${durata(calcolo.durataSett)}` : `Di solito dura ${durata(calcolo.durataSett)}`}.</p>

      <div style={{ ...card, padding: "16px 20px", margin: "18px 0 8px" }}>
        {primaLaDiagnosi ? (
          <>
            <h3 style={titolo}>{d.titolo}</h3>
            <p style={{ ...testo, marginTop: 6 }}>{d.testo}</p>
            {d.azione?.fase && <button onClick={() => setVista(d.azione.fase)} style={{ ...primario, marginTop: 14 }}>{d.azione.etichetta}</button>}
          </>
        ) : consiglio ? (
          <>
            <h3 style={titolo}>{andamento && andamento.stato !== "in linea" ? "Il peso non segue la fase" : "Le calorie vanno ritoccate"}</h3>
            <p style={{ ...testo, marginTop: 6 }}>{consiglio.saturato ? consiglio.motivo : `Adesso sono ${nutriGoals?.kcal} e ne consumi circa ${Math.round(mantenimento / 10) * 10}.`}</p>
            {usa(consiglio.target, onConsiglio)}
          </>
        ) : daFase && Math.abs(calcolo.kcal - (nutriGoals?.kcal || 0)) >= 30 ? (
          <>
            <h3 style={titolo}>{calcolo.fase.tipo === "risalita" ? "Questa settimana si sale" : "Le calorie sono cambiate"}</h3>
            <p style={{ ...testo, marginTop: 6 }}>Adesso sono {nutriGoals?.kcal || 0}.</p>
            {usa(calcolo.kcal, () => onApplica({ fase: faseId, livello: dati.livello, kcal: calcolo.kcal, ...calcolo.macro }))}
          </>
        ) : (
          <>
            <h3 style={titolo}>{andamento ? (andamento.stato === "in linea" ? "Sta andando come previsto" : "Il peso non segue la fase") : "È presto per dirlo"}</h3>
            <p style={{ ...testo, marginTop: 6 }}>{andamento ? andamento.testo.replace(/(\d)\.(\d)/g, "$1,$2") : "Servono almeno due settimane di pesate: prima si vede soprattutto l'acqua."}</p>
          </>
        )}
      </div>

      {prog?.pronto && (
        <>
          <Dato nome="Peso all'inizio" valore={`${virgola(prog.pesoIniziale)} kg`} />
          <Dato nome="Ultima pesata" valore={`${virgola(prog.pesoAttuale)} kg`} sotto={prog.attesoOra ? `Previsto fra ${virgola(Math.min(...prog.attesoOra))} e ${virgola(Math.max(...prog.attesoOra))}` : null} />
        </>
      )}
      <Dato nome="Calorie al giorno" valore={`${nutriGoals?.kcal || calcolo.kcal} kcal`} />
      <label style={{ display: "flex", alignItems: "center", minHeight: 52, fontSize: 15, color: ui.t1 }}>
        <span style={{ flex: 1 }}>Iniziata il</span>
        <input type="date" value={dal || oggiKey} max={oggiKey} onChange={e => e.target.value && onCambiaPartenza?.(e.target.value)}
          style={{ background: "transparent", border: "none", color: ui.accent, fontSize: 15, fontWeight: 600, minHeight: 44, padding: 0, textAlign: "right", fontFamily: "inherit", colorScheme: temaAttivo.chiaro ? "light" : "dark" }} />
      </label>
      <Avvisi avvisi={calcolo.avvisi} />
      <p style={{ ...testo, margin: "10px 0 18px" }}>{calcolo.fase.note}</p>
      <button onClick={() => setCambia(true)} style={{ ...primario, background: ui.card2, color: ui.t1 }}>Cambia fase</button>
    </>
  );
}
