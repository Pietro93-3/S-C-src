// ─── MANDARE E RICEVERE UN ALLENAMENTO ────────────────────────────────────────
// Il contenuto sta tutto nel link (lib/condividi.js): niente account, niente server.
import { useEffect, useMemo, useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { creaLink, leggiLink, mandaLink, haPacchetto } from "../lib/condividi.js";
import { riassunto, righeEsercizi, firmaProva } from "../lib/mieiCircuiti.js";
import { oggiChiave, giorniPrima } from "../lib/dateKeys.js";
import { pacchettoDieta, testoDieta, giorniDieta, scalaDieta, nomeGiorno } from "../lib/dieta.js";
import { totaliVoci, r0 } from "../lib/nutrizione.js";
import { aSettimane, eVoce, nomeVoce } from "../lib/settimane.js";
import { uid } from "./ProtocolloPezzi.jsx";
import { nomeEn, testoEn } from "../lib/nomiEsercizi.js";
import { CalendarioScelta } from "./CalendarioScelta.jsx";
import { Interruttore } from "./Recupero.jsx";
import { Foglio } from "./Foglio.jsx";
import { FoglioSpesa } from "./FoglioSpesa.jsx";
import { primario, field, testo } from "./NutriBase.jsx";
import { ui, TAP_MIN } from "../lib/tokens.js";

const GIORNI = ["Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato", "Domenica"];
const base = () => location.origin + location.pathname;
const secondario = { ...primario, background: "#26282D", color: ui.t1, fontSize: 15, fontWeight: 600, marginTop: 8 };
const iPhone = () => /iP(hone|ad|od)/.test(navigator.userAgent);
const installata = () => navigator.standalone === true || window.matchMedia?.("(display-mode: standalone)").matches;

// `prepara({ pesi, nome })` → { dati, saltati }. Il link si crea mentre il foglio è
// aperto: iPhone apre il pannello di condivisione solo se parte subito dal tocco.
export function FoglioInvia({ titolo, prepara, seduta, haPesi, onClose }) {
  const [pesi, setPesi] = useState(false);
  const [nome, setNome] = useState("");
  const [link, setLink] = useState(null);
  const [esito, setEsito] = useState(null);
  const { dati, saltati = [] } = useMemo(() => prepara({ pesi, nome: nome.trim() }), [pesi, nome]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { let vivo = true; setLink(null); creaLink(dati, base()).then(l => { if (vivo) setLink(l); }); return () => { vivo = false; }; }, [dati]);
  const manda = async () => {
    const r = await mandaLink(link, `${seduta ? nome.trim() || "Un allenamento per te" : titolo} · S&C`);
    if (r === "condiviso") onClose(); else setEsito(r);
  };
  const vuoto = seduta && !dati.e.length;
  return (
    <Foglio titolo={seduta ? "Condividi l'allenamento" : `Condividi «${titolo}»`} sotto="Chi apre il link lo ritrova nella sua app S&C" onClose={onClose}>
      {seduta && !vuoto && (
        <>
          <input value={nome} maxLength={40} onChange={e => setNome(e.target.value)} placeholder="Dagli un nome, se vuoi" aria-label="Nome dell'allenamento" style={{ ...field, marginTop: 16, minHeight: 48 }} />
        </>
      )}
      {haPesi && !vuoto && <div style={{ marginTop: 12 }}><Interruttore nome="Manda anche i miei pesi" sotto={seduta ? "Spento: esercizi, serie e ripetizioni" : "Spento: tutto il resto, i kg li mette chi riceve"} on={pesi} onClick={() => setPesi(!pesi)} /></div>}
      {vuoto && <p style={{ ...testo, marginTop: 16 }}>In questo giorno non c'è niente che si possa mandare.</p>}
      {!vuoto && saltati.length > 0 && <p style={{ ...testo, marginTop: 12, fontSize: 13 }}>Non si possono mandare: {saltati.map(nomeEn).join(", ")}.</p>}
      {!vuoto && <button onClick={manda} disabled={!link} style={{ ...primario, marginTop: 18, opacity: link ? 1 : 0.5 }}>Condividi</button>}
      {esito === "copiato" && <p role="status" style={{ ...testo, marginTop: 12, color: ui.green }}>Link copiato: incollalo nella chat.</p>}
      {esito === "errore" && <p role="status" style={{ ...testo, marginTop: 12, color: "#F0883E", overflowWrap: "anywhere" }}>Non riesco ad aprire la condivisione. Copia tu il link: <span style={{ userSelect: "text", WebkitUserSelect: "text" }}>{link}</span></p>}
      <button onClick={onClose} style={{ ...secondario, background: "transparent", color: ui.t2 }}>{esito === "copiato" ? "Chiudi" : "Annulla"}</button>
    </Foglio>
  );
}

// La dieta: un messaggio che si legge da solo, col link in fondo per chi ha l'app
export function FoglioDieta({ foodLog, dkey, onClose }) {
  const [quanti, setQuanti] = useState(1);
  const [esito, setEsito] = useState(null);
  const [link, setLink] = useState(null);
  const giorni = useMemo(() => giorniDieta(foodLog, dkey, quanti), [foodLog, dkey, quanti]);
  const settimana = giorniDieta(foodLog, dkey, 7).length;
  useEffect(() => { let vivo = true; setLink(null); creaLink(pacchettoDieta(giorni), base()).then(l => { if (vivo) setLink(l); }); return () => { vivo = false; }; }, [giorni]);
  const corpo = testoDieta(giorni);
  const manda = async () => { const r = await mandaLink(`Per metterlo in S&C:\n${link}`, quanti === 1 ? "Cosa ho mangiato" : "La mia settimana a tavola", navigator, corpo); if (r === "condiviso") onClose(); else setEsito(r); };
  const chip = on => ({ minHeight: TAP_MIN, padding: "0 15px", borderRadius: 999, border: "none", background: on ? ui.accent : "#26282D", color: on ? "#1A1A00" : ui.t1, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" });
  return (
    <Foglio titolo="Condividi la dieta" sotto="Si legge anche senza l'app. Il tuo peso e i tuoi obiettivi non partono" onClose={onClose}>
      {settimana > 1 && (
        <div role="radiogroup" aria-label="Quanti giorni" style={{ display: "flex", gap: 8, marginTop: 16 }}>
          <button role="radio" aria-checked={quanti === 1} onClick={() => setQuanti(1)} style={chip(quanti === 1)}>Questo giorno</button>
          <button role="radio" aria-checked={quanti === 7} onClick={() => setQuanti(7)} style={chip(quanti === 7)}>7 giorni ({settimana} segnati)</button>
        </div>
      )}
      <div style={{ background: ui.inset, borderRadius: 14, padding: "12px 14px", marginTop: 14, maxHeight: "34vh", overflowY: "auto", whiteSpace: "pre-line", fontSize: 13, lineHeight: 1.6, color: ui.t2, overflowWrap: "anywhere" }}>{corpo.replace(/\*/g, "")}</div>
      <button onClick={manda} disabled={!link} style={{ ...primario, marginTop: 16, opacity: link ? 1 : 0.5 }}>Condividi</button>
      {esito === "copiato" && <p role="status" style={{ ...testo, marginTop: 12, color: ui.green }}>Copiato: incollalo nella chat.</p>}
      {esito === "errore" && <p role="status" style={{ ...testo, marginTop: 12, color: "#F0883E" }}>Non riesco ad aprire la condivisione su questo telefono.</p>}
      <button onClick={onClose} style={{ ...secondario, background: "transparent", color: ui.t2 }}>{esito === "copiato" ? "Chiudi" : "Annulla"}</button>
    </Foglio>
  );
}

function DietaRicevuta({ giorni, avviso, onChiudi }) {
  const { importaDieta, foodLog, nutriGoals, setView } = useAppContext();
  const [quale, setQuale] = useState(0);
  const [domani, setDomani] = useState(false);
  const [adatta, setAdatta] = useState(false);
  const [spesa, setSpesa] = useState(false);
  const g = giorni[quale], mio = Number(nutriGoals?.kcal) || 0, suo = totaliVoci(g.voci).kcal;
  const scalabile = mio > 0 && suo > 0 && Math.abs(mio / suo - 1) > 0.05 && !g.voci.some(v => v.riepilogo);
  const voci = scalabile && adatta ? scalaDieta(g.voci, mio / suo) : g.voci;
  const key = domani ? giorniPrima(oggiChiave(), -1) : oggiChiave(), gia = (foodLog[key] || []).some(v => !v.riepilogo);
  const intero = g.digiuno || g.voci.some(v => v.riepilogo);
  const chip = on => ({ minHeight: TAP_MIN, padding: "0 14px", borderRadius: 999, border: "none", background: on ? ui.accent : "#26282D", color: on ? "#1A1A00" : ui.t1, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" });
  return (
    <Foglio titolo="Ti hanno mandato una dieta" sotto={giorni.length > 1 ? `${giorni.length} giorni: scegline uno` : nomeGiorno(g.data)} onClose={onChiudi}>
      {giorni.length > 1 && (
        <div role="radiogroup" aria-label="Giorno ricevuto" style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 16 }}>
          {giorni.map((x, i) => <button key={x.data} role="radio" aria-checked={i === quale} onClick={() => setQuale(i)} style={chip(i === quale)}>{new Date(x.data + "T12:00:00").toLocaleDateString("it-IT", { weekday: "short", day: "numeric" })}</button>)}
        </div>
      )}
      <div style={{ background: ui.inset, borderRadius: 14, padding: "4px 14px", marginTop: 14 }}>
        {g.digiuno && <div style={{ padding: "12px 0", fontSize: 15, color: ui.t1 }}>Digiuno</div>}
        {voci.map((v, i) => (
          <div key={i} style={{ display: "flex", gap: 12, alignItems: "baseline", padding: "10px 0", borderTop: i ? `1px solid ${ui.hairline}` : "none" }}>
            <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", fontSize: 15, color: ui.t1, overflowWrap: "anywhere" }}>{v.nome}</span><span style={{ fontSize: 13, color: ui.t2 }}>{[!v.riepilogo && v.pasto, v.qta].filter(Boolean).join(" · ")}</span></span>
            <span style={{ fontSize: 15, color: ui.t2, fontVariantNumeric: "tabular-nums" }}>{r0(v.kcal)}</span>
          </div>
        ))}
        {!g.digiuno && <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderTop: `1px solid ${ui.hairline}`, fontSize: 15, fontWeight: 700, color: ui.t1 }}><span>In tutto</span><span>{r0(totaliVoci(voci).kcal)} kcal</span></div>}
      </div>
      {scalabile && <div style={{ marginTop: 10 }}><Interruttore nome="Adatta alle mie calorie" sotto={`Cambia le quantità per arrivare vicino a ${r0(mio)} kcal`} on={adatta} onClick={() => setAdatta(!adatta)} /></div>}
      {avviso}
      <div role="radiogroup" aria-label="Dove metterla" style={{ display: "flex", gap: 8, marginTop: 14 }}>
        <button role="radio" aria-checked={!domani} onClick={() => setDomani(false)} style={chip(!domani)}>Oggi</button>
        <button role="radio" aria-checked={domani} onClick={() => setDomani(true)} style={chip(domani)}>Domani</button>
      </div>
      {gia && <p style={{ ...testo, fontSize: 13, marginTop: 10 }}>{intero ? "Quel giorno ha già dei pasti segnati: questo totale non si può aggiungere." : "Si aggiunge a quello che hai già segnato."}</p>}
      <button disabled={gia && intero} onClick={() => { importaDieta(key, { voci, digiuno: g.digiuno }); try { localStorage.setItem("pb_nutri_tab", "oggi"); } catch { /* si apre sull'ultima scheda */ } onChiudi(); setView("nutrizione"); }} style={{ ...primario, marginTop: 14, opacity: gia && intero ? 0.4 : 1 }}>Metti in Nutrizione</button>
      {giorni.some(x => x.voci.some(v => !v.riepilogo)) && <button onClick={() => setSpesa(true)} style={secondario}>Lista della spesa</button>}
      {spesa && <FoglioSpesa giorni={giorni} sotto={giorni.length > 1 ? `Per tutti i ${giorni.length} giorni ricevuti` : "Per il giorno ricevuto"} onClose={() => setSpesa(false)} />}
      <button onClick={onChiudi} style={{ ...secondario, background: "transparent", color: ui.t2 }}>No, grazie</button>
    </Foglio>
  );
}

const righeSerie = e => {
  const s = e.serie, uguali = s.every(x => x.reps === s[0].reps && x.sec === s[0].sec && x.kg === s[0].kg);
  const una = x => `${x.sec ? `${x.sec} s` : x.reps || "—"}${x.kg ? ` a ${String(x.kg).replace(".", ",")} kg` : ""}`;
  return uguali ? `${s.length} × ${una(s[0])}` : `${s.length} serie: ${s.map(una).join(", ")}`;
};

// Montato una volta sola: guarda se l'app è stata aperta da un link. `ricevuto`:
// null | "incolla" | { pacchetto, link } | "errore"
export function Ricevi() {
  const { ricevuto, setRicevuto, salvaProtocollo, setPaginaProtocolli, importaSeduta, salvaCircuito, mieiCircuiti, setSelectedDay, setView, sessions } = useAppContext();
  const [giorno, setGiorno] = useState(null);
  const [calendario, setCalendario] = useState(false);
  const [incollato, setIncollato] = useState("");
  const [copiato, setCopiato] = useState(false);

  useEffect(() => {
    const guarda = async () => {
      if (!haPacchetto(location.hash)) return;
      const link = location.href;
      // Via subito dall'indirizzo: ricaricando la pagina non deve ripresentarsi
      history.replaceState(history.state, "", location.pathname + location.search);
      const pacchetto = await leggiLink(link);
      setRicevuto(pacchetto ? { pacchetto, link } : "errore");
    };
    guarda();
    window.addEventListener("hashchange", guarda);
    return () => window.removeEventListener("hashchange", guarda);
  }, [setRicevuto]);

  if (!ricevuto) return null;
  const chiudi = () => { setRicevuto(null); setGiorno(null); setIncollato(""); setCopiato(false); };

  if (ricevuto === "incolla" || ricevuto === "errore") {
    const apri = async () => { const pacchetto = await leggiLink(incollato); setRicevuto(pacchetto ? { pacchetto } : "errore"); };
    return (
      <Foglio titolo="Incolla quello che hai ricevuto" sotto="Copia il messaggio che ti hanno mandato e incollalo qui" onClose={chiudi}>
        {ricevuto === "errore" && <p role="alert" style={{ ...testo, marginTop: 14, color: "#F0883E" }}>Qui non c'è niente per S&C, oppure il link è stato tagliato. Copia tutto il messaggio e riprova.</p>}
        <textarea value={incollato} onChange={e => setIncollato(e.target.value)} rows={4} aria-label="Messaggio ricevuto" placeholder="https://…" style={{ ...field, marginTop: 16, resize: "none" }} />
        <button onClick={apri} disabled={!incollato.trim()} style={{ ...primario, marginTop: 14, opacity: incollato.trim() ? 1 : 0.4 }}>Apri</button>
        <button onClick={chiudi} style={{ ...secondario, background: "transparent", color: ui.t2 }}>Annulla</button>
      </Foglio>
    );
  }

  const { pacchetto: p, link } = ricevuto;
  const oggi = oggiChiave(), quando = giorno || oggi;
  const nomeGiorno = quando === oggi ? "oggi" : quando === giorniPrima(oggi, -1) ? "domani" : new Date(quando + "T12:00:00").toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" });
  // Su iPhone Safari e l'app sulla schermata Home hanno dati separati: salvando qui
  // finirebbe nel posto sbagliato
  const fuori = !!link && iPhone() && !installata();
  const blocco = { background: ui.inset, borderRadius: 14, padding: "4px 14px", marginTop: 16 };
  const avviso = fuori && (
    <div style={{ ...blocco, padding: 14 }}>
      <p style={{ ...testo, color: ui.t1 }}>Usi S&C dalla schermata Home? Allora portalo lì: copia il link, apri l'app e tocca ⋯ in alto, poi «Incolla un allenamento».</p>
      <button onClick={async () => { try { await navigator.clipboard.writeText(link); setCopiato(true); } catch { /* resta il messaggio in chat */ } }} style={secondario}>{copiato ? "Copiato" : "Copia il link"}</button>
    </div>
  );

  if (p.tipo === "dieta") return <DietaRicevuta giorni={p.giorni} avviso={avviso} onChiudi={chiudi} />;
  if (p.tipo === "protocollo") {
    const pr = p.protocollo, lungo = aSettimane(pr);
    const righe = lungo ? pr.piano[0].map((voci, g) => [GIORNI[g], voci.map(v => (v.t === "es" ? nomeEn(v.nome) : testoEn(nomeVoce(v))))]).filter(r => r[1].length) : pr.sedute.map(x => [x.nome, x.esercizi.map(e => (eVoce(e) ? testoEn(nomeVoce(e)) : nomeEn(e.nome)))]);
    const n = lungo ? pr.piano.length : pr.settimane;
    return (
      <Foglio titolo={pr.nome} sotto={`Ti hanno mandato un protocollo · ${n} ${n === 1 ? "settimana" : "settimane"}${p.conPesi ? ", con i pesi di chi te l'ha mandato" : ""}`} onClose={chiudi}>
        {lungo && n > 1 && <div style={{ fontSize: 13, color: ui.t2, marginTop: 16 }}>La prima settimana</div>}
        <div style={{ ...blocco, marginTop: lungo && n > 1 ? 6 : 16 }}>
          {righe.map(([t, l], i) => (
            <div key={i} style={{ padding: "11px 0", borderTop: i ? `1px solid ${ui.hairline}` : "none" }}>
              <div style={{ fontSize: 15, fontWeight: 600, color: ui.t1 }}>{t}</div>
              <div style={{ fontSize: 13, color: ui.t2, marginTop: 2, lineHeight: 1.5, overflowWrap: "anywhere" }}>{l.join(", ")}</div>
            </div>
          ))}
        </div>
        {avviso}
        <button onClick={() => { const id = uid(); salvaProtocollo({ id, ...pr }); setPaginaProtocolli({ id: "modifica", pid: id }); chiudi(); setView("feedback"); }} style={{ ...primario, marginTop: 18 }}>Salva nei miei protocolli</button>
        <button onClick={chiudi} style={{ ...secondario, background: "transparent", color: ui.t2 }}>No, grazie</button>
      </Foglio>
    );
  }
  if (p.tipo === "circuito") {
    const c = p.circuito, gia = mieiCircuiti.some(x => x.nome === c.nome && firmaProva(x) === firmaProva(c));
    const righe = righeEsercizi(c);
    return (
      <Foglio titolo={c.nome} sotto={`Ti hanno mandato un circuito · ${testoEn(riassunto(c))}`} onClose={chiudi}>
        {righe.length > 0 && <div style={{ ...blocco, padding: "10px 14px", fontSize: 15, lineHeight: 1.7, color: ui.t2 }}>{righe.map((r, i) => <div key={i}>{testoEn(r)}</div>)}</div>}
        {avviso}
        {gia ? <p style={{ ...testo, marginTop: 16 }}>Ce l'hai già fra i tuoi circuiti.</p>
          : <button onClick={() => { salvaCircuito(c); chiudi(); setView("conditioning"); }} style={{ ...primario, marginTop: 18 }}>Salva nei miei circuiti</button>}
        <button onClick={chiudi} style={{ ...secondario, background: "transparent", color: ui.t2 }}>{gia ? "Chiudi" : "No, grazie"}</button>
      </Foglio>
    );
  }
  return (
    <>
      <Foglio titolo={p.nome || "Ti hanno mandato un allenamento"} sotto={`${p.esercizi.length} ${p.esercizi.length === 1 ? "esercizio" : "esercizi"}${p.conPesi ? ", con i pesi di chi te l'ha mandato" : ""}`} onClose={chiudi}>
        <div style={blocco}>
          {p.esercizi.map((e, i) => (
            <div key={i} style={{ padding: "11px 0", borderTop: i ? `1px solid ${ui.hairline}` : "none" }}>
              <div style={{ fontSize: 15, fontWeight: 600, color: ui.t1, overflowWrap: "anywhere" }}>{e.workout ? testoEn(e.nome) : nomeEn(e.nome)}</div>
              <div style={{ fontSize: 13, color: ui.t2, marginTop: 2 }}>{e.serie ? righeSerie(e) : e.circuito ? riassunto(e.circuito) : "Circuito"}{e.superset ? " · superset col prossimo" : ""}</div>
            </div>
          ))}
        </div>
        {avviso}
        <button onClick={() => setCalendario(true)} style={{ display: "flex", alignItems: "center", width: "100%", minHeight: 52, marginTop: 10, padding: 0, background: "transparent", border: "none", fontSize: 15, color: ui.t1, cursor: "pointer", fontFamily: "inherit" }}>
          <span style={{ flex: 1, textAlign: "left" }}>In che giorno</span><span style={{ color: ui.accent, fontWeight: 600 }}>{nomeGiorno} ›</span>
        </button>
        <button onClick={() => { importaSeduta(quando, p.esercizi); chiudi(); setSelectedDay(quando); setView("calendar"); }} style={{ ...primario, marginTop: 6 }}>Metti nel diario</button>
        <button onClick={chiudi} style={{ ...secondario, background: "transparent", color: ui.t2, minHeight: TAP_MIN }}>No, grazie</button>
      </Foglio>
      {calendario && <CalendarioScelta dkey={quando} oggiKey={oggi} maxKey={giorniPrima(oggi, -365)} registrati={sessions} onScegli={k => { setGiorno(k); setCalendario(false); }} onChiudi={() => setCalendario(false)} />}
    </>
  );
}
