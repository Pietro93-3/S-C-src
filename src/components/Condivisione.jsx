// ─── MANDARE E RICEVERE UN ALLENAMENTO ────────────────────────────────────────
// Il contenuto sta tutto nel link (lib/condividi.js): niente account, niente server.
import { useEffect, useMemo, useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { creaLink, leggiLink, mandaLink, haPacchetto } from "../lib/condividi.js";
import { riassunto, righeEsercizi, firmaProva } from "../lib/mieiCircuiti.js";
import { oggiChiave, giorniPrima } from "../lib/dateKeys.js";
import { nomeEn, testoEn } from "../lib/nomiEsercizi.js";
import { CalendarioScelta } from "./CalendarioScelta.jsx";
import { Interruttore } from "./Recupero.jsx";
import { Foglio } from "./Foglio.jsx";
import { primario, field, testo } from "./NutriBase.jsx";
import { ui, TAP_MIN } from "../lib/tokens.js";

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
          {haPesi && <div style={{ marginTop: 12 }}><Interruttore nome="Manda anche i miei pesi" sotto="Spento: esercizi, serie e ripetizioni" on={pesi} onClick={() => setPesi(!pesi)} /></div>}
        </>
      )}
      {vuoto && <p style={{ ...testo, marginTop: 16 }}>In questo giorno non c'è niente che si possa mandare.</p>}
      {!vuoto && saltati.length > 0 && <p style={{ ...testo, marginTop: 12, fontSize: 13 }}>Non si possono mandare: {saltati.map(nomeEn).join(", ")}.</p>}
      {!vuoto && <button onClick={manda} disabled={!link} style={{ ...primario, marginTop: 18, opacity: link ? 1 : 0.5 }}>Condividi</button>}
      {esito === "copiato" && <p role="status" style={{ ...testo, marginTop: 12, color: ui.green }}>Link copiato: incollalo nella chat.</p>}
      {esito === "errore" && <p role="status" style={{ ...testo, marginTop: 12, color: "#F0883E", overflowWrap: "anywhere" }}>Non riesco ad aprire la condivisione. Copia tu il link: <span style={{ userSelect: "text", WebkitUserSelect: "text" }}>{link}</span></p>}
      <button onClick={onClose} style={{ ...secondario, background: "transparent", color: ui.t2 }}>{esito === "copiato" ? "Chiudi" : "Annulla"}</button>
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
  const { ricevuto, setRicevuto, importaSeduta, salvaCircuito, mieiCircuiti, setSelectedDay, setView, sessions } = useAppContext();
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
      <Foglio titolo="Incolla un allenamento" sotto="Copia il messaggio che ti hanno mandato e incollalo qui" onClose={chiudi}>
        {ricevuto === "errore" && <p role="alert" style={{ ...testo, marginTop: 14, color: "#F0883E" }}>Questo link non contiene un allenamento, oppure è stato tagliato. Copia tutto il messaggio e riprova.</p>}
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
