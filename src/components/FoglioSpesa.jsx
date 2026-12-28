// Quello che serve per rifare gli stessi pasti. Si toglie ciò che c'è già in casa e si manda.
import { useMemo, useState } from "react";
import { Foglio } from "./Foglio.jsx";
import { MACRO, primario, testo, virgola } from "./NutriBase.jsx";
import { Interruttore } from "./Recupero.jsx";
import { MIN_STIMA } from "../lib/settimanaCibo.js";
import { listaSpesa, testoSpesa } from "../lib/spesa.js";
import { mandaLink } from "../lib/condividi.js";
import { giorniPrima, oggiChiave } from "../lib/dateKeys.js";
import { ui } from "../lib/tokens.js";

const giorno = k => (k === oggiChiave() ? "oggi" : new Date(k + "T00:00:00").toLocaleDateString("it-IT", { weekday: "long", day: "numeric" }));

const tondo = { width: 44, height: 44, border: "none", borderRadius: 13, background: "#26282D", color: ui.t1, fontSize: 20, cursor: "pointer", fontFamily: "inherit" };

// Quanto si è mangiato: la media vera dei giorni segnati, estesa a tutta la settimana
function Riepilogo({ s }) {
  const pari = s.scarto != null && Math.abs(s.scarto) < 80;
  return (
    <div style={{ background: ui.inset, borderRadius: 14, padding: "14px 16px", marginTop: 16 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
        <span style={{ fontSize: 26, fontWeight: 700, letterSpacing: "-0.02em", color: ui.t1 }}>{virgola(s.kcal)}</span>
        <span style={{ fontSize: 15, color: ui.t2 }}>kcal al giorno</span>
      </div>
      <p style={{ ...testo, marginTop: 4 }}>
        {s.segnati < 7 ? "Circa" : "In tutto"} {virgola(Math.round(s.totale / 100) * 100)} nella settimana{s.scarto == null ? "" : pari ? ", in linea con l'obiettivo" : `, ${virgola(Math.abs(s.scarto))} al giorno ${s.scarto > 0 ? "sopra" : "sotto"} l'obiettivo`}.
      </p>
      {s.macro && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10, marginTop: 12, fontSize: 13, color: ui.t2 }}>
          {MACRO.map(([k, nome]) => <div key={k}><span style={{ display: "block", fontSize: 17, fontWeight: 600, color: ui.t1 }}>{s.macro[k]} g</span>{nome}</div>)}
        </div>
      )}
    </div>
  );
}

