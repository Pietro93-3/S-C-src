// ─── PROTOCOLLI ───────────────────────────────────────────────────────────────
// Qui i protocolli si creano, non si scelgono: sedute, esercizi e per ognuno un
// metodo della memoria (lib/metodi.js). Quattro schermate in una vista:
//
//   elenco  → quello in corso, i miei, la memoria dei metodi
//   modifica → sedute ed esercizi (si salva da solo a ogni tocco)
//   avvio   → giorni, data, massimali
//   metodo  → la tabella delle percentuali
import { CampoNumero } from "../components/CampoNumero.jsx";
import { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { useAppContext } from "../store/AppContext.jsx";
import { ui, radiusUi, tabularNums, TAP_MIN } from "../lib/tokens.js";
import { card, btnPrimary, btnGhost, inputStyle, sectionLabel, titoloPasso, sottotitoloPasso } from "../lib/stiliSetup.js";
import { METODI, metodiPer, metodoDi, compilaProtocollo, riassuntoEsercizio, pctSettimana, ESERCIZIO_VUOTO, SETTIMANE_MAX } from "../lib/metodi.js";
import { getProtocollo } from "../data/protocols.js";
import { generaSlotCalendario } from "../lib/schedule.js";
import { riferimentiTutti } from "../lib/carichiRiferimento.js";
import { progressoProtocollo, statoProtocollo, quandoUltima, settimanaCorrente, sedutaToccata } from "../lib/progressoProtocollo.js";
import { oggiChiave } from "../lib/dateKeys.js";
import { nomeEn } from "../lib/nomiEsercizi.js";
import { ExercisesView } from "./ExercisesView.jsx";
import { CalendarioScelta } from "../components/CalendarioScelta.jsx";
import { IconTrash, IconPlus } from "../components/icons.jsx";

const GIORNI = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"];
const GIORNI_PROPOSTI = { 1: ["Lun"], 2: ["Lun", "Gio"], 3: ["Lun", "Mer", "Ven"], 4: ["Lun", "Mar", "Gio", "Ven"], 5: ["Lun", "Mar", "Mer", "Gio", "Ven"], 6: GIORNI.slice(0, 6), 7: GIORNI };
const LIFT_NOME = { squat: "Squat", bench: "Bench press", dead: "Deadlift", military: "Military press", pullupZav: "Weighted pull-up", dipZav: "Weighted dip" };
const CAMPO = { squat: "squat1rm", bench: "bench1rm", dead: "dead1rm", military: "military1rm" };
const it = n => String(n).replace(".", ",");
const dataIt = k => new Date(k + "T00:00:00").toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" });
const uid = () => `mio_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const generata = s => !!(s?.fromProtocol || s?.fromHybrid || s?.tipoHybrid);

const secondario = { minHeight: TAP_MIN, background: ui.card2, color: ui.t1, border: "none", borderRadius: 12, padding: "0 14px", fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" };
const icona = { width: TAP_MIN, height: TAP_MIN, display: "inline-flex", alignItems: "center", justifyContent: "center", background: "transparent", border: "none", color: ui.t2, cursor: "pointer", fontFamily: "inherit", fontSize: 17, flexShrink: 0 };

// Un'azione che non si annulla chiede un secondo tocco, nello stesso posto.
function Conferma({ children, conferma, onConferma, stile }) {
  const [chiede, setChiede] = useState(false);
  return (
    <button onClick={() => { if (chiede) { setChiede(false); onConferma(); } else setChiede(true); }} onBlur={() => setChiede(false)}
      style={{ ...secondario, color: ui.red, ...(chiede ? { background: "rgba(240,98,90,0.14)" } : {}), ...stile }}>
      {chiede ? conferma : children}
    </button>
  );
}

function Indietro({ onClick, children = "Protocolli" }) {
  return <button onClick={onClick} style={{ ...btnGhost, minHeight: TAP_MIN, padding: 0 }}>‹ {children}</button>;
}

export function ProtocolliView({ backHandlerRef }) {
  const { mieiProtocolli, salvaProtocollo } = useAppContext();
  const [pagina, setPagina] = useState({ id: "elenco" });
  const [libreria, setLibreria] = useState(null); // indice della seduta che aspetta esercizi

  const indietro = () => {
    if (libreria != null) { setLibreria(null); return true; }
    if (pagina.id === "elenco") return null;
    setPagina(pagina.da || { id: "elenco" });
    return true;
  };
  // Il tasto indietro del telefono fa un passo, non esce dalla sezione.
  useEffect(() => {
    if (pagina.id === "elenco" && libreria == null) { backHandlerRef.current = null; return; }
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
      {pagina.id === "modifica" && p && <Modifica p={p} vai={setPagina} indietro={indietro} apriLibreria={setLibreria} />}
      {pagina.id === "avvio" && p && <Avvio p={p} vai={setPagina} indietro={indietro} />}
      {pagina.id === "metodo" && <SchedaMetodo id={pagina.metodo} indietro={indietro} />}

      {libreria != null && p && createPortal(
        <div style={{ position: "fixed", inset: 0, zIndex: 1000, background: ui.bg, overflowY: "auto", WebkitOverflowScrolling: "touch" }}>
          <div style={{ maxWidth: 480, margin: "0 auto", padding: "0 16px" }}>
            <ExercisesView selezione="multi" soloPesi onChiudi={() => setLibreria(null)}
              onConferma={nomi => {
                salvaProtocollo({ ...p, sedute: p.sedute.map((s, i) => (i !== libreria ? s : { ...s, esercizi: [...s.esercizi, ...nomi.map(nome => ({ nome, ...ESERCIZIO_VUOTO }))] })) });
                setLibreria(null);
              }} />
          </div>
        </div>, document.body)}
    </div>
  );
}

// ── Elenco ───────────────────────────────────────────────────────────────────

function Elenco({ crea, vai }) {
  const { mieiProtocolli, protocolState, sessions, togliSeduteFuture, setView } = useAppContext();
  const oggi = oggiChiave();
  // Sedute messe in calendario da protocolli che non sono quello in corso.
  const vecchie = useMemo(() => Object.keys(sessions).filter(k => k > oggi && generata(sessions[k])
    && !sedutaToccata(sessions[k]) && !(protocolState?.protocolloId && sessions[k].protocolloId === protocolState.protocolloId)), [sessions, protocolState, oggi]);

  return (
    <>
      <h1 style={{ fontSize: 26, fontWeight: 700, color: ui.t1, letterSpacing: "-0.015em", margin: "0 0 16px" }}>Protocolli</h1>
      {protocolState?.protocolloId && getProtocollo(protocolState.protocolloId) && <InCorso />}

      {mieiProtocolli.length > 0 && <div style={{ ...sectionLabel, marginTop: 22 }}>I miei protocolli</div>}
      {mieiProtocolli.map(p => {
        const esercizi = p.sedute.reduce((t, s) => t + s.esercizi.length, 0);
        return (
          <div key={p.id} style={{ ...card, marginBottom: 10 }}>
            <div style={{ fontSize: 17, fontWeight: 650, color: ui.t1 }}>{p.nome || "Protocollo"}</div>
            <div style={{ fontSize: 13, color: ui.t2, margin: "3px 0 13px" }}>
              {p.settimane} settimane · {p.sedute.length} {p.sedute.length === 1 ? "seduta" : "sedute"} · {esercizi} {esercizi === 1 ? "esercizio" : "esercizi"}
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
          Componi il tuo: scegli le sedute e gli esercizi, e per ognuno il metodo. L'app calcola i carichi e mette tutto in calendario.
        </div>
      )}
      <button onClick={crea} style={btnPrimary}>Crea protocollo</button>

      {vecchie.length > 0 && (
        <div style={{ ...card, marginTop: 22 }}>
          <div style={{ fontSize: 15, fontWeight: 600, color: ui.t1 }}>Sedute di altri protocolli in calendario</div>
          <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5, margin: "4px 0 12px" }}>
            {vecchie.length === 1 ? "Una seduta futura non svolta" : `${vecchie.length} sedute future non svolte`}. Puoi farle comunque, oppure toglierle. Quelle già svolte restano nel diario.
          </div>
          <Conferma conferma={`Toglierle tutte? Non si recuperano`} onConferma={() => togliSeduteFuture(vecchie)} stile={{ width: "100%" }}>Togli dal calendario</Conferma>
        </div>
      )}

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

function InCorso() {
  const { protocolState: st, sessions, sospendiProtocollo, riprendiProtocollo, cancellaProtocollo, setView } = useAppContext();
  const p = getProtocollo(st.protocolloId);
  const dal = st.inizio || st.startDate || "";
  const av = progressoProtocollo(sessions, { appartiene: (s, k) => s?.protocolloId === st.protocolloId && k >= dal, startDate: st.startDate, tot: p.settimane });
  const stato = statoProtocollo({ sospeso: st.sospeso, ultima: av.ultima, pct: av.pct });
  return (
    <div style={card}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "baseline" }}>
        <span style={{ fontSize: 13, color: ui.t2 }}>Protocollo in corso</span>
        <span style={{ fontSize: 13, fontWeight: 600, color: stato.id === "fermo" ? ui.t2 : stato.colore }}>{stato.label}</span>
      </div>
      <div style={{ fontSize: 20, fontWeight: 700, color: ui.t1, margin: "4px 0 2px", letterSpacing: "-0.02em" }}>{p.nome}</div>
      <div style={{ fontSize: 13, color: ui.t2 }}>Settimana {Math.min(settimanaCorrente(sessions, st), p.settimane)} di {p.settimane}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "14px 0 5px" }}>
        <div style={{ flex: 1, height: 6, background: ui.inset, borderRadius: 3, overflow: "hidden" }}><div style={{ width: `${av.pct}%`, height: "100%", background: stato.colore }} /></div>
        <span style={{ fontSize: 13, fontWeight: 700, color: ui.t1, ...tabularNums }}>{av.pct}%</span>
      </div>
      {av.fonte === "sedute" && <div style={{ fontSize: 13, color: ui.t2 }}>{av.fatte} {av.fatte === 1 ? "seduta" : "sedute"} su {av.pianificate}{av.ultima ? ` · ultima ${quandoUltima(av.ultima)}` : ""}</div>}
      <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
        {st.sospeso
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
  const set = patch => salvaProtocollo({ ...p, ...patch });
  const setSeduta = (i, patch) => set({ sedute: p.sedute.map((s, k) => (k === i ? { ...s, ...patch } : s)) });
  const pronto = p.sedute.some(s => s.esercizi.length);
  const attivo = protocolState?.protocolloId === p.id;

  return (
    <>
      <Indietro onClick={indietro} />
      <input value={p.nome} maxLength={40} onChange={e => set({ nome: e.target.value })} aria-label="Nome del protocollo"
        style={{ ...inputStyle, width: "100%", boxSizing: "border-box", fontSize: 20, fontWeight: 700, margin: "6px 0 12px" }} />
      {attivo && <div style={{ fontSize: 13, color: ui.orange, lineHeight: 1.5, marginBottom: 12 }}>È in corso: le sedute già in calendario restano com'erano. Le modifiche valgono dalla prossima volta che lo avvii o lo riprendi.</div>}
      <div style={{ ...card, display: "flex", alignItems: "center", padding: "10px 18px" }}>
        <span style={{ flex: 1, fontSize: 15, color: ui.t1 }}>Durata</span>
        <Passo v={p.settimane} min={1} max={SETTIMANE_MAX} onCambia={n => set({ settimane: n })} testo={`${p.settimane} sett.`} nome="settimane" />
      </div>

      {p.sedute.map((s, i) => (
        <Seduta key={i} s={s} settimane={p.settimane} onCambia={patch => setSeduta(i, patch)} onAggiungi={() => apriLibreria(i)}
          vediMetodo={m => vai({ id: "metodo", metodo: m, da: { id: "modifica", pid: p.id } })}
          onTogli={p.sedute.length > 1 ? () => set({ sedute: p.sedute.filter((_, k) => k !== i) }) : null} />
      ))}
      {p.sedute.length < 7 && (
        <button onClick={() => set({ sedute: [...p.sedute, { nome: `Seduta ${"ABCDEFG"[p.sedute.length]}`, esercizi: [] }] })} style={{ ...secondario, width: "100%", marginBottom: 10 }}>+ Aggiungi seduta</button>
      )}
      {!attivo && (
        <button disabled={!pronto} onClick={() => vai({ id: "avvio", pid: p.id, da: { id: "modifica", pid: p.id } })}
          style={{ ...btnPrimary, ...(pronto ? {} : { background: ui.card2, color: ui.t2, cursor: "default" }) }}>
          {pronto ? "Metti in calendario" : "Aggiungi almeno un esercizio"}
        </button>
      )}
      <Conferma conferma={attivo ? "Elimino anche le sedute future?" : "Elimino il protocollo?"} stile={{ width: "100%", marginTop: 12, background: "transparent" }}
        onConferma={() => { vai({ id: "elenco" }); eliminaProtocollo(p.id); }}>Elimina protocollo</Conferma>
    </>
  );
}

function Passo({ v, min, max, passo = 1, onCambia, testo, nome }) {
  const b = { width: 44, height: 44, borderRadius: 12, border: "none", background: ui.card2, color: ui.t1, fontSize: 20, cursor: "pointer", fontFamily: "inherit" };
  const va = d => onCambia(Math.min(max, Math.max(min, Math.round((Number(v) + d) * 10) / 10)));
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
      <button aria-label={`Meno ${nome}`} onClick={() => va(-passo)} style={b}>−</button>
      <span style={{ minWidth: 62, textAlign: "center", fontSize: 15, fontWeight: 650, color: ui.t1, ...tabularNums }}>{testo}</span>
      <button aria-label={`Più ${nome}`} onClick={() => va(passo)} style={b}>+</button>
    </span>
  );
}

function Seduta({ s, settimane, onCambia, onAggiungi, onTogli, vediMetodo }) {
  const [aperto, setAperto] = useState(null);
  const setEs = (i, patch) => onCambia({ esercizi: s.esercizi.map((e, k) => (k === i ? { ...e, ...patch } : e)) });
  const sposta = (i, d) => {
    const l = [...s.esercizi]; [l[i], l[i + d]] = [l[i + d], l[i]];
    onCambia({ esercizi: l }); setAperto(i + d);
  };
  return (
    <div style={{ ...card, padding: "10px 18px 16px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <input value={s.nome} maxLength={30} onChange={e => onCambia({ nome: e.target.value })} aria-label="Nome della seduta"
          style={{ ...inputStyle, flex: 1, minWidth: 0, background: "transparent", padding: "10px 0", fontSize: 17, fontWeight: 650 }} />
        {onTogli && <Conferma conferma="Tolgo?" onConferma={onTogli} stile={{ background: "transparent", padding: 0, minWidth: TAP_MIN }}><span aria-label={`Togli ${s.nome}`}><IconTrash size={17} color={ui.t2} /></span></Conferma>}
      </div>
      {s.esercizi.map((e, i) => {
        const on = aperto === i;
        const metodi = metodiPer(e.nome);
        return (
          <div key={i} style={{ borderTop: `1px solid ${ui.hairline}` }}>
            <button onClick={() => setAperto(on ? null : i)} aria-expanded={on}
              style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", minHeight: 56, padding: "6px 0", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontSize: 15, color: ui.t1 }}>{nomeEn(e.nome)}</span>
                <span style={{ display: "block", fontSize: 13, color: e.metodo === "libero" ? ui.t2 : ui.accent, marginTop: 1 }}>{riassuntoEsercizio(e)}</span>
              </span>
              <span style={{ color: ui.t2, fontSize: 17, transform: on ? "rotate(90deg)" : "none" }}>›</span>
            </button>
            {on && (
              <div style={{ paddingBottom: 14 }}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 12 }}>
                  {metodi.map(m => {
                    const sel = m.id === e.metodo;
                    return <button key={m.id} aria-pressed={sel} onClick={() => setEs(i, { metodo: m.id })}
                      style={{ minHeight: 40, padding: "0 13px", borderRadius: radiusUi.pill, border: "none", background: sel ? ui.accent : ui.card2, color: sel ? "#1a1a00" : ui.t1, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>{m.nome}</button>;
                  })}
                </div>
                <Parametri e={e} settimane={settimane} set={patch => setEs(i, patch)} vediMetodo={vediMetodo} />
                <div style={{ display: "flex", alignItems: "center", marginTop: 8 }}>
                  <button aria-label="Sposta su" disabled={i === 0} onClick={() => sposta(i, -1)} style={{ ...icona, opacity: i ? 1 : 0.3 }}>↑</button>
                  <button aria-label="Sposta giù" disabled={i === s.esercizi.length - 1} onClick={() => sposta(i, 1)} style={{ ...icona, opacity: i < s.esercizi.length - 1 ? 1 : 0.3 }}>↓</button>
                  <button onClick={() => { setAperto(null); onCambia({ esercizi: s.esercizi.filter((_, k) => k !== i) }); }} style={{ ...secondario, marginLeft: "auto", background: "transparent", color: ui.red }}>Togli esercizio</button>
                </div>
              </div>
            )}
          </div>
        );
      })}
      <button onClick={onAggiungi} style={{ ...secondario, width: "100%", marginTop: 8, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}><IconPlus size={16} /> Esercizi</button>
    </div>
  );
}

function Parametri({ e, settimane, set, vediMetodo }) {
  const m = metodoDi(e.metodo);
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
      <div style={riga}><span style={{ flex: 1 }}>Serie</span><Passo v={e.serie} min={1} max={20} onCambia={serie => set({ serie })} testo={e.serie} nome="serie" /></div>
      <div style={riga}><span style={{ flex: 1 }}>Ripetizioni</span>
        <input value={e.reps} maxLength={7} onChange={ev => set({ reps: ev.target.value.replace(/[^\d-]/g, "") })} placeholder="8 o 8-10" aria-label="Ripetizioni" inputMode="text"
          style={{ ...inputStyle, width: 110, boxSizing: "border-box", textAlign: "center" }} /></div>
      {e.metodo === "pct" && <>
        <div style={riga}><span style={{ flex: 1 }}>Prima settimana</span><Passo v={e.pct} min={30} max={100} passo={2.5} onCambia={pct => set({ pct })} testo={`${it(e.pct)}%`} nome="percentuale" /></div>
        <div style={riga}><span style={{ flex: 1 }}>Aumento a settimana</span><Passo v={e.passo} min={0} max={10} passo={0.5} onCambia={passo => set({ passo })} testo={`+${it(e.passo)}`} nome="aumento" /></div>
        <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5 }}>{Array.from({ length: settimane }, (_, w) => `${it(pctSettimana(e, w))}%`).join(" → ")}</div>
      </>}
    </>
  );
}

// ── Avvio ────────────────────────────────────────────────────────────────────

function Avvio({ p, vai, indietro }) {
  const { sessions, profile, bwLog, setProfile, pianificaProtocollo, protocolState, cancellaProtocollo, setView, setSelectedDay } = useAppContext();
  const compilato = useMemo(() => compilaProtocollo(p), [p]);
  const oggi = oggiChiave();
  const [giorni, setGiorni] = useState(GIORNI_PROPOSTI[compilato.giorni.length] || ["Lun"]);
  const [dal, setDal] = useState(oggi);
  const [calendario, setCalendario] = useState(false);
  const [sostituisci, setSostituisci] = useState(true);

  const slot = useMemo(() => generaSlotCalendario({ protocollo: compilato, giorni, dataDal: dal }), [compilato, giorni, dal]);
  const occupati = slot.filter(s => sessions[s.date]?.sessione?.length && sessions[s.date].protocolloId !== p.id);
  const sostituibili = occupati.filter(s => generata(sessions[s.date]) && !sedutaToccata(sessions[s.date]) && !(sessions[s.date].fromProtocol && sessions[s.date].sessione.some(e => !e.fromProtocol)));
  const fissi = occupati.length - sostituibili.length;
  const nuove = slot.length - fissi - (sostituisci ? 0 : sostituibili.length);

  // Le alzate su cui il protocollo calcola percentuali, col carico che userà.
  const rif = useMemo(() => riferimentiTutti(sessions, profile, { bwLog }), [sessions, profile, bwLog]);
  const alzate = [...new Map(compilato.giorni.flatMap(g => g.esercizi).filter(e => e.tipo !== "standard" && e.lift)
    .map(e => (e.lift === "frontSquat" && e.metodo !== "pct" ? ["squat", "Squat"] : [e.lift, LIFT_NOME[e.lift] || nomeEn(e.nome)]))).entries()];

  const avvia = () => {
    if (protocolState && protocolState.protocolloId !== p.id && !protocolState.sospeso) cancellaProtocollo();
    pianificaProtocollo(compilato, giorni, dal, 0, 0, { sostituisci });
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
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6, marginBottom: 8 }}>
        {GIORNI.map(g => {
          const sel = giorni.includes(g);
          return <button key={g} aria-pressed={sel} onClick={() => setGiorni(l => { const n = sel ? l.filter(x => x !== g) : [...l, g]; return GIORNI.filter(x => n.includes(x)); })}
            style={{ height: 48, border: "none", borderRadius: 12, background: sel ? ui.accent : ui.card, color: sel ? "#1a1a00" : ui.t1, fontSize: 13, fontWeight: 650, cursor: "pointer", fontFamily: "inherit", padding: 0 }}>{g}</button>;
        })}
      </div>
      <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5, marginBottom: 20 }}>
        {!giorni.length ? "Scegli almeno un giorno."
          : giorni.length === compilato.giorni.length ? "Ogni seduta una volta a settimana."
          : `Le sedute girano in ordine: ${Array.from({ length: Math.min(6, giorni.length * 2) }, (_, i) => compilato.giorni[i % compilato.giorni.length].nome).join(", ")}…`}
      </div>

      <div style={sectionLabel}>Da quando</div>
      <button onClick={() => setCalendario(true)} style={{ ...secondario, width: "100%", textAlign: "left", marginBottom: 20 }}>{dal === oggi ? "Oggi" : dataIt(dal)}</button>
      {calendario && <CalendarioScelta dkey={dal} oggiKey={oggi} registrati={{}} onChiudi={() => setCalendario(false)} onScegli={k => { setDal(k < oggi ? oggi : k); setCalendario(false); }} />}

      {alzate.length > 0 && <>
        <div style={sectionLabel}>Massimali da cui partono i carichi</div>
        <div style={{ ...card, padding: "4px 18px" }}>
          {alzate.map(([lift, nome], i) => {
            const campo = CAMPO[lift], noto = rif[lift] > 0;
            return (
              <div key={lift} style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 56, borderTop: i ? `1px solid ${ui.hairline}` : "none" }}>
                <span style={{ flex: 1, fontSize: 15, color: ui.t1 }}>{nome}{lift === "pullupZav" || lift === "dipZav" ? <span style={{ fontSize: 13, color: ui.t2 }}> · corpo + zavorra</span> : null}</span>
                {campo && (!noto || Number(profile?.[campo]) === rif[lift])
                  ? <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: ui.t2, fontSize: 15 }}>
                      <CampoNumero min={0} value={profile?.[campo] || ""} placeholder="—" aria-label={`Massimale ${nome}`}
                        onChange={e => setProfile(x => ({ ...x, [campo]: e.target.value === "" ? "" : Number(e.target.value) }))}
                        style={{ ...inputStyle, width: 84, boxSizing: "border-box", textAlign: "center" }} />kg</span>
                  : <span style={{ fontSize: 15, fontWeight: 600, color: noto ? ui.t1 : ui.t2, ...tabularNums }}>{noto ? `${it(rif[lift])} kg` : "da scoprire"}</span>}
              </div>
            );
          })}
        </div>
        <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5, margin: "0 0 20px" }}>Vengono dalle serie che hai svolto; se non ce ne sono, dal profilo. Dove manca il numero, i kg li scrivi tu nel diario.</div>
      </>}

      {occupati.length > 0 && (
        <div style={card}>
          <div style={{ fontSize: 15, fontWeight: 600, color: ui.t1, marginBottom: 4 }}>{occupati.length === 1 ? "Un giorno è già occupato" : `${occupati.length} giorni sono già occupati`}</div>
          {fissi > 0 && <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5 }}>{fissi === 1 ? "In uno c'è" : `In ${fissi} ci sono`} allenamenti svolti o scritti da te: restano, e quel giorno la seduta nuova salta.</div>}
          {sostituibili.length > 0 && (
            <label style={{ display: "flex", alignItems: "center", gap: 12, minHeight: TAP_MIN, marginTop: 6, fontSize: 15, color: ui.t1, lineHeight: 1.4, cursor: "pointer" }}>
              <input type="checkbox" checked={sostituisci} onChange={e => setSostituisci(e.target.checked)} style={{ width: 22, height: 22, accentColor: ui.accent, flexShrink: 0 }} />
              Sostituisci {sostituibili.length === 1 ? "la seduta di un altro protocollo mai svolta" : `le ${sostituibili.length} sedute di altri protocolli mai svolte`}
            </label>
          )}
        </div>
      )}
      {altro && !protocolState.sospeso && <div style={{ fontSize: 13, color: ui.orange, lineHeight: 1.5, marginBottom: 10 }}>«{altro.nome}» è in corso: avviando questo si chiude, e le sue sedute future escono dal calendario.</div>}

      <button disabled={!giorni.length} onClick={avvia} style={{ ...btnPrimary, ...(giorni.length ? {} : { background: ui.card2, color: ui.t2 }) }}>
        {giorni.length ? `Avvia: ${nuove} ${nuove === 1 ? "seduta" : "sedute"}` : "Scegli i giorni"}
      </button>
    </>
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
