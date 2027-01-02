// ─── TEST DEI MASSIMALI ───────────────────────────────────────────────────────
// Si scelgono gli esercizi, si fanno le triple, si guarda il risultato. Il test in
// corso è salvato a ogni passo (pb_test_max): fra una serie e l'altra si riposano
// minuti, e nel frattempo si cambia schermata o il telefono chiude l'app.
import { useIndietro } from "../components/useIndietro.js";
import { useEffect, useMemo, useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { CampoNumero } from "../components/CampoNumero.jsx";
import { Interruttore } from "../components/Recupero.jsx";
import { CalendarioScelta } from "../components/CalendarioScelta.jsx";
import { giorniPieni } from "../components/TestInProgramma.jsx";
import { programmaTest, togliTest } from "../lib/testProgrammati.js";
import { ConfirmDialog } from "../components/ConfirmDialog.jsx";
import { card, field, primario, testo, titolo, virgola } from "../components/NutriBase.jsx";
import { BASE, cercaTestabili, stimaTest, senzaCorpo, tabella, attuale, prossimoCarico, scalaTest, esercizioDaTest, campoProfilo, RECUPERO_TEST } from "../lib/testMassimale.js";
import { eZavorrato, REPS_MAX_INDICATIVA } from "../lib/carichiRiferimento.js";
import { avviaPausa } from "../lib/recupero.js";
import { sbloccaAudio } from "../lib/suonoTimer.js";
import { pastiglia } from "../lib/stiliSetup.js";
import { recalcSession } from "../lib/calc.js";
import { latestBodyweight } from "../lib/weightedLifts.js";
import { loadLS, saveLS, newSerieId, deepClone } from "../lib/storage.js";
import { nomeEn } from "../lib/nomiEsercizi.js";
import { ui, tabularNums, TAP_MIN } from "../lib/tokens.js";

const CHIAVE = "pb_test_max", VUOTO = { passo: "scegli", scelti: [], i: 0, serie: {} };
const ARANCIO = "#F0883E";
const secondario = { ...primario, background: "#26282D", color: ui.t1, fontSize: 15, fontWeight: 600, marginTop: 8 };
const nudo = { ...secondario, background: "transparent", color: ui.t2 };
const kgTesto = (totale, corpo) => (corpo > 0 ? `+${virgola(senzaCorpo(totale, corpo))} kg` : `${virgola(totale)} kg`);

function Tabella({ valore, corpo, aperta }) {
  const [su, setSu] = useState(aperta);
  if (!su) return <button className="tocco" onClick={() => setSu(true)} style={{ ...pastiglia, background: ui.inset, marginTop: 12 }}>I pesi da 2 a 6 ripetizioni</button>;
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 24, marginTop: 14 }}>
      {tabella(valore, corpo).map(r => (
        <div key={r.reps} style={{ display: "flex", justifyContent: "space-between", padding: "9px 0", borderTop: `1px solid ${ui.hairline}`, fontSize: 15, ...tabularNums }}>
          <span style={{ color: ui.t2 }}>{r.reps} rip.</span><span style={{ color: ui.t1, fontWeight: 600 }}>{corpo > 0 ? "+" : ""}{virgola(r.kg)} kg</span>
        </div>
      ))}
    </div>
  );
}

// Come funziona, in un disegno: pesi che salgono finché la tripla non si chiude
function Spiega() {
  const passi = [["Fai 3 ripetizioni", "parti leggero, te lo dico io"], ["Riposa e metti più peso", "3 minuti, il conto parte da solo"], ["Fermati se non ne chiudi 3", "il massimale lo calcolo da lì"]];
  return (
    <div style={{ ...card, background: ui.card, padding: "14px 16px", marginTop: 12 }}>
      {passi.map(([a, b], i) => (
        <div key={a} style={{ display: "flex", alignItems: "center", gap: 14, minHeight: 48, padding: "2px 0" }}>
          <span aria-hidden="true" style={{ display: "flex", alignItems: "flex-end", gap: 3, width: 33, height: 30, flexShrink: 0 }}>
            {[12, 21, 30].map((h, k) => <span key={h} style={{ width: 9, height: h, borderRadius: 3, background: k <= i ? ui.accent : ui.card2, opacity: k < i ? 0.4 : 1 }} />)}
          </span>
          <span style={{ minWidth: 0 }}><span style={{ display: "block", fontSize: 15, fontWeight: 600, color: ui.t1 }}>{a}</span><span style={{ fontSize: 13, color: ui.t2 }}>{b}</span></span>
        </div>
      ))}
    </div>
  );
}

