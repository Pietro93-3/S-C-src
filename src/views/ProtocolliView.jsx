// ─── PROTOCOLLI ───────────────────────────────────────────────────────────────
// Qui i protocolli si creano, non si scelgono: sedute, esercizi e per ognuno un
// metodo della memoria (lib/metodi.js). Quattro schermate in una vista:
//
//   elenco  → quello in corso, i miei, la memoria dei metodi
//   modifica → sedute ed esercizi (si salva da solo a ogni tocco)
//   avvio   → giorni, data, massimali
//   metodo  → la tabella delle percentuali
import { useState, useEffect, useMemo, useRef } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { ui, radiusUi, tabularNums, TAP_MIN } from "../lib/tokens.js";
import { card, btnPrimary, btnGhost, inputStyle, sectionLabel, titoloPasso, sottotitoloPasso } from "../lib/stiliSetup.js";
import { METODI, metodiPer, metodoDi, compilaProtocollo, riassuntoEsercizio, pctSettimana, valoriSettimana, cambiaSettimana, cambiaBase, cisonoFerme, ferma, seguiAumento, repsSettimana, aTempo, esercizioNuovo, settimaneCambiate, testoSerie, nomeCopia, SETTIMANE_MAX } from "../lib/metodi.js";
import { getProtocollo } from "../data/protocols.js";
import { generaSlotCalendario, ordineSolito, ordineScelto } from "../lib/schedule.js";
import { progressoProtocollo, statoProtocollo, quandoUltima, settimanaCorrente, sedutaToccata } from "../lib/progressoProtocollo.js";
import { inAttesa } from "../lib/carichiInAttesa.js";
import { protocolloFinito, protocolliFatti } from "../lib/fineProtocollo.js";
import { StimaProtocollo } from "../components/StimaProtocollo.jsx";
import { PaginaFine, nomeProtocollo, periodo } from "../components/FineProtocollo.jsx";
import { AzioniProtocollo } from "../components/AzioniProtocollo.jsx";
import { oggiChiave } from "../lib/dateKeys.js";
import { nomeEn, testoEn } from "../lib/nomiEsercizi.js";
import { CreaSettimane, ModificaSettimane, AvvioSettimane, LibreriaEsercizi, ScegliCardio, DettagliCardio, DettagliCircuito, voceCircuito } from "./ProtocolloSettimane.jsx";
import { CondSwapModal } from "../components/CondSwapModal.jsx";
import { aSettimane, contaAllenamenti, eVoce, nomeVoce, riassuntoVoce } from "../lib/settimane.js";
import { CalendarioScelta } from "../components/CalendarioScelta.jsx";
import { IconTrash, IconCopy } from "../components/icons.jsx";
import { GIORNI, LIFT_NOME, it, dataIt, uid, generata, secondario, icona, Conferma, Indietro, Passo, SerieRipetizioni, AvvisoInCorso, Massimali, GiorniOccupati, giorniOccupati } from "../components/ProtocolloPezzi.jsx";

const GIORNI_PROPOSTI = { 1: ["Lun"], 2: ["Lun", "Gio"], 3: ["Lun", "Mer", "Ven"], 4: ["Lun", "Mar", "Gio", "Ven"], 5: ["Lun", "Mar", "Mer", "Gio", "Ven"], 6: GIORNI.slice(0, 6), 7: GIORNI };
const LUN = ["Lun"];
const LETTERE = "ABCDEFG";

export function ProtocolliView({ backHandlerRef }) {
  const { mieiProtocolli, salvaProtocollo, protocolState, paginaProtocolli, setPaginaProtocolli } = useAppContext();
  const [pagina, setPagina] = useState(paginaProtocolli || { id: "elenco" });
  // Chi ha aperto la sezione può chiedere una pagina, ma una volta sola
  useEffect(() => { if (paginaProtocolli) { setPagina(paginaProtocolli); setPaginaProtocolli(null); } }, [paginaProtocolli, setPaginaProtocolli]);
  const [libreria, setLibreria] = useState(null); // { sostituisci?, onConferma }: chi aspetta esercizi

  const indietro = () => {
    if (libreria) { setLibreria(null); return true; }
    if (pagina.id === "elenco") return null;
    setPagina(pagina.da || { id: "elenco" });
    return true;
  };
  // Il tasto indietro del telefono fa un passo, non esce dalla sezione.
  useEffect(() => {
    if (pagina.id === "elenco" && !libreria) { backHandlerRef.current = null; return; }
    backHandlerRef.current = indietro;
    return () => { backHandlerRef.current = null; };
  });
  useEffect(() => { try { window.scrollTo(0, 0); } catch { /* jsdom */ } }, [pagina.id]);

  const p = mieiProtocolli.find(x => x.id === pagina.pid);
  const crea = () => {
    const nuovo = { id: uid(), nome: `Protocollo ${mieiProtocolli.length + 1}`, settimane: 6, sedute: [{ nome: "Seduta A", esercizi: [] }] };
    salvaProtocollo(nuovo);
    setPagina({ id: "modifica", pid: nuovo.id });
  };

  return (
    <div style={{ padding: "12px 0 28px" }}>
      {pagina.id === "elenco" && <Elenco crea={crea} vai={setPagina} />}
      {pagina.id === "settimane" && <CreaSettimane vai={setPagina} indietro={indietro} />}
      {pagina.id === "modifica" && p && (aSettimane(p)
        ? <ModificaSettimane key={p.id} p={p} dove={pagina.dove} vai={setPagina} indietro={indietro} apriLibreria={setLibreria} />
        : <Modifica key={p.id} p={p} vai={setPagina} indietro={indietro} apriLibreria={setLibreria} />)}
      {pagina.id === "avvio" && p && (aSettimane(p) ? <AvvioSettimane p={p} daCapo={pagina.daCapo} indietro={indietro} /> : <Avvio p={p} vai={setPagina} indietro={indietro} />)}
      {pagina.id === "fine" && (pagina.run || protocolState) && <PaginaFine run={pagina.run} indietro={indietro}
        rifai={!pagina.run && mieiProtocolli.some(x => x.id === protocolState.protocolloId) ? () => setPagina({ id: "avvio", pid: protocolState.protocolloId, daCapo: protocolState.pesi || {}, da: { id: "fine" } }) : null} />}
      {pagina.id === "metodo" && <SchedaMetodo id={pagina.metodo} indietro={indietro} />}

      {libreria && p && <LibreriaEsercizi richiesta={libreria} onChiudi={() => setLibreria(null)} />}
    </div>
  );
}

