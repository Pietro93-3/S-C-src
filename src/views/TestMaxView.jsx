// ─── TEST DEI MASSIMALI ───────────────────────────────────────────────────────
// Si scelgono gli esercizi, si fanno le triple, si guarda il risultato. Il test in
// corso è salvato a ogni passo (pb_test_max): fra una serie e l'altra si riposano
// minuti, e nel frattempo si cambia schermata o il telefono chiude l'app.
import { useEffect, useMemo, useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { CampoNumero } from "../components/CampoNumero.jsx";
import { Interruttore } from "../components/Recupero.jsx";
import { ConfirmDialog } from "../components/ConfirmDialog.jsx";
import { card, field, lbl, primario, testo, titolo, virgola } from "../components/NutriBase.jsx";
import { BASE, cercaTestabili, stimaTest, senzaCorpo, tabella, attuale, prossimoCarico, esercizioDaTest, campoProfilo, RECUPERO_TEST } from "../lib/testMassimale.js";
import { eZavorrato, REPS_MAX_INDICATIVA } from "../lib/carichiRiferimento.js";
import { avviaPausa } from "../lib/recupero.js";
import { sbloccaAudio } from "../lib/suonoTimer.js";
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

function Tabella({ valore, corpo }) {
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

function Scelta({ scelti, setScelti, peso, sessions, miei, onInizia, onEsci }) {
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
          {eZavorrato(n) && <span style={{ fontSize: 13, color: ui.t2 }}>{manca ? "scrivi prima il tuo peso in Nutrizione" : `conta anche il tuo peso, ${virgola(peso)} kg`}</span>}</span>
      </button>
    );
  };
  return (
    <>
      <button onClick={onEsci} style={{ minHeight: TAP_MIN, padding: 0, border: "none", background: "transparent", color: ui.accent, fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>‹ Indietro</button>
      <h1 style={{ margin: "4px 0 8px", fontSize: 26, fontWeight: 700, letterSpacing: "-0.02em", color: ui.t1 }}>Test dei massimali</h1>
      <p style={testo}>Fai triple sempre più pesanti finché non ne chiudi più una. Da lì ricavo quanto alzeresti una volta sola, senza provarla davvero.</p>
      <h2 style={{ ...titolo, margin: "26px 0 8px" }}>Cosa vuoi testare</h2>
      {[...BASE, ...scelti.filter(n => !BASE.includes(n))].map(n => <Riga key={n} n={n} />)}
      {cerca == null
        ? <button onClick={() => setCerca("")} style={{ width: "100%", minHeight: 50, marginTop: 10, borderRadius: 14, border: "1px dashed rgba(255,255,255,0.2)", background: "transparent", color: ui.t1, fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>+ Un altro esercizio</button>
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
      <button onClick={onInizia} disabled={!scelti.length} style={{ ...primario, marginTop: 22, opacity: scelti.length ? 1 : 0.4 }}>Inizia{scelti.length ? `, ${scelti.length} ${scelti.length === 1 ? "esercizio" : "esercizi"}` : ""}</button>
    </>
  );
}

function Prova({ nome, corpo, serie, setSerie, adesso, conta, onAvanti, onIndietro }) {
  const [kg, setKg] = useState(""), [reps, setReps] = useState("3");
  const [errore, setErrore] = useState(null);
  const st = stimaTest(serie, corpo), ultima = serie.at(-1);
  const consiglio = prossimoCarico(serie, { riferimento: adesso?.valore || 0, corpo });
  // null = campi non validi; altrimenti le serie con quella appena scritta
  const conQuesta = () => {
    const k = Number(kg), r = Math.round(Number(reps));
    if (kg === "" || !(corpo > 0 ? k >= 0 : k > 0) || k > 1000) { setErrore("Scrivi il peso della serie."); return null; }
    if (!(r >= 1 && r <= REPS_MAX_INDICATIVA)) { setErrore(r > REPS_MAX_INDICATIVA ? `Con più di ${REPS_MAX_INDICATIVA} ripetizioni la stima non vale: usa più peso.` : "Scrivi quante ripetizioni hai fatto. Se non è salita, non segnarla."); return null; }
    setErrore(null);
    return [...serie, { kg: k, reps: r }];
  };
  const segna = () => {
    const s = conQuesta();
    if (!s) return;
    setSerie(s); setKg(""); setReps("3");
    if (avviaPausa(nome, RECUPERO_TEST)) sbloccaAudio();
  };
  // Chi scrive l'ultima serie e preme subito Fine non deve perderla
  const fine = () => { if (kg !== "") { const s = conQuesta(); if (!s) return; setSerie(s); } onAvanti(); };
  const pronto = serie.length > 0 || kg !== "";
  return (
    <>
      <button onClick={onIndietro} style={{ minHeight: TAP_MIN, padding: 0, border: "none", background: "transparent", color: ui.accent, fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>‹ {conta.i ? nomeEn(conta.prima) : "Scelta esercizi"}</button>
      <div style={{ ...testo, marginTop: 4 }}>{conta.i + 1} di {conta.n}</div>
      <h1 style={{ margin: "2px 0 8px", fontSize: 26, fontWeight: 700, letterSpacing: "-0.02em", color: ui.t1 }}>{nomeEn(nome)}</h1>
      <p style={testo}>{adesso ? `Adesso l'app usa ${kgTesto(adesso.valore, corpo)}. ` : ""}Serie da 3, ogni volta più peso. Fermati quando ne chiudi solo una o due, o se la terza era proprio l'ultima possibile.</p>

      {serie.length > 0 && (
        <div style={{ ...card, padding: "4px 16px", marginTop: 18 }}>
          {serie.map((s, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 48, borderTop: i ? `1px solid ${ui.hairline}` : "none", fontSize: 15, ...tabularNums }}>
              <span style={{ width: 20, color: ui.t2 }}>{i + 1}</span>
              <span style={{ flex: 1, color: ui.t1, fontWeight: 600 }}>{corpo > 0 ? "+" : ""}{virgola(s.kg)} kg × {s.reps}</span>
              {s === st?.migliore && <span style={{ color: ui.accent, fontWeight: 600 }}>{kgTesto(st.valore, corpo)}</span>}
              <button onClick={() => setSerie(serie.filter((_, k) => k !== i))} aria-label={`Togli serie ${i + 1}`} style={{ width: TAP_MIN, height: TAP_MIN, marginRight: -14, border: "none", background: "transparent", color: ui.t2, fontSize: 20, cursor: "pointer", fontFamily: "inherit" }}>×</button>
            </div>
          ))}
        </div>
      )}

      {ultima?.reps < 3
        ? <p role="status" style={{ ...testo, marginTop: 14, color: ui.accent }}>Non hai chiuso la tripla: il test è finito.</p>
        : consiglio != null && <button onClick={() => setKg(String(consiglio))} style={{ width: "100%", minHeight: TAP_MIN, marginTop: 12, padding: 0, border: "none", background: "transparent", textAlign: "left", fontSize: 15, color: ui.t2, cursor: "pointer", fontFamily: "inherit" }}>Prossima: <span style={{ color: ui.accent, fontWeight: 600 }}>{corpo > 0 ? `+${virgola(consiglio)}` : virgola(consiglio)} kg × 3</span></button>}

      <div style={{ display: "flex", gap: 10, alignItems: "flex-end", marginTop: 8 }}>
        <label style={{ flex: 3, minWidth: 0 }}><span style={lbl}>{corpo > 0 ? "Zavorra (kg)" : "Peso (kg)"}</span>
          <CampoNumero value={kg} placeholder={corpo > 0 ? "0 = senza" : ""} onChange={e => setKg(e.target.value)} onKeyDown={e => e.key === "Enter" && segna()} style={{ ...field, height: 52, fontSize: 20, fontWeight: 700 }} /></label>
        <label style={{ flex: 2, minWidth: 0 }}><span style={lbl}>Ripetizioni</span>
          <CampoNumero value={reps} onChange={e => setReps(e.target.value)} onFocus={e => e.target.select()} onKeyDown={e => e.key === "Enter" && segna()} style={{ ...field, height: 52, fontSize: 20, fontWeight: 700 }} /></label>
        <button onClick={segna} style={{ ...primario, flex: 2, width: "auto", minWidth: 0, fontSize: 15 }}>Segna</button>
      </div>
      {errore && <p role="alert" style={{ ...testo, marginTop: 10, color: ARANCIO }}>{errore}</p>}
      <button onClick={fine} disabled={!pronto} style={{ ...secondario, marginTop: 20, opacity: pronto ? 1 : 0.4 }}>{conta.i + 1 < conta.n ? "Fine, passa al prossimo" : "Fine, vedi il risultato"}</button>
      {!serie.length && <button onClick={onAvanti} style={nudo}>Salta questo esercizio</button>}
    </>
  );
}

export function TestMaxView() {
  const { setView, profile, bwLog, sessions, setProfile, setSessions, setSelectedDay, todayKeyNow } = useAppContext();
  const [t, setT] = useState(() => { const s = loadLS(CHIAVE, null); return s?.scelti && s.serie ? { ...VUOTO, ...s } : VUOTO; });
  const [scelte, setScelte] = useState({});           // { nome: usarlo per i carichi? }
  const [esci, setEsci] = useState(false);
  const up = p => setT(x => ({ ...x, ...p }));
  useEffect(() => { saveLS(CHIAVE, t.scelti.length ? t : null); }, [t]);
  useEffect(() => { window.scrollTo?.(0, 0); }, [t.passo, t.i]);

  const miei = useMemo(() => (loadLS("pb_custom_exercises", []) || []).map(e => e.name).filter(Boolean), []);
  const peso = latestBodyweight(bwLog, profile), oggi = todayKeyNow(), giorno = t.dkey || oggi;
  const corpoDi = n => (eZavorrato(n) ? peso : 0);
  const adesso = useMemo(() => Object.fromEntries(t.scelti.map(n => [n, attuale(n, { sessions, profile, bwLog, todayKey: oggi })])), [t.scelti, sessions, profile, bwLog, oggi]);
  const fuori = () => setView("feedback");
  // Subito, non nell'effetto: cambiando schermata non girerebbe, e il test già salvato
  // si ripresenterebbe la volta dopo
  const svuota = () => { saveLS(CHIAVE, null); setT(VUOTO); };
  const butta = () => { svuota(); fuori(); };

  if (t.passo === "prova" && t.scelti[t.i]) {
    const nome = t.scelti[t.i];
    return (
      <div style={{ padding: "8px 0 24px" }}>
        <Prova key={nome} nome={nome} corpo={corpoDi(nome)} serie={t.serie[nome] || []} adesso={adesso[nome]} conta={{ i: t.i, n: t.scelti.length, prima: t.scelti[t.i - 1] }}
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
      svuota(); setSelectedDay(giorno); setView("calendar");
    };
    return (
      <div style={{ padding: "8px 0 24px" }}>
        <button onClick={() => up({ passo: "prova", i: t.scelti.length - 1 })} style={{ minHeight: TAP_MIN, padding: 0, border: "none", background: "transparent", color: ui.accent, fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>‹ Torna alle serie</button>
        <h1 style={{ margin: "4px 0 16px", fontSize: 26, fontWeight: 700, letterSpacing: "-0.02em", color: ui.t1 }}>{esiti.length ? "I tuoi massimali" : "Nessuna serie segnata"}</h1>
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
                {d != null && <span style={{ color: d > 0 ? ui.accent : ui.t2 }}>{d === 0 ? " · come prima" : ` · prima ${kgTesto(r.prima.valore, r.corpo)}`}</span>}
              </div>
              {r.st.indicativa && <p style={{ ...testo, fontSize: 13, marginTop: 8, color: ARANCIO }}>Stima indicativa: con più di 6 ripetizioni è poco precisa. Resta nel diario, ma i carichi non la usano se ne hanno una migliore.</p>}
              <Tabella valore={r.st.valore} corpo={r.corpo} />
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

  return (
    <div style={{ padding: "8px 0 24px" }}>
      <Scelta scelti={t.scelti} peso={peso} sessions={sessions} miei={miei} setScelti={scelti => up({ scelti })} onEsci={fuori}
        onInizia={() => up({ passo: "prova", i: 0, dkey: Object.values(t.serie).some(s => s.length) ? giorno : oggi })} />
    </div>
  );
}