function Scelta({ adesso, scelti, setScelti, peso, sessions, miei, onInizia, onProgramma, onEsci }) {
  const [cerca, setCerca] = useState(null);           // null = elenco chiuso
  const trovati = useMemo(() => (cerca == null ? [] : cercaTestabili(cerca, { sessions, miei }).slice(0, 40)), [cerca, sessions, miei]);
  const cambia = n => setScelti(scelti.includes(n) ? scelti.filter(x => x !== n) : [...scelti, n]);
  const Riga = ({ n }) => {
    const on = scelti.includes(n), manca = eZavorrato(n) && !(peso > 0);
    return (
      <button role="checkbox" aria-checked={on} disabled={manca} onClick={() => cambia(n)}
        style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 54, padding: "8px 0", border: "none", borderTop: `1px solid ${ui.hairline}`, background: "transparent", textAlign: "left", cursor: "pointer", fontFamily: "inherit" }}>
        <span aria-hidden="true" style={{ width: 24, height: 24, flexShrink: 0, boxSizing: "border-box", borderRadius: 7, border: on ? "none" : "2px solid #4A4F57", background: on ? ui.accent : "transparent", color: "#1A1A00", fontSize: 15, fontWeight: 700, lineHeight: "24px", textAlign: "center" }}>{on ? "✓" : ""}</span>
        <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", fontSize: 15, fontWeight: 600, color: ui.t1 }}>{nomeEn(n)}</span>
          {eZavorrato(n) && <span style={{ fontSize: 13, color: ui.t2 }}>{manca ? "scrivi prima il tuo peso in Nutrizione" : `col tuo peso, ${virgola(peso)} kg`}</span>}</span>
        {adesso[n] && !manca && <span style={{ fontSize: 15, color: ui.t2, whiteSpace: "nowrap", ...tabularNums }}>{kgTesto(adesso[n].valore, eZavorrato(n) ? peso : 0)}</span>}
      </button>
    );
  };
  return (
    <>
      <button onClick={onEsci} style={{ minHeight: TAP_MIN, padding: 0, border: "none", background: "transparent", color: ui.accent, fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>‹ Indietro</button>
      <h1 style={{ margin: "4px 0 8px", fontSize: 20, fontWeight: 700, letterSpacing: "-0.02em", color: ui.t1 }}>Test dei massimali</h1>
      <Spiega />
      <h2 style={{ ...titolo, margin: "22px 0 8px" }}>Cosa vuoi testare</h2>
      {[...BASE, ...scelti.filter(n => !BASE.includes(n))].map(n => <Riga key={n} n={n} />)}
      {cerca == null
        ? <button className="tocco" onClick={() => setCerca("")} style={{ ...pastiglia, marginTop: 12 }}>+ Un altro esercizio</button>
        : (
          <div style={{ ...card, padding: "14px 16px", marginTop: 14 }}>
            <input autoFocus value={cerca} onChange={e => setCerca(e.target.value)} placeholder="Cerca un esercizio" aria-label="Cerca un esercizio" style={{ ...field, minHeight: 48 }} />
            <div style={{ maxHeight: 280, overflowY: "auto", marginTop: 8 }}>
              {trovati.filter(n => !scelti.includes(n)).map(n => <Riga key={n} n={n} />)}
              {!trovati.length && <p style={{ ...testo, padding: "12px 0" }}>Nessun esercizio con questo nome. Quelli a tempo e a corpo libero non hanno un massimale.</p>}
            </div>
            <button onClick={() => setCerca(null)} style={{ ...nudo, marginTop: 4 }}>Chiudi elenco</button>
          </div>
        )}
      <div style={{ position: "sticky", bottom: "var(--navbar-h)", margin: "14px -4px 0", padding: "8px 4px 10px", display: "flex", gap: 8, background: ui.bg }}>
        {scelti.length > 0 && <button onClick={onProgramma} style={{ ...primario, flex: "0 0 auto", width: "auto", padding: "0 18px", background: "#26282D", color: ui.t1, fontSize: 15, fontWeight: 600 }}>Programma</button>}
        <button onClick={onInizia} disabled={!scelti.length} style={{ ...primario, flex: 1, minWidth: 0, opacity: scelti.length ? 1 : 0.4 }}>Inizia{scelti.length ? `, ${scelti.length} ${scelti.length === 1 ? "esercizio" : "esercizi"}` : ""}</button>
      </div>
    </>
  );
}

// I gradini del test: pieni quelli fatti, col bordo quello di adesso, spenti quelli che mancano
function Scala({ gradini, corpo }) {
  const alto = Math.max(...gradini.map(g => g.kg + corpo), 1), adesso = gradini.findIndex(g => g.daFare);
  return (
    <div aria-label="Le serie del test" role="img" style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 104, marginTop: 14 }}>
      {gradini.map((g, i) => {
        const ora = i === adesso;
        return (
          <div key={i} style={{ flex: "0 1 48px", minWidth: 0, textAlign: "center" }}>
            <div style={{ height: Math.round(16 + 56 * ((g.kg + corpo) / alto) ** 1.6), borderRadius: 7, boxSizing: "border-box", background: g.daFare ? (ora ? `${ui.accent}22` : ui.card2) : ui.accent, border: ora ? `2px solid ${ui.accent}` : "none", opacity: !g.daFare && g.reps < 3 ? 0.55 : 1, color: "#1A1A00", fontSize: 13, fontWeight: 700, display: "flex", alignItems: "flex-end", justifyContent: "center", lineHeight: "18px" }}>{!g.daFare && g.reps !== 3 ? `×${g.reps}` : ""}</div>
            <div style={{ fontSize: 13, marginTop: 4, color: ora ? ui.accent : g.daFare ? ui.t3 : ui.t1, fontWeight: ora ? 700 : 500, letterSpacing: "-0.02em", ...tabularNums }}>{virgola(g.kg)}</div>
          </div>
        );
      })}
    </div>
  );
}