// ── Elenco ───────────────────────────────────────────────────────────────────

function Elenco({ crea, vai }) {
  const { mieiProtocolli, protocolState, sessions, togliSeduteFuture, setView } = useAppContext();
  const oggi = oggiChiave();
  const [tutti, setTutti] = useState(false);
  // Quello in corso non c'è finché non è finito
  const fatti = useMemo(() => {
    const l = protocolliFatti(sessions), ora = protocolState?.protocolloId && !protocolloFinito(sessions, protocolState, oggi) ? l.filter(r => r.id === protocolState.protocolloId && r.a >= (protocolState.inizio || protocolState.startDate || "")).at(-1) : null;
    return l.filter(r => r !== ora).reverse();
  }, [sessions, protocolState, oggi]);
  // Sedute messe in calendario da protocolli che non sono quello in corso.
  const vecchie = useMemo(() => Object.keys(sessions).filter(k => k > oggi && generata(sessions[k])
    && !sedutaToccata(sessions[k]) && !(protocolState?.protocolloId && sessions[k].protocolloId === protocolState.protocolloId)), [sessions, protocolState, oggi]);

  return (
    <>
      <h1 style={{ fontSize: 26, fontWeight: 700, color: ui.t1, letterSpacing: "-0.015em", margin: "0 0 16px" }}>Protocolli</h1>
      {protocolState?.protocolloId && getProtocollo(protocolState.protocolloId) && <InCorso vai={vai} />}

      {mieiProtocolli.length > 0 && <div style={{ ...sectionLabel, marginTop: 22 }}>I miei protocolli</div>}
      {mieiProtocolli.map(p => {
        const lungo = aSettimane(p), n = lungo ? p.piano.length : p.settimane;
        const esercizi = lungo ? p.piano.reduce((t, s) => t + contaAllenamenti(s), 0) : p.sedute.reduce((t, s) => t + s.esercizi.length, 0);
        return (
          <div key={p.id} style={{ ...card, marginBottom: 10 }}>
            <div style={{ fontSize: 17, fontWeight: 650, color: ui.t1 }}>{p.nome || "Protocollo"}</div>
            <div style={{ fontSize: 13, color: ui.t2, margin: "3px 0 13px" }}>
              {n} {n === 1 ? "settimana" : "settimane"} · {lungo ? `${esercizi} ${esercizi === 1 ? "allenamento" : "allenamenti"}` : <>{p.sedute.length} {p.sedute.length === 1 ? "seduta" : "sedute"} · {esercizi} {esercizi === 1 ? "esercizio" : "esercizi"}</>}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => vai({ id: "modifica", pid: p.id })} style={{ ...secondario, flex: 1 }}>Modifica</button>
              {esercizi > 0 && protocolState?.protocolloId !== p.id && (
                <button onClick={() => vai({ id: "avvio", pid: p.id })} style={{ ...secondario, flex: 1, color: ui.accent }}>Metti in calendario</button>
              )}
            </div>
          </div>
        );
      })}
      {!mieiProtocolli.length && (
        <div style={{ ...card, fontSize: 15, color: ui.t2, lineHeight: 1.55 }}>
          Componi il tuo: scegli le sedute, gli esercizi con il loro metodo, i circuiti e il cardio. L'app calcola i carichi e mette tutto in calendario.
        </div>
      )}
      <button onClick={crea} style={btnPrimary}>Crea protocollo</button>
      <button onClick={() => vai({ id: "settimane" })} style={{ ...secondario, width: "100%", minHeight: 50, marginTop: 8 }}>Crea dalle settimane fatte</button>

      {vecchie.length > 0 && (
        <div style={{ ...card, marginTop: 22 }}>
          <div style={{ fontSize: 15, fontWeight: 600, color: ui.t1 }}>Sedute di altri protocolli in calendario</div>
          <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5, margin: "4px 0 12px" }}>
            {vecchie.length === 1 ? "Una seduta futura non svolta" : `${vecchie.length} sedute future non svolte`}. Puoi farle comunque, oppure toglierle. Quelle già svolte restano nel diario.
          </div>
          <Conferma conferma={`Toglierle tutte? Non si recuperano`} onConferma={() => togliSeduteFuture(vecchie)} stile={{ width: "100%" }}>Togli dal calendario</Conferma>
        </div>
      )}

      {fatti.length > 0 && <>
        <div style={{ ...sectionLabel, marginTop: 26 }}>Protocolli fatti</div>
        <div style={{ ...card, padding: "4px 18px" }}>
          {fatti.slice(0, tutti ? undefined : 4).map((r, i) => (
            <button key={r.id + r.inizio} onClick={() => vai({ id: "fine", run: r })}
              style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", minHeight: 58, padding: "8px 0", background: "transparent", border: "none", borderTop: i ? `1px solid ${ui.hairline}` : "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontSize: 15, fontWeight: 600, color: ui.t1 }}>{nomeProtocollo(r.id)}</span>
                <span style={{ display: "block", fontSize: 13, color: ui.t2, marginTop: 1 }}>{periodo(r)} · {r.fatte} allenamenti</span>
              </span>
              <span style={{ color: ui.t2, fontSize: 17 }}>›</span>
            </button>
          ))}
          {!tutti && fatti.length > 4 && <button onClick={() => setTutti(true)} style={{ ...btnGhost, minHeight: TAP_MIN, width: "100%", borderTop: `1px solid ${ui.hairline}` }}>Mostra tutti</button>}
        </div>
      </>}

      <div style={{ ...sectionLabel, marginTop: 26 }}>Metodi in memoria</div>
      <div style={{ ...card, padding: "4px 18px" }}>
        {METODI.filter(m => m.righe).map((m, i) => (
          <button key={m.id} onClick={() => vai({ id: "metodo", metodo: m.id })}
            style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", minHeight: 58, padding: "8px 0", background: "transparent", border: "none", borderTop: i ? `1px solid ${ui.hairline}` : "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
            <span style={{ flex: 1 }}>
              <span style={{ display: "block", fontSize: 15, fontWeight: 600, color: ui.t1 }}>{m.nome}</span>
              <span style={{ display: "block", fontSize: 13, color: ui.t2, marginTop: 1 }}>{m.breve}</span>
            </span>
            <span style={{ color: ui.t2, fontSize: 17 }}>›</span>
          </button>
        ))}
      </div>
      <button onClick={() => setView("testmax")} style={{ ...secondario, width: "100%" }}>Test dei massimali</button>
    </>
  );
}