// `settimana` (lib/settimanaCibo.js) aggiunge il riepilogo e la stima dei giorni mancanti
export function FoglioSpesa({ giorni, ricette, settimana, onRipeti, titolo = "Lista della spesa", sotto, onClose }) {
  const manca = !!settimana && settimana.dettagliati < 7 && settimana.cibi > 0;
  const [tutta, setTutta] = useState(manca && settimana.dettagliati >= MIN_STIMA);
  const [persone, setPersone] = useState(1);
  const [inCasa, setInCasa] = useState([]);
  const [esito, setEsito] = useState(null);
  const [previsti, setPrevisti] = useState(null);
  const lista = useMemo(() => listaSpesa(giorni, { ricette, volte: persone * (tutta ? settimana.completa : 1) }), [giorni, ricette, persone, tutta, settimana]);
  const serve = lista.filter(r => !inCasa.includes(r.id));
  const manda = async () => {
    const r = await mandaLink("", `Lista della spesa${persone > 1 ? ` per ${persone}` : ""}`, navigator, testoSpesa(serve));
    if (r === "condiviso") onClose(); else setEsito(r);
  };
  return (
    <Foglio titolo={titolo} sotto={sotto} onClose={onClose}>
      {settimana && <Riepilogo s={settimana} />}
      {settimana && lista.length > 0 && <h3 style={{ margin: "22px 0 0", fontSize: 17, fontWeight: 600, color: ui.t1 }}>Per rifarla, da comprare</h3>}
      {lista.length > 0 && <>
      <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 14 }}>
        <span style={{ flex: 1, fontSize: 15, color: ui.t1 }}>Per quante persone</span>
        <button onClick={() => setPersone(persone - 1)} disabled={persone <= 1} aria-label="Una persona in meno" style={{ ...tondo, opacity: persone <= 1 ? 0.35 : 1 }}>−</button>
        <span aria-live="polite" style={{ minWidth: 36, textAlign: "center", fontSize: 17, fontWeight: 600, color: ui.t1 }}>{persone}</span>
        <button onClick={() => setPersone(persone + 1)} disabled={persone >= 8} aria-label="Una persona in più" style={{ ...tondo, opacity: persone >= 8 ? 0.35 : 1 }}>+</button>
      </div>
      {manca && <div style={{ marginTop: 10 }}><Interruttore nome="Conta 7 giorni interi" sotto={`Ne hai segnati ${settimana.dettagliati}: gli altri come la media`} on={tutta} onClick={() => setTutta(!tutta)} /></div>}
      <p style={{ ...testo, fontSize: 13, marginTop: 10 }}>Tocca quello che hai già in casa: non parte.</p>
      <div style={{ background: ui.inset, borderRadius: 14, padding: "0 14px", marginTop: 10, maxHeight: settimana ? "none" : "40vh", overflowY: "auto" }}>
        {lista.map((r, i) => {
          const via = inCasa.includes(r.id);
          return (
            <button key={r.id} role="checkbox" aria-checked={!via} aria-label={r.nome} onClick={() => setInCasa(via ? inCasa.filter(x => x !== r.id) : [...inCasa, r.id])}
              style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 48, padding: "8px 0", border: "none", borderTop: i ? `1px solid ${ui.hairline}` : "none", background: "transparent", textAlign: "left", cursor: "pointer", fontFamily: "inherit", fontSize: 15, color: via ? ui.t3 : ui.t1, textDecoration: via ? "line-through" : "none" }}>
              <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>{r.nome}</span>
              <span style={{ fontWeight: 600, textAlign: "right" }}>{r.qta}</span>
            </button>
          );
        })}
      </div>
      <button onClick={manda} disabled={!serve.length} style={{ ...primario, marginTop: 16, opacity: serve.length ? 1 : 0.4 }}>{serve.length ? "Manda la lista" : "Hai già tutto"}</button>
      </>}
      {!lista.length && <p style={{ ...testo, marginTop: 14 }}>Hai segnato solo i totali: per la lista della spesa servono i cibi.</p>}
      {esito === "copiato" && <p role="status" style={{ ...testo, marginTop: 12, color: ui.green }}>Copiata: incollala nella chat o nelle note.</p>}
      {esito === "errore" && <p role="status" style={{ ...testo, marginTop: 12, color: ui.orange }}>Non riesco ad aprire la condivisione su questo telefono.</p>}
      {onRipeti && lista.length > 0 && giorni.some(g => giorniPrima(g.data, -7) >= oggiChiave()) && (
        <div style={{ borderTop: `1px solid ${ui.hairline}`, marginTop: 18, paddingTop: 16 }}>
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 600, color: ui.t1 }}>Ripeti la settimana</h3>
          <p style={{ ...testo, marginTop: 4 }}>{!previsti ? "Metto gli stessi pasti sette giorni dopo. Contano solo quando dici di averli mangiati."
            : !previsti.length ? "Non c'è niente da aggiungere: quei pasti li hai già segnati."
            : `Fatto: ${previsti.length === 1 ? `li trovi ${giorno(previsti[0])}` : `li trovi da ${giorno(previsti[0])} a ${giorno(previsti.at(-1))}`}. I giorni che non avevi segnato restano vuoti.`}</p>
          {!previsti && <button onClick={() => setPrevisti(onRipeti(giorni))} style={{ ...primario, background: "#26282D", color: ui.t1, fontSize: 15, fontWeight: 600, marginTop: 12 }}>Metti i pasti nei prossimi giorni</button>}
        </div>
      )}
      <button onClick={onClose} style={{ ...primario, background: "transparent", color: ui.t2, fontSize: 15, fontWeight: 600, marginTop: 8 }}>Chiudi</button>
    </Foglio>
  );
}