const tondo = { width: 48, height: 48, flexShrink: 0, border: "none", borderRadius: 14, background: "#26282D", color: ui.t1, fontSize: 20, cursor: "pointer", fontFamily: "inherit" };
const rispostaStile = pieno => ({ flex: 1, minWidth: 0, minHeight: 54, border: "none", borderRadius: 14, background: pieno ? ui.accent : "#26282D", color: pieno ? "#1A1A00" : ui.t1, fontSize: 20, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" });

// Il peso è già quello giusto: resta da dire quante ne sono salite
function Prova({ nome, corpo, serie, setSerie, adesso, conta, onAvanti, onIndietro }) {
  const rif = adesso?.valore || 0, ultima = serie.at(-1), st = stimaTest(serie, corpo);
  const consiglio = prossimoCarico(serie, { riferimento: rif, corpo });
  const proposto = consiglio == null ? "" : String(consiglio);
  const [kg, setKg] = useState(proposto);
  const [ancora, setAncora] = useState(false);          // test finito, ma se ne vuole fare un'altra
  const [altre, setAltre] = useState(null);             // null = bastano i tre tasti
  const [errore, setErrore] = useState(null);
  useEffect(() => { setKg(proposto); }, [serie.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const finito = ultima?.reps < 3 && !ancora, piu = corpo > 0 ? "+" : "";
  const segna = quante => {
    const k = Number(kg), n = Math.round(Number(quante));
    if (kg === "" || !(corpo > 0 ? k >= 0 : k > 0) || k > 1000) { setErrore("Scrivi prima il peso che hai sul bilanciere."); return; }
    if (!(n >= 1 && n <= REPS_MAX_INDICATIVA)) { setErrore(n > REPS_MAX_INDICATIVA ? `Con più di ${REPS_MAX_INDICATIVA} ripetizioni la stima non vale: usa più peso.` : "Scrivi quante ripetizioni hai fatto."); return; }
    setErrore(null); setAltre(null); setAncora(false);
    setSerie([...serie, { kg: k, reps: n }]);
    if (n >= 3 && avviaPausa(nome, RECUPERO_TEST)) sbloccaAudio();
  };
  const sposta = d => setKg(String(Math.max(0, Math.round(((Number(kg) || 0) + d) * 100) / 100)));
  const poi = conta.i + 1 < conta.n ? `Passa a ${nomeEn(conta.dopo)}` : "Vedi il risultato";
  return (
    <>
      <button onClick={onIndietro} style={{ minHeight: TAP_MIN, padding: 0, border: "none", background: "transparent", color: ui.accent, fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>‹ {conta.i ? nomeEn(conta.prima) : "Scelta esercizi"}</button>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 4 }}>
        <h1 style={{ flex: 1, margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: "-0.02em", color: ui.t1 }}>{nomeEn(nome)}</h1>
        {conta.n > 1 && <span style={{ fontSize: 13, color: ui.t2 }}>{conta.i + 1} di {conta.n}</span>}
      </div>
      <div style={{ fontSize: 13, color: ui.t2, marginTop: 2 }}>{adesso ? `Massimale di adesso ${kgTesto(rif, corpo)}` : "Non ho ancora un massimale: parti da un peso con cui ne faresti dieci"}</div>

      <Scala gradini={scalaTest(serie, { riferimento: rif, corpo })} corpo={corpo} />

      <div style={{ ...card, background: ui.card, padding: "16px 14px", marginTop: 16, textAlign: "center" }}>
        {finito ? (
          <>
            <div role="status" style={{ fontSize: 15, color: ui.t2 }}>Il test è finito: il tuo massimale è</div>
            <div style={{ fontSize: 34, fontWeight: 700, color: ui.accent, margin: "2px 0 12px", ...tabularNums }}>{st ? kgTesto(st.valore, corpo) : "–"}</div>
            <button onClick={onAvanti} style={{ ...primario }}>{poi}</button>
          </>
        ) : (
          <>
            <div style={{ fontSize: 15, color: ui.t2 }}>{serie.length ? "Riposa, poi fai 3 ripetizioni con" : "Fai 3 ripetizioni con"}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "8px 0 16px" }}>
              <button onClick={() => sposta(-2.5)} aria-label="Meno 2,5 kg" style={tondo}>−</button>
              <label style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "baseline", justifyContent: "center", gap: 4 }}>
                {corpo > 0 && <span style={{ fontSize: 26, fontWeight: 700, color: ui.t1 }}>+</span>}
                <CampoNumero aria-label={corpo > 0 ? "Zavorra (kg)" : "Peso (kg)"} value={kg} placeholder="0" onChange={e => setKg(e.target.value)}
                  style={{ width: `${Math.max(2, String(kg).length) + 0.3}ch`, background: "transparent", border: "none", borderBottom: `2px solid ${ui.card2}`, padding: 0, color: ui.t1, fontSize: 34, fontWeight: 700, textAlign: "center", fontFamily: "inherit", ...tabularNums }} />
                <span style={{ fontSize: 15, color: ui.t2 }}>kg</span>
              </label>
              <button onClick={() => sposta(2.5)} aria-label="Più 2,5 kg" style={tondo}>+</button>
            </div>
            <div style={{ fontSize: 15, color: ui.t1, fontWeight: 600, marginBottom: 8 }}>Quante ne hai fatte?</div>
            {altre == null ? (
              <div style={{ display: "flex", gap: 8 }}>
                {[1, 2, 3].map(n => <button key={n} onClick={() => segna(n)} aria-label={n === 1 ? "1 ripetizione" : `${n} ripetizioni`} style={rispostaStile(n === 3)}>{n}</button>)}
                <button onClick={() => setAltre("")} aria-label="Più di 3 ripetizioni" style={{ ...rispostaStile(false), fontSize: 15 }}>di più</button>
              </div>
            ) : (
              <div style={{ display: "flex", gap: 8 }}>
                <CampoNumero intero autoFocus aria-label="Ripetizioni" value={altre} placeholder="es. 5" onChange={e => setAltre(e.target.value)} onKeyDown={e => e.key === "Enter" && segna(altre)} style={{ ...field, flex: 1, height: 54, fontSize: 20, fontWeight: 700, textAlign: "center" }} />
                <button onClick={() => segna(altre)} style={{ ...rispostaStile(true), fontSize: 15 }}>Segna</button>
              </div>
            )}
            {errore && <p role="alert" style={{ ...testo, marginTop: 10, color: ARANCIO }}>{errore}</p>}
          </>
        )}
      </div>

      {!finito && serie.length > 0 && <p style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5, margin: "12px 2px 0", textAlign: "center" }}>Se la terza era proprio l'ultima possibile, o il peso non sale, fermati qui.</p>}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8, marginTop: 14 }}>
        {serie.length > 0 && <button className="tocco" onClick={() => { setAncora(false); setSerie(serie.slice(0, -1)); }} style={pastiglia}>Togli {piu}{virgola(ultima.kg)} kg × {ultima.reps}</button>}
        {finito && <button className="tocco" onClick={() => setAncora(true)} style={pastiglia}>Un'altra serie</button>}
        {!finito && serie.length > 0 && <button className="tocco" onClick={onAvanti} style={{ ...pastiglia, color: ui.accent }}>Mi fermo qui</button>}
        {!serie.length && <button className="tocco" onClick={onAvanti} style={pastiglia}>Salta questo esercizio</button>}
      </div>
    </>
  );
}