function InCorso({ vai }) {
  const { protocolState: st, sessions, sospendiProtocollo, riprendiProtocollo, cancellaProtocollo, setView } = useAppContext();
  const p = getProtocollo(st.protocolloId);
  const settimane = p.settimane * (st.giri || 1);
  const dal = st.inizio || st.startDate || "";
  const av = progressoProtocollo(sessions, { appartiene: (s, k) => s?.protocolloId === st.protocolloId && k >= dal, startDate: st.startDate, tot: settimane });
  const finito = protocolloFinito(sessions, st, oggiChiave());
  const prima = st.carichi && inAttesa(sessions, st) ? Object.keys(sessions).filter(k => k >= dal && sessions[k]?.protocolloId === st.protocolloId).sort()[0] : null;
  const stato = finito ? { id: "completo", label: "Finito", colore: ui.green } : statoProtocollo({ sospeso: st.sospeso, ultima: av.ultima, pct: av.pct });
  return (
    <div style={card}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "baseline" }}>
        <span style={{ fontSize: 13, color: ui.t2 }}>Protocollo in corso</span>
        <span style={{ fontSize: 13, fontWeight: 600, color: stato.id === "fermo" ? ui.t2 : stato.colore }}>{stato.label}</span>
      </div>
      <div style={{ fontSize: 20, fontWeight: 700, color: ui.t1, margin: "4px 0 2px", letterSpacing: "-0.02em" }}>{p.nome}</div>
      <div style={{ fontSize: 13, color: ui.t2 }}>Settimana {Math.min(settimanaCorrente(sessions, st), settimane)} di {settimane}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "14px 0 5px" }}>
        <div style={{ flex: 1, height: 6, background: ui.inset, borderRadius: 3, overflow: "hidden" }}><div style={{ width: `${av.pct}%`, height: "100%", background: stato.colore }} /></div>
        <span style={{ fontSize: 13, fontWeight: 700, color: ui.t1, ...tabularNums }}>{av.pct}%</span>
      </div>
      {prima > oggiChiave() && <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5, marginTop: 6 }}>Comincia {dataIt(prima)}. Se intanto i massimali salgono, i kg si alzano da soli.</div>}
      {av.fonte === "sedute" && <div style={{ fontSize: 13, color: ui.t2 }}>{av.fatte} {av.fatte === 1 ? "seduta" : "sedute"} su {av.pianificate}{av.ultima ? ` · ultima ${quandoUltima(av.ultima)}` : ""}</div>}
      <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
        {finito ? <button onClick={() => vai({ id: "fine" })} style={{ ...secondario, flex: 1, color: ui.accent }}>Com'è andato</button> : st.sospeso
          ? p.giorni.length > 0 && <button onClick={riprendiProtocollo} style={{ ...secondario, flex: 1, color: ui.accent }}>Riprendi</button>
          : <><button onClick={() => setView("calendar")} style={{ ...secondario, flex: 1 }}>Vai al diario</button>
              <button onClick={sospendiProtocollo} style={{ ...secondario, flex: 1 }}>Metti in pausa</button></>}
        <Conferma conferma="Tolgo le sedute future?" onConferma={cancellaProtocollo} stile={{ flex: "1 1 100%" }}>Termina</Conferma>
      </div>
    </div>
  );
}

// ── Modifica ─────────────────────────────────────────────────────────────────

