// ─── TESTATA DEL DIARIO ───────────────────────────────────────────────────────
// Solo la barra fissa in alto, e solo nel diario: le altre viste hanno il
// proprio titolo di pagina, e ripetere ovunque la stessa fascia sarebbe una
// riga di rumore fissa. Le sezioni si raggiungono dalla barra in basso
// (BarraSezioni), il cronometro in corso lo mostra il suo tasto centrale.
//
// COSA C'ERA PRIMA, e perché è cambiato:
//
//  · Il logo "S&C" occupava tutta la sinistra per fare da tasto casa — un
//    mestiere che facevano già il calendario e "Oggi". Al suo posto c'è la
//    data, che è il contesto che serve davvero, ed è anche il tasto che apre
//    il calendario: una riga fa due lavori invece di uno.
//
//  · "Oggi" era verde (#3FB950). In quest'app il verde significa *fatto* — i
//    pallini del calendario, le serie completate. Sullo stesso schermo diceva
//    anche *portami a oggi*: due significati senza parentela. Ora è lime, e
//    compare SOLO quando non sei su oggi, che è la minoranza del tempo.
//
//  · Sposta ed elimina stavano sempre in vista, con quattro trattamenti grafici
//    diversi affiancati. Il cestino in particolare stava a un tocco dall'angolo
//    in alto a destra, dove il pollice finisce per sbaglio, e la conferma
//    sostituiva i tasti con Sì/No facendo saltare la larghezza della riga.
//    Ora stanno nel menù "⋯", con la conferma dentro il menù stesso.
import { useIndietro } from "../components/useIndietro.js";
import { useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { IconChevron, IconMove, IconTrash, IconEsporta, IconCopy } from "../components/icons.jsx";
import { FoglioInvia } from "../components/Condivisione.jsx";
import { pacchettoSeduta } from "../lib/condividi.js";
import { FoglioRimanda } from "../components/FoglioRimanda.jsx";
import { sedutaFatta } from "../lib/progressoProtocollo.js";
import { ui } from "../lib/tokens.js";

const IconAvanti = p => <span style={{ display: "inline-flex", transform: "rotate(-90deg)" }}><IconChevron {...p} /></span>;
const GIORNI = ["Domenica", "Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato"];
const MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno",
  "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];

// Mezzogiorno, non mezzanotte: costruire la data a T00:00 e poi leggerla espone
// agli scivolamenti di fuso che questo progetto si è già preso una volta.
function etichettaData(dkey, oggiKey) {
  if (!dkey) return "";
  const [y, m, d] = dkey.split("-").map(Number);
  const data = new Date(y, m - 1, d, 12);
  if (dkey === oggiKey) return `Oggi, ${d} ${MESI[m - 1]}`;
  return `${GIORNI[data.getDay()]} ${d} ${MESI[m - 1]}`;
}

export function BottomNav() {
  const {
    view, selectedDay, calOpen, setCalOpen, goToday, todayKeyNow,
    setMovingDay, removeSession, conAnnulla, sessions, setRicevuto, protocolState,
  } = useAppContext();
  const [menu, setMenu] = useState(false);
  const [invia, setInvia] = useState(false);
  const [rimando, setRimando] = useState(false);
  const [confermaElimina, setConfermaElimina] = useState(false);

  const chiudiMenu = () => { setMenu(false); setConfermaElimina(false); };
  useIndietro(chiudiMenu, menu);

  if (view !== "calendar") return null;

  const oggiKey = todayKeyNow();
  const slitta = menu && protocolState && !protocolState.sospeso && sessions?.[selectedDay]?.protocolloId === protocolState.protocolloId && !sedutaFatta(sessions[selectedDay]);
  const suOggi = selectedDay === oggiKey;

  return (
    <div style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 320, height: "var(--topbar-h)", background: ui.card, borderBottom: `1px solid ${ui.hairline}` }}>
      <div style={{ maxWidth: 480, margin: "0 auto", height: "100%", display: "flex", alignItems: "center", padding: "env(safe-area-inset-top, 0px) 14px 0", boxSizing: "border-box" }}>

        {/* La data apre e chiude il calendario: è il gesto di Calendario di Apple
            e di Fantastical, e toglie un'icona dalla fila a destra. */}
        <button onClick={() => setCalOpen(o => !o)} aria-expanded={calOpen} aria-label={calOpen ? "Chiudi calendario" : "Apri calendario"} className="tocco"
          style={{ display: "flex", alignItems: "center", gap: 6, background: "transparent", border: "none", padding: "6px 4px 6px 0", cursor: "pointer", fontFamily: "inherit", minWidth: 0 }}>
          <span style={{ fontSize: 17, fontWeight: 600, color: ui.t1, letterSpacing: "-0.02em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {etichettaData(selectedDay, oggiKey)}
          </span>
          <span style={{ display: "inline-flex", flexShrink: 0, color: ui.t3, transform: calOpen ? "rotate(180deg)" : "none", transition: "transform 180ms ease" }}>
            <IconChevron size={15} />
          </span>
        </button>

        {selectedDay && (
          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
            {/* Solo quando serve: su oggi il tasto non ha niente da fare. */}
            {!suOggi && (
              <button onClick={goToday}
                style={{ background: "rgba(207,240,50,0.16)", color: ui.accent, border: "none", fontSize: 13, fontWeight: 600, padding: "7px 13px", borderRadius: 999, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}>
                Oggi
              </button>
            )}
            <button onClick={() => (menu ? chiudiMenu() : setMenu(true))} aria-label="Azioni sul giorno" className="tocco" aria-expanded={menu}
              style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 34, height: 34, background: "transparent", border: "none", color: menu ? ui.t1 : ui.t2, cursor: "pointer", borderRadius: 10, fontSize: 20, lineHeight: 1, fontFamily: "inherit" }}>
              ⋯
            </button>
          </div>
        )}
      </div>

      {invia && (
        <FoglioInvia seduta prepara={o => pacchettoSeduta(sessions[selectedDay], o)} onClose={() => setInvia(false)}
          haPesi={(sessions?.[selectedDay]?.sessione || []).some(e => e.serie?.some(s => Number(s.kg) > 0))} />
      )}
      {rimando && <FoglioRimanda dkey={selectedDay} onClose={() => setRimando(false)} />}
      {menu && (
        <>
          <div onClick={chiudiMenu} style={{ position: "fixed", inset: 0, zIndex: 330 }} />
          <div style={{ position: "fixed", top: "calc(var(--topbar-h) + 4px)", right: "max(12px, calc((100vw - 480px) / 2 + 12px))", zIndex: 331, background: ui.card2, borderRadius: 18, padding: 7, minWidth: 216, boxShadow: "0 16px 44px rgba(0,0,0,0.6)" }}>
            <button onClick={() => { setMovingDay(selectedDay); setCalOpen(true); chiudiMenu(); }}
              style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", background: "transparent", border: "none", borderRadius: 12, padding: "12px 13px", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
              <IconMove size={18} color={ui.t2} />
              <span style={{ fontSize: 15, fontWeight: 550, color: ui.t1, letterSpacing: "-0.01em" }}>Sposta allenamento</span>
            </button>
            {[...(slitta ? [["Rimanda da qui in poi", IconAvanti, () => setRimando(true)]] : []), ...(sessions?.[selectedDay]?.sessione?.length ? [["Condividi allenamento", IconEsporta, () => setInvia(true)]] : []), ["Incolla un allenamento", IconCopy, () => setRicevuto("incolla")]].map(([nome, Ic, fai]) => (
              <button key={nome} onClick={() => { chiudiMenu(); fai(); }}
                style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", background: "transparent", border: "none", borderRadius: 12, padding: "12px 13px", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
                <Ic size={18} color={ui.t2} />
                <span style={{ fontSize: 15, fontWeight: 550, color: ui.t1, letterSpacing: "-0.01em" }}>{nome}</span>
              </button>
            ))}

            {/* La conferma resta dentro il menù: prima sostituiva i tasti della
                testata con Sì/No e la riga cambiava larghezza sotto il dito. */}
            {confermaElimina ? (
              <div style={{ background: "rgba(240,98,90,0.12)", borderRadius: 12, padding: "12px 13px", marginTop: 2 }}>
                <div style={{ fontSize: 13, color: ui.t1, lineHeight: 1.45, marginBottom: 11 }}>
                  Elimino l'allenamento di questo giorno?
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button onClick={() => { conAnnulla("Allenamento eliminato", selectedDay, () => removeSession(selectedDay)); chiudiMenu(); }}
                    style={{ flex: 1, background: ui.red, color: "#1a0605", border: "none", borderRadius: 11, padding: "10px", fontSize: 13, fontWeight: 650, cursor: "pointer", fontFamily: "inherit" }}>
                    Elimina
                  </button>
                  <button onClick={() => setConfermaElimina(false)}
                    style={{ flex: 1, background: "rgba(255,255,255,0.06)", color: ui.t2, border: "none", borderRadius: 11, padding: "10px", fontSize: 13, fontWeight: 550, cursor: "pointer", fontFamily: "inherit" }}>
                    Annulla
                  </button>
                </div>
              </div>
            ) : (
              <button onClick={() => setConfermaElimina(true)}
                style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", background: "transparent", border: "none", borderRadius: 12, padding: "12px 13px", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
                <IconTrash size={18} color={ui.red} />
                <span style={{ fontSize: 15, fontWeight: 550, color: ui.red, letterSpacing: "-0.01em" }}>Elimina allenamento</span>
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