export function TestMaxView() {
  const { setView, profile, bwLog, sessions, setProfile, setSessions, setSelectedDay, todayKeyNow, setTestProgrammati } = useAppContext();
  const [t, setT] = useState(() => { const s = loadLS(CHIAVE, null); return s?.scelti && s.serie ? { ...VUOTO, ...s } : VUOTO; });
  const [scelte, setScelte] = useState({});           // { nome: usarlo per i carichi? }
  const [esci, setEsci] = useState(false);
  const [quando, setQuando] = useState(false);        // si sta scegliendo il giorno
  const up = p => setT(x => ({ ...x, ...p }));
  useEffect(() => { saveLS(CHIAVE, t.scelti.length ? t : null); }, [t]);
  useEffect(() => { window.scrollTo?.(0, 0); }, [t.passo, t.i]);

  const miei = useMemo(() => (loadLS("pb_custom_exercises", []) || []).map(e => e.name).filter(Boolean), []);
  const peso = latestBodyweight(bwLog, profile), oggi = todayKeyNow(), giorno = t.dkey || oggi;
  const corpoDi = n => (eZavorrato(n) ? peso : 0);
  const adesso = useMemo(() => Object.fromEntries([...new Set([...BASE, ...t.scelti])].map(n => [n, attuale(n, { sessions, profile, bwLog, todayKey: oggi })])), [t.scelti, sessions, profile, bwLog, oggi]);
  const fuori = () => setView("feedback");
  useIndietro(() => (t.passo === "fine" ? up({ passo: "prova", i: t.scelti.length - 1 }) : t.passo !== "prova" ? fuori() : up(t.i ? { i: t.i - 1 } : { passo: "scegli" })));
  // Subito, non nell'effetto: cambiando schermata non girerebbe, e il test già salvato
  // si ripresenterebbe la volta dopo
  const svuota = () => { saveLS(CHIAVE, null); setT(VUOTO); };
  const butta = () => { svuota(); fuori(); };

  if (t.passo === "prova" && t.scelti[t.i]) {
    const nome = t.scelti[t.i];
    return (
      <div style={{ padding: "8px 0 24px" }}>
        <Prova key={nome} nome={nome} corpo={corpoDi(nome)} serie={t.serie[nome] || []} adesso={adesso[nome]} conta={{ i: t.i, n: t.scelti.length, prima: t.scelti[t.i - 1], dopo: t.scelti[t.i + 1] }}
          setSerie={s => setT(x => ({ ...x, serie: { ...x.serie, [nome]: s } }))}
          onAvanti={() => setT(x => (x.i + 1 < x.scelti.length ? { ...x, i: x.i + 1 } : { ...x, passo: "fine" }))}
          onIndietro={() => up(t.i ? { i: t.i - 1 } : { passo: "scegli" })} />
      </div>
    );
  }

  if (t.passo === "fine") {
    const esiti = t.scelti.map(nome => ({ nome, corpo: corpoDi(nome), serie: t.serie[nome] || [], st: stimaTest(t.serie[nome] || [], corpoDi(nome)), prima: adesso[nome] })).filter(r => r.st);
    // Più basso di quello che i carichi usano: decide chi si allena
    const menoDi = r => !r.st.indicativa && r.prima && r.prima.valore > r.st.valore;
    // Se l'ultima tripla è stata chiusa forse ce n'era ancora: abbassare i carichi da soli
    // sarebbe un guaio, quindi parte spento
    const alLimite = r => r.serie.at(-1)?.reps < 3;
    const usa = r => scelte[r.nome] ?? alLimite(r);
    const salva = () => {
      setProfile(p => {
        const n = { ...p };
        for (const r of esiti) { const c = campoProfilo(r.nome); if (c && !r.st.indicativa && (r.st.valore > (Number(n[c]) || 0) || (menoDi(r) && usa(r)))) n[c] = r.st.valore; }
        return n;
      });
      setSessions(prev => {
        const base = prev[giorno] ? deepClone(prev[giorno]) : { groups: [], sessione: [], exs: 0, sets: 0, kg: 0, min: 0 };
        base.testMax = true;
        base.sessione.push(...esiti.map(r => esercizioDaTest(r.nome, r.serie, { corpo: r.corpo, riparti: !!menoDi(r) && usa(r), id: newSerieId })));
        return { ...prev, [giorno]: recalcSession(base) };
      });
      setTestProgrammati(x => togliTest(x, giorno, esiti.map(r => r.nome)));
      svuota(); setSelectedDay(giorno); setView("calendar");
    };
    return (
      <div style={{ padding: "8px 0 24px" }}>
        <button onClick={() => up({ passo: "prova", i: t.scelti.length - 1 })} style={{ minHeight: TAP_MIN, padding: 0, border: "none", background: "transparent", color: ui.accent, fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>‹ Torna alle serie</button>
        <h1 style={{ margin: "4px 0 16px", fontSize: 20, fontWeight: 700, letterSpacing: "-0.02em", color: ui.t1 }}>{esiti.length ? "I tuoi massimali" : "Nessuna serie segnata"}</h1>
        {esiti.map(r => {
          const d = r.prima ? Math.round((r.st.valore - r.prima.valore) * 2) / 2 : null;
          return (
            <div key={r.nome} style={{ ...card, padding: "16px 18px", marginBottom: 10 }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                <span style={{ flex: 1, fontSize: 17, fontWeight: 600, color: ui.t1 }}>{nomeEn(r.nome)}</span>
                <span style={{ fontSize: 26, fontWeight: 700, color: ui.accent, ...tabularNums }}>{kgTesto(r.st.valore, r.corpo)}</span>
              </div>
              <div style={{ ...testo, fontSize: 13, marginTop: 4 }}>
                Da {r.corpo > 0 ? "+" : ""}{virgola(r.st.migliore.kg)} kg × {r.st.migliore.reps}{r.corpo > 0 ? ` · ${virgola(r.st.valore)} kg col corpo` : ""}
                {d != null && (d === 0 ? " · come prima" : <> · prima {kgTesto(r.prima.valore, r.corpo)}, <span style={{ color: d > 0 ? ui.accent : ui.t2, fontWeight: 600 }}>{d > 0 ? "+" : "−"}{virgola(Math.abs(d))} kg</span></>)}
              </div>
              {r.st.indicativa && <p style={{ ...testo, fontSize: 13, marginTop: 8, color: ARANCIO }}>Stima indicativa: con più di 6 ripetizioni è poco precisa. Resta nel diario, ma i carichi non la usano se ne hanno una migliore.</p>}
              <Tabella valore={r.st.valore} corpo={r.corpo} aperta={esiti.length === 1} />
              {menoDi(r) && <div style={{ marginTop: 10 }}><Interruttore nome="Usa questo per i carichi" sotto={usa(r) ? "I carichi scendono: contano le serie da oggi in poi" : `Restano su ${kgTesto(r.prima.valore, r.corpo)}.${alLimite(r) ? "" : " L'ultima tripla l'hai chiusa: accendilo solo se era il tuo limite"}`} on={usa(r)} onClick={() => setScelte(x => ({ ...x, [r.nome]: !usa(r) }))} /></div>}
            </div>
          );
        })}
        {esiti.length > 0 && <button onClick={salva} style={{ ...primario, marginTop: 10 }}>Salva nel diario</button>}
        <button onClick={() => (esiti.length ? setEsci(true) : butta())} style={nudo}>{esiti.length ? "Non salvare" : "Chiudi"}</button>
        <ConfirmDialog open={esci} danger confirmLabel="Butta il test" message="Le serie di questo test non resteranno da nessuna parte." onConfirm={butta} onClose={() => setEsci(false)} />
      </div>
    );
  }

  // Un test lasciato a metà non si tocca: resta da finire
  const programma = k => {
    setTestProgrammati(x => programmaTest(x, k, t.scelti));
    if (!Object.values(t.serie).some(s => s.length)) svuota();
    setSelectedDay(k); setView("calendar");
  };
  return (
    <div style={{ padding: "8px 0 24px" }}>
      {quando && <CalendarioScelta dkey={oggi} oggiKey={oggi} minKey={oggi} registrati={giorniPieni(sessions)} onScegli={programma} onChiudi={() => setQuando(false)} />}
      <Scelta onProgramma={() => setQuando(true)} adesso={adesso} scelti={t.scelti} peso={peso} sessions={sessions} miei={miei} setScelti={scelti => up({ scelti })} onEsci={fuori}
        onInizia={() => up({ passo: "prova", i: 0, dkey: Object.values(t.serie).some(s => s.length) ? giorno : oggi })} />
    </div>
  );
}