function Modifica({ p, vai, indietro, apriLibreria }) {
  const { salvaProtocollo, eliminaProtocollo, protocolState } = useAppContext();
  const [nuova, setNuova] = useState(null); // la seduta appena duplicata: ci si va sopra
  const [tolte, setTolte] = useState(0); // nella chiave: tolta una seduta, le altre non ne ereditano le caselle aperte
  const set = patch => salvaProtocollo({ ...p, ...patch });
  const libera = [..."ABCDEFG"].filter(l => !p.sedute.some(s => s.nome === `Seduta ${l}`)), lettera = libera.includes("ABCDEFG"[p.sedute.length]) ? "ABCDEFG"[p.sedute.length] : libera[0];
  const setSeduta = (i, patch) => set({ sedute: p.sedute.map((s, k) => (k === i ? { ...s, ...patch } : s)) });
  const pronto = p.sedute.some(s => s.esercizi.length);
  const attivo = protocolState?.protocolloId === p.id;
  // I giorni servono già qui, o le serie a settimana non si possono contare. In corso sono quelli
  // con cui è partito: si cambia solo l'ordine.
  const piene = p.sedute.filter(s => s.esercizi.length);
  const giorni = (attivo && protocolState.giorni) || p.calendario?.giorni || GIORNI_PROPOSTI[piene.length] || LUN;
  const ordine = attivo && p.calendario?.giorni?.length !== giorni.length ? protocolState.ordine || null : ordineScelto(p, giorni.length);
  // La copia va in fondo: le lettere A, B, C seguono il posto
  const duplica = s => {
    set({ sedute: [...p.sedute, { ...JSON.parse(JSON.stringify(s)), nome: /^Seduta [A-G]$/.test(s.nome) ? `Seduta ${lettera}` : nomeCopia(s.nome, p.sedute.map(x => x.nome), 30) }] });
    setNuova(p.sedute.length);
  };
  const setCalendario = (g, o) => set({ calendario: { giorni: g, ordine: o, n: piene.length } });

  return (
    <>
      <Indietro onClick={indietro} />
      <input value={p.nome} maxLength={40} onChange={e => set({ nome: e.target.value })} aria-label="Nome del protocollo"
        style={{ ...inputStyle, width: "100%", boxSizing: "border-box", fontSize: 20, fontWeight: 700, margin: "6px 0 12px" }} />
      <AvvisoInCorso p={p} />
      <div style={{ ...card, display: "flex", alignItems: "center", padding: "10px 18px" }}>
        <span style={{ flex: 1, fontSize: 15, color: ui.t1 }}>Durata</span>
        <Passo v={p.settimane} min={1} max={SETTIMANE_MAX} onCambia={n => set({ settimane: n })} testo={`${p.settimane} sett.`} nome="settimane" />
      </div>

      {p.sedute.map((s, i) => (
        <Seduta key={`${tolte}-${i}`} s={s} appenaFatta={nuova === i} settimane={p.settimane} onCambia={patch => setSeduta(i, patch)} apriLibreria={apriLibreria} onDuplica={p.sedute.length < 7 && s.esercizi.length ? () => duplica(s) : null}
          vediMetodo={m => vai({ id: "metodo", metodo: m, da: { id: "modifica", pid: p.id } })}
          onTogli={p.sedute.length > 1 ? () => { setTolte(tolte + 1); setNuova(null); set({ sedute: p.sedute.filter((_, k) => k !== i) }); } : null} />
      ))}
      {p.sedute.length < 7 && (
        <button onClick={() => set({ sedute: [...p.sedute, { nome: `Seduta ${lettera}`, esercizi: [] }] })} style={{ ...secondario, width: "100%", marginBottom: 10 }}>+ Aggiungi seduta</button>
      )}
      {pronto && <>
        <div style={{ ...sectionLabel, marginTop: 16 }}>{attivo ? "Ordine delle sedute" : "In che giorni ti alleni"}</div>
        <GiorniEOrdine giorni={giorni} ordine={ordine} sedute={piene} settimane={p.settimane} onCambia={setCalendario} bloccati={attivo} dal={attivo ? protocolState.inizio || protocolState.startDate : null} />
        <StimaProtocollo p={p} giorni={giorni} ordine={ordine} nota={`con ${giorni.length === 1 ? "un allenamento" : `${giorni.length} allenamenti`} a settimana`} />
      </>}
      {!attivo && (
        <button disabled={!pronto} onClick={() => vai({ id: "avvio", pid: p.id, da: { id: "modifica", pid: p.id } })}
          style={{ ...btnPrimary, ...(pronto ? {} : { background: ui.card2, color: ui.t2, cursor: "default" }) }}>
          {pronto ? "Metti in calendario" : "Aggiungi almeno una cosa"}
        </button>
      )}
      {pronto && <AzioniProtocollo p={p} vai={vai} />}
      <Conferma conferma={attivo ? "Elimino anche le sedute future?" : "Elimino il protocollo?"} stile={{ width: "100%", marginTop: 12, background: "transparent" }}
        onConferma={() => { vai({ id: "elenco" }); eliminaProtocollo(p.id); }}>Elimina protocollo</Conferma>
    </>
  );
}

function Seduta({ s, settimane, onCambia, apriLibreria, onDuplica, onTogli, vediMetodo, appenaFatta }) {
  const { sessions } = useAppContext();
  const qui = useRef(null);
  useEffect(() => { if (appenaFatta) qui.current?.scrollIntoView?.({ behavior: "smooth", block: "center" }); }, [appenaFatta]);
  const onAggiungi = () => apriLibreria({ onConferma: nomi => onCambia({ esercizi: [...s.esercizi, ...nomi.map(esercizioNuovo)] }) });
  // Restano serie, ripetizioni, percentuali e settimane; il metodo solo se vale anche per quello nuovo
  const sostituisci = i => apriLibreria({ sostituisci: true, onConferma: ([nome]) => {
    if (!nome) return;
    const e = s.esercizi[i], n = { ...e, nome, ...(metodiPer(nome).some(m => m.id === e.metodo) ? {} : { metodo: "libero" }) };
    // Fra ripetizioni e secondi i numeri non vogliono dire la stessa cosa
    setEs(i, aTempo(n) === aTempo(e) ? n : { ...n, reps: esercizioNuovo(nome).reps, piuReps: undefined, ...(e.perSett ? seguiAumento(e, "reps") : {}) });
  } });
  const [aperto, setAperto] = useState(null);
  const [scegli, setScegli] = useState(null); // "cardio", "circuito", o il posto del circuito da cambiare
  const metti = v => { onCambia({ esercizi: [...s.esercizi, v] }); setAperto(s.esercizi.length); setScegli(null); };
  const setVoce = (i, v) => onCambia({ esercizi: s.esercizi.map((e, k) => (k === i ? v : e)) });
  const setEs = (i, patch) => onCambia({ esercizi: s.esercizi.map((e, k) => (k === i ? { ...e, ...patch } : e)) });
  const sposta = (i, d) => {
    const l = [...s.esercizi]; [l[i], l[i + d]] = [l[i + d], l[i]];
    onCambia({ esercizi: l }); setAperto(i + d);
  };
  return (
    <div ref={qui} style={{ ...card, padding: "10px 18px 16px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
        <input value={s.nome} maxLength={30} onChange={e => onCambia({ nome: e.target.value })} aria-label="Nome della seduta"
          style={{ ...inputStyle, flex: 1, minWidth: 0, background: "transparent", padding: "10px 0", fontSize: 17, fontWeight: 650 }} />
        {onDuplica && <button aria-label={`Duplica ${s.nome}`} onClick={onDuplica} style={{ ...icona, display: "inline-flex", alignItems: "center", justifyContent: "center" }}><IconCopy size={17} color={ui.t2} /></button>}
        {onTogli && <Conferma conferma="Tolgo?" onConferma={onTogli} stile={{ background: "transparent", padding: 0, minWidth: TAP_MIN }}><span aria-label={`Togli ${s.nome}`}><IconTrash size={17} color={ui.t2} /></span></Conferma>}
      </div>
      {s.esercizi.map((e, i) => {
        const on = aperto === i;
        const voce = eVoce(e), metodi = voce ? [] : metodiPer(e.nome);
        return (
          <div key={i} style={{ borderTop: `1px solid ${ui.hairline}` }}>
            <button onClick={() => setAperto(on ? null : i)} aria-expanded={on}
              style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", minHeight: 56, padding: "6px 0", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontSize: 15, color: ui.t1 }}>{voce ? testoEn(nomeVoce(e)) : nomeEn(e.nome)}</span>
                <span style={{ display: "block", fontSize: 13, color: voce || e.metodo === "libero" ? ui.t2 : ui.accent, marginTop: 1 }}>{voce ? `${riassuntoVoce(e)}${e.piuMin ? ` · +${e.piuMin} min a settimana` : ""}` : riassuntoEsercizio(e)}{e.ss && i < s.esercizi.length - 1 ? " · superset col prossimo" : ""}</span>
              </span>
              <span style={{ color: ui.t2, fontSize: 17, transform: on ? "rotate(90deg)" : "none" }}>›</span>
            </button>
            {on && (
              <div style={{ paddingBottom: 14 }}>
                {e.t === "cardio" && <DettagliCardio v={e} settimane={settimane} set={v => setVoce(i, v)} />}
                {e.t === "circ" && <DettagliCircuito v={e} settimane={settimane} sessions={sessions} set={v => setVoce(i, v)} onCircuito={() => setScegli(i)} />}
                {!voce && <><div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 12 }}>
                  {metodi.map(m => {
                    const sel = m.id === e.metodo;
                    return <button key={m.id} aria-pressed={sel} onClick={() => setEs(i, { metodo: m.id })}
                      style={{ minHeight: 40, padding: "0 13px", borderRadius: radiusUi.pill, border: "none", background: sel ? ui.accent : ui.card2, color: sel ? "#1a1a00" : ui.t1, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>{m.nome}</button>;
                  })}
                </div>
                <Parametri e={e} settimane={settimane} set={patch => setEs(i, patch)} vediMetodo={vediMetodo} />
                <button onClick={() => sostituisci(i)} style={{ ...btnGhost, display: "block", color: ui.accent, padding: 0, minHeight: TAP_MIN }}>Cambia esercizio</button></>}
                {i < s.esercizi.length - 1 && (
                  <label style={{ display: "flex", alignItems: "center", minHeight: 50, fontSize: 15, color: ui.t2, cursor: "pointer" }}><span style={{ flex: 1 }}>In superset col prossimo</span>
                    <input type="checkbox" checked={!!e.ss} onChange={x => setEs(i, { ss: x.target.checked || undefined })} style={{ width: 22, height: 22, margin: 0, accentColor: ui.accent }} /></label>
                )}
                <div style={{ display: "flex", alignItems: "center", marginTop: 8 }}>
                  <button aria-label="Sposta su" disabled={i === 0} onClick={() => sposta(i, -1)} style={{ ...icona, opacity: i ? 1 : 0.3 }}>↑</button>
                  <button aria-label="Sposta giù" disabled={i === s.esercizi.length - 1} onClick={() => sposta(i, 1)} style={{ ...icona, opacity: i < s.esercizi.length - 1 ? 1 : 0.3 }}>↓</button>
                  <button onClick={() => { setAperto(null); onCambia({ esercizi: s.esercizi.filter((_, k) => k !== i) }); }} style={{ ...secondario, marginLeft: "auto", background: "transparent", color: ui.red }}>{voce ? "Togli" : "Togli esercizio"}</button>
                </div>
              </div>
            )}
          </div>
        );
      })}
      <div style={{ fontSize: 13, color: ui.t2, margin: "12px 0 6px" }}>Aggiungi</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 }}>
        {[["Esercizi", onAggiungi], ["Circuito", () => setScegli("circuito")], ["Cardio", () => setScegli("cardio")]].map(([n, fai]) => (
          <button key={n} aria-label={`${n}: aggiungi a ${s.nome}`} onClick={fai} style={{ ...secondario, padding: "0 4px", fontSize: 13 }}>{n}</button>
        ))}
      </div>
      {scegli === "cardio" && <ScegliCardio onScelto={metti} onClose={() => setScegli(null)} />}
      {scegli != null && scegli !== "cardio" && (
        <CondSwapModal titolo="Scegli il circuito" currentId={s.esercizi[scegli]?.id || s.esercizi[scegli]?.mio?.id || null} onClose={() => setScegli(null)}
          onPick={x => { if (scegli === "circuito") metti(voceCircuito(x)); else { setVoce(scegli, voceCircuito(x)); setScegli(null); } }} />
      )}
    </div>
  );
}

function Parametri({ e, settimane, set, vediMetodo }) {
  const m = metodoDi(e.metodo), pct = e.metodo === "pct", tempo = aTempo(e);
  const riga = { display: "flex", alignItems: "center", minHeight: 50, fontSize: 15, color: ui.t2 };
  if (m.righe) {
    return (
      <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5 }}>
        {m.breve}. {m.base}.
        {m.durata && m.durata < settimane ? ` Dura ${m.durata} settimane, poi ricomincia.` : ""}
        {m.durata && m.durata > settimane ? ` Ne dura ${m.durata}: con ${settimane} ti fermi prima.` : ""}
        <button onClick={() => vediMetodo(m.id)} style={{ ...btnGhost, display: "block", color: ui.accent, padding: 0, minHeight: TAP_MIN }}>Vedi la tabella</button>
      </div>
    );
  }
  return (
    <>
      <SerieRipetizioni e={e} set={patch => set("reps" in patch ? cambiaBase(e, patch) : patch)} tempo={tempo} />
      {!pct && settimane > 1 && <div style={riga}><span style={{ flex: 1 }}>Aumento a settimana</span><Passo v={e.piuReps || 0} min={0} max={tempo ? 30 : 10} passo={tempo ? 5 : 1} onCambia={n => set(cambiaBase(e, { piuReps: n || undefined }))} testo={e.piuReps ? `+${e.piuReps} ${tempo ? "sec" : "rip."}` : "no"} nome="aumento" /></div>}
      {pct && <>
        <div style={riga}><span style={{ flex: 1 }}>Prima settimana</span><Passo v={e.pct} min={30} max={100} passo={2.5} onCambia={pct => set(cambiaBase(e, { pct }))} testo={`${it(e.pct)}%`} nome="percentuale" /></div>
        <div style={riga}><span style={{ flex: 1 }}>Aumento a settimana</span><Passo v={e.passo} min={0} max={10} passo={0.5} onCambia={passo => set(cambiaBase(e, { passo }))} testo={`+${it(e.passo)}`} nome="aumento" /></div>
      </>}
      {settimane > 1 && <PerSettimana e={e} settimane={settimane} set={set} />}
    </>
  );
}

// Serie, ripetizioni, percentuale e recupero diversi da una settimana all'altra
function PerSettimana({ e, settimane, set }) {
  const [vista, setVista] = useState(settimaneCambiate(e, settimane) > 0);
  const [aperta, setAperta] = useState(null);
  const pct = e.metodo === "pct", tempo = aTempo(e);
  // Quello che sale da solo di settimana in settimana, se c'è
  const sale = pct ? "pct" : Number(e.piuReps) ? "reps" : null;
  const salita = sale && Array.from({ length: settimane }, (_, w) => (pct ? `${it(pctSettimana(e, w))}%` : repsSettimana(e, w))).join(" → ") + (tempo ? " sec" : "");
  const scritto = v => `${testoSerie(v)}×${v.reps}${tempo ? " sec" : ""}${pct ? ` @${it(v.pct)}%` : ""}${v.rec ? ` · ${v.rec}` : ""}`;
  // null in fondo non serve a niente, e senza nessuna cambiata il campo sparisce
  const salva = f => {
    const l = Array.from({ length: Math.max(settimane, e.perSett?.length || 0) }, (_, w) => f(w, e.perSett?.[w] || null));
    set({ perSett: l.some(Boolean) ? l : undefined });
  };
  if (!vista) return <>
    {sale && <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5 }}>{salita}</div>}
    <button onClick={() => setVista(true)} style={{ ...btnGhost, display: "block", color: ui.accent, padding: 0, minHeight: TAP_MIN }}>Cambia settimana per settimana</button>
  </>;
  return (
    <div style={{ borderTop: `1px solid ${ui.hairline}`, marginTop: 8 }}>
      {sale && cisonoFerme(e, settimane, sale) && <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5, padding: "10px 0 4px" }}>
        Alcune settimane hanno {pct ? "una percentuale loro, che non segue" : `${tempo ? "secondi" : "ripetizioni"} loro, che non seguono`} l'aumento.
        <button onClick={() => set(seguiAumento(e, sale))} style={{ ...btnGhost, display: "block", color: ui.accent, padding: 0, minHeight: TAP_MIN, textAlign: "left" }}>Fai salire: {salita}</button>
      </div>}
      {Array.from({ length: settimane }, (_, w) => {
        const v = valoriSettimana(e, w), sua = !!e.perSett?.[w], on = aperta === w, dopo = settimane - 1 - w;
        const cambia = patch => salva((k, x) => (k === w ? cambiaSettimana(e, w, patch) : x)), segue = sale && !ferma(e, w, sale);
        return (
          <div key={w} style={{ borderTop: w ? `1px solid ${ui.hairline}` : "none" }}>
            <button onClick={() => setAperta(on ? null : w)} aria-expanded={on} aria-label={`Settimana ${w + 1}: ${scritto(v)}`}
              style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", minHeight: 46, padding: "4px 0", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left", fontSize: 13 }}>
              <span style={{ width: 50, flexShrink: 0, color: ui.t2 }}>Sett. {w + 1}</span>
              <span style={{ flex: 1, minWidth: 0, color: sua ? ui.accent : ui.t1, fontWeight: sua ? 650 : 400, ...tabularNums }}>{scritto(v)}</span>
              <span style={{ color: ui.t2, fontSize: 17, transform: on ? "rotate(90deg)" : "none" }}>›</span>
            </button>
            {on && (
              <div style={{ paddingBottom: 8 }}>
                <SerieRipetizioni e={v} set={cambia} breve tempo={tempo} />
                {pct && <div style={{ display: "flex", alignItems: "center", minHeight: 50, fontSize: 15, color: ui.t2 }}><span style={{ flex: 1 }}>Del massimale</span><Passo v={v.pct} min={30} max={100} passo={2.5} onCambia={x => cambia({ pct: x })} testo={`${it(v.pct)}%`} nome={`percentuale settimana ${w + 1}`} /></div>}
                {sua && <div style={{ display: "flex", flexWrap: "wrap", gap: "0 18px" }}>
                  {dopo > 0 && <button onClick={() => salva((k, x) => (k > w ? cambiaSettimana(e, k, { ...v, pct: ferma(e, w, "pct") ? v.pct : x?.pct, reps: sale === "reps" && segue ? x?.reps : ferma(e, w, "reps") ? v.reps : null }) : x))} style={{ ...btnGhost, color: ui.accent, padding: 0, minHeight: TAP_MIN }}>{segue ? "Stesse serie nelle settimane dopo" : "Uguale nelle settimane dopo"}</button>}
                  <button onClick={() => { salva((k, x) => (k === w ? null : x)); setAperta(null); }} style={{ ...btnGhost, padding: 0, minHeight: TAP_MIN }}>Rimetti com'era</button>
                </div>}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Avvio ────────────────────────────────────────────────────────────────────

function Avvio({ p, vai, indietro }) {
  const { sessions, salvaProtocollo, pianificaProtocollo, protocolState, cancellaProtocollo, setView, setSelectedDay } = useAppContext();
  const compilato = useMemo(() => compilaProtocollo(p), [p]);
  const oggi = oggiChiave();
  const [giorni, setGiorni] = useState(p.calendario?.giorni || GIORNI_PROPOSTI[compilato.giorni.length] || ["Lun"]);
  // null = girano da sole; altrimenti quello scelto a mano
  const [ordine, setOrdine] = useState(ordineScelto(p, p.calendario?.giorni?.length));
  const [dal, setDal] = useState(oggi);
  const [calendario, setCalendario] = useState(false);
  const [sostituisci, setSostituisci] = useState(true);

  const slot = useMemo(() => generaSlotCalendario({ protocollo: compilato, giorni, dataDal: dal, ordine }), [compilato, giorni, dal, ordine]);
  const { occupati, sostituibili } = giorniOccupati(slot, sessions, p.id);
  const fissi = occupati.length - sostituibili.length;
  const nuove = slot.length - fissi - (sostituisci ? 0 : sostituibili.length);

  // Le alzate su cui il protocollo calcola percentuali, col carico che userà.
  const alzate = [...new Map(compilato.giorni.flatMap(g => g.esercizi).filter(e => e.tipo !== "standard" && e.lift)
    .map(e => (e.lift === "frontSquat" && e.metodo !== "pct" ? ["squat", "Squat"] : [e.lift, LIFT_NOME[e.lift] || nomeEn(e.nome)]))).entries()];

  const avvia = () => {
    if (protocolState && protocolState.protocolloId !== p.id && !protocolState.sospeso) cancellaProtocollo();
    pianificaProtocollo(compilato, giorni, dal, 0, 0, { sostituisci, ordine });
    salvaProtocollo({ ...p, calendario: { giorni, ordine, n: compilato.giorni.length } });
    if (slot[0]) setSelectedDay(slot[0].date);
    setView("calendar");
  };
  const altro = protocolState?.protocolloId && protocolState.protocolloId !== p.id ? getProtocollo(protocolState.protocolloId) : null;

  return (
    <>
      <Indietro onClick={indietro}>{p.nome || "Protocollo"}</Indietro>
      <div style={{ ...titoloPasso, marginTop: 6 }}>Metti in calendario</div>
      <div style={sottotitoloPasso}>{compilato.settimane} settimane, {compilato.giorni.length} {compilato.giorni.length === 1 ? "seduta" : "sedute diverse"}.</div>

      <div style={sectionLabel}>In che giorni ti alleni</div>
      <GiorniEOrdine giorni={giorni} ordine={ordine} sedute={compilato.giorni} settimane={compilato.settimane} onCambia={(g, o) => { setGiorni(g); setOrdine(o); }} dal={dal} />

      <div style={sectionLabel}>Da quando</div>
      <button onClick={() => setCalendario(true)} style={{ ...secondario, width: "100%", textAlign: "left", marginBottom: 20 }}>{dal === oggi ? "Oggi" : dataIt(dal)}</button>
      {calendario && <CalendarioScelta dkey={dal} oggiKey={oggi} registrati={{}} onChiudi={() => setCalendario(false)} onScegli={k => { setDal(k < oggi ? oggi : k); setCalendario(false); }} />}

      {giorni.length > 0 && <StimaProtocollo p={p} giorni={giorni} ordine={ordine} nota="con questi giorni" />}
      <Massimali alzate={alzate} dopo={dal > oggi} />
      <GiorniOccupati occupati={occupati.length} sostituibili={sostituibili.length} sostituisci={sostituisci} onCambia={setSostituisci} />
      {altro && !protocolState.sospeso && <div style={{ fontSize: 13, color: ui.orange, lineHeight: 1.5, marginBottom: 10 }}>«{altro.nome}» è in corso: avviando questo si chiude, e le sue sedute future escono dal calendario.</div>}

      <button disabled={!giorni.length} onClick={avvia} style={{ ...btnPrimary, ...(giorni.length ? {} : { background: ui.card2, color: ui.t2 }) }}>
        {giorni.length ? `Avvia: ${nuove} ${nuove === 1 ? "seduta" : "sedute"}` : "Scegli i giorni"}
      </button>
    </>
  );
}

// I giorni della settimana e, con più sedute, chi tocca quando. `dal`: da quando parte;
// a metà settimana il primo allenamento non è il primo giorno scelto, e le colonne cominciano da lì.
function GiorniEOrdine({ giorni, ordine, sedute, settimane, onCambia, dal = null, bloccati = false }) {
  const daLi = dal ? (new Date(dal + "T12:00:00").getDay() + 6) % 7 : 0, primo = Math.max(0, giorni.findIndex(g => GIORNI.indexOf(g) >= daLi));
  const inFila = [...giorni.slice(primo), ...giorni.slice(0, primo)];
  const tocca = g => onCambia(GIORNI.filter(x => (x === g ? !giorni.includes(g) : giorni.includes(x))), null);
  return (
    <>
      {!bloccati && <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6, marginBottom: 8 }}>
        {GIORNI.map(g => {
          const sel = giorni.includes(g);
          return <button key={g} aria-pressed={sel} onClick={() => tocca(g)}
            style={{ height: 48, border: "none", borderRadius: 12, background: sel ? ui.accent : ui.card, color: sel ? "#1a1a00" : ui.t1, fontSize: 13, fontWeight: 650, cursor: "pointer", fontFamily: "inherit", padding: 0 }}>{g}</button>;
        })}
      </div>}
      <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5, marginBottom: sedute.length > 1 && giorni.length ? 10 : 20 }}>
        {!giorni.length ? "Scegli almeno un giorno." : sedute.length > 1 ? `Tocca una lettera per cambiare seduta.${bloccati ? " I giorni si cambiano rimettendolo in calendario." : ""}`
          : bloccati ? `${giorni.join(", ")}. I giorni si cambiano rimettendolo in calendario.` : "La stessa seduta ogni volta."}
      </div>
      {giorni.length > 0 && sedute.length > 1 && <Ordine giorni={inFila} sedute={sedute} settimane={settimane} ordine={ordine} onCambia={o => onCambia(giorni, o)} />}
    </>
  );
}

// Una riga per settimana, una lettera per allenamento: ABA, BAB… Finite le righe si ricomincia.
function Ordine({ giorni, sedute, settimane, ordine, onCambia }) {
  const d = giorni.length, tutto = ordine || ordineSolito(sedute.length, d);
  const giro = tutto.slice(0, settimane * d), righe = giro.length / d;
  const cambia = i => onCambia(giro.map((x, k) => (k === i ? (x + 1) % sedute.length : x)));
  const testo = { background: "transparent", border: "none", minHeight: TAP_MIN, padding: 0, color: ui.accent, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" };
  const conNome = sedute.map((s, i) => [LETTERE[i], s.nome]).filter(([l, n]) => n && n !== `Seduta ${l}`);
  return (
    <div style={{ ...card, padding: "14px 18px 8px", marginBottom: 20 }}>
      <div style={{ display: "grid", gridTemplateColumns: `44px repeat(${d}, 1fr)`, gap: 6, alignItems: "center" }}>
        <span />{giorni.map(g => <span key={g} style={{ fontSize: 13, color: ui.t2, textAlign: "center" }}>{g}</span>)}
        {giro.map((x, i) => [
          i % d === 0 && <span key={`s${i}`} style={{ fontSize: 13, color: ui.t2 }}>Sett. {i / d + 1}</span>,
          <button key={i} onClick={() => cambia(i)} aria-label={`Settimana ${Math.floor(i / d) + 1}, ${giorni[i % d]}: seduta ${LETTERE[x]}`}
            style={{ height: TAP_MIN, minWidth: 0, padding: 0, border: "none", borderRadius: 12, background: ui.card2, color: ui.t1, fontSize: 17, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>{LETTERE[x]}</button>,
        ])}
      </div>
      {conNome.length > 0 && <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5, marginTop: 10, overflowWrap: "anywhere" }}>{conNome.map(([l, n]) => `${l} = ${n}`).join(" · ")}</div>}
      {settimane > righe && <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5, marginTop: 10 }}>{righe === 1 ? "Ogni settimana uguale." : `Dalla settimana ${righe + 1} si ricomincia dalla prima.`}</div>}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0 18px" }}>
        {righe < settimane && <button onClick={() => onCambia([...giro, ...giro.slice(-d)])} style={testo}>+ Settimana</button>}
        {ordine && righe > 1 && <button onClick={() => onCambia(giro.slice(0, -d))} style={testo}>Togli l'ultima</button>}
        {ordine && <button onClick={() => onCambia(null)} style={{ ...testo, color: ui.t2 }}>Rimetti in ordine</button>}
      </div>
    </div>
  );
}

// ── Tabella di un metodo ─────────────────────────────────────────────────────

function SchedaMetodo({ id, indietro }) {
  const m = metodoDi(id);
  return (
    <>
      <Indietro onClick={indietro}>Indietro</Indietro>
      <div style={{ ...titoloPasso, marginTop: 6 }}>{m.nome}</div>
      <div style={sottotitoloPasso}>{m.breve}.</div>
      <div style={{ ...card, padding: "6px 0", overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
        <table style={{ borderCollapse: "collapse", width: "100%", ...tabularNums }}>
          <thead><tr>
            <th style={{ position: "sticky", left: 0, background: ui.card }} />
            {m.intestazioni.map(h => <th key={h} scope="col" style={{ padding: "10px 10px", fontSize: 13, fontWeight: 500, color: ui.t2, whiteSpace: "nowrap" }}>{h}</th>)}
          </tr></thead>
          <tbody>{m.righe.map(r => (
            <tr key={r.etichetta}>
              <th scope="row" style={{ position: "sticky", left: 0, background: ui.card, textAlign: "left", padding: "12px 10px 12px 18px", fontSize: 13, fontWeight: 600, color: ui.accent, whiteSpace: "nowrap", borderTop: `1px solid ${ui.hairline}` }}>{r.etichetta}</th>
              {r.celle.map((c, i) => <td key={i} style={{ padding: "12px 10px", fontSize: 15, color: ui.t1, textAlign: "center", whiteSpace: "nowrap", borderTop: `1px solid ${ui.hairline}` }}>{c}</td>)}
            </tr>
          ))}</tbody>
        </table>
      </div>
      <div style={{ fontSize: 15, color: ui.t2, lineHeight: 1.6 }}>
        <p style={{ margin: "0 0 8px" }}>{m.base}.</p>
        <p style={{ margin: "0 0 8px" }}>Recupero {m.recupero}.</p>
        {m.nota && <p style={{ margin: "0 0 8px" }}>{m.nota}</p>}
        {m.lifts && <p style={{ margin: 0 }}>Vale per: {m.lifts.map(l => (l === "frontSquat" ? "Front squat" : LIFT_NOME[l])).join(", ")}.</p>}
      </div>
    </>
  );
}
