// ─── BARRA DELLE SEZIONI ──────────────────────────────────────────────────────
// Barra fissa in basso, cinque posti. Prima non esisteva: ogni sezione si
// raggiungeva dai pulsanti in fondo alla scheda del giorno, che scorrevano via
// insieme al contenuto. Da Progressi non c'era modo di arrivare a Nutrizione
// senza tornare prima al diario.
//
// IL TIMER È UNA VOCE COME LE ALTRE. Era un cerchio in rilievo: copriva il fondo
// delle pagine e ripeteva il tasto del diario. Quando un cronometro gira la voce
// si accende e mostra il tempo, da qualunque schermata: si nota solo se serve.
//
// PERCHÉ SOLO CINQUE. "Condizionamento" da solo vuole circa 85 px di etichetta;
// su 375 px divisi per sei ne restano 62. Condizionamento, Protocolli e Impostazioni
// stanno dietro "Altro": un tocco in più, ma nessuna etichetta troncata.
import { useState, useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useAppContext } from "../store/AppContext.jsx";
import { getTimerSession, subscribeTimerSession } from "../lib/timerStore.js";
import { useRecupero, PannelloRecupero } from "./Recupero.jsx";
import { tempoTimer, timerInCorso, timerOccupato } from "../lib/etichettaTimer.js";
import { ui } from "../lib/tokens.js";
import { IconCalendar, IconAndamento, IconTimer, IconFlame, IconDots, IconPulse, IconScheda, IconIngranaggio } from "./icons.jsx";

// La pillola dietro l'icona: piena = sei qui, una sola alla volta. Tenue = c'è un tempo
// che corre (o il foglio Altro è aperto) mentre sei in un'altra sezione.
const pillola = stato => ({
  display: "flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box", height: 28, minWidth: 52, padding: "0 9px", borderRadius: 999,
  background: stato === "qui" ? ui.accent : stato === "acceso" ? "rgba(207,239,50,0.16)" : stato === "fermo" ? ui.card2 : "transparent",
  color: stato === "qui" ? "#14160A" : stato === "acceso" ? ui.accent : stato === "fermo" ? ui.t1 : ui.t3,
  fontSize: 13, fontWeight: 700, fontVariantNumeric: "tabular-nums", transition: "background 180ms ease-out",
});
const nomeVoce = attivo => ({ fontSize: 13, fontWeight: attivo ? 650 : 450, color: attivo ? ui.t1 : ui.t3, letterSpacing: "-0.01em", whiteSpace: "nowrap" });
const tastoVoce = { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3, background: "transparent", border: "none", padding: 0, cursor: "pointer", fontFamily: "inherit", minWidth: 0 };

export function BarraSezioni({ menuAltro, setMenuAltro }) {
  const { view, setView, goToday, selectedDay, setTimerDkey, todayKeyNow, apriImpostazioni } = useAppContext();
  const sessione = useSyncExternalStore(subscribeTimerSession, getTimerSession);
  const inCorso = timerInCorso(sessione);

  // Un battito ogni mezzo secondo mentre il cronometro corre, e nient'altro:
  // fermo o in pausa il tempo non cambia, e ridisegnare sarebbe lavoro sprecato.
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!inCorso) return;
    const id = setInterval(() => setTick(x => x + 1), 500);
    return () => clearInterval(id);
  }, [inCorso]);
  void tick;
  const tempo = sessione ? tempoTimer(sessione) : null;

  // Il recupero fra le serie usa la stessa voce; un cronometro vero ha la precedenza.
  const recupero = useRecupero(timerOccupato(sessione));
  useEffect(() => { if (!recupero && menuAltro === "recupero") setMenuAltro(false); }, [recupero, menuAltro, setMenuAltro]);

  // Dal diario il risultato va nel giorno che si sta guardando; un giorno che deve
  // arrivare no: lì il lavoro si fa oggi. Con un timer già aperto il giorno resta il suo.
  const apriTimer = () => {
    if (recupero && menuAltro !== "recupero") { setMenuAltro("recupero"); return; }
    apriPagina();
  };
  const apriPagina = () => {
    if (!sessione && view !== "timer") {
      setTimerDkey(view === "calendar" && selectedDay < todayKeyNow() ? selectedDay : null);
    }
    setView("timer");
  };

  const voci = [
    { id: "calendar",   Icon: IconCalendar,  label: "Diario",     vai: () => { setView("calendar"); goToday(); } },
    { id: "dashboard",  Icon: IconAndamento, label: "Progressi",  vai: () => setView("dashboard") },
    { id: "nutrizione", Icon: IconFlame,     label: "Nutrizione", vai: () => setView("nutrizione") },
  ];
  const altre = [
    { id: "conditioning", Icon: IconPulse,   label: "Condizionamento", vai: () => setView("conditioning") },
    { id: "feedback",     Icon: IconScheda,  label: "Protocolli",      vai: () => setView("feedback") },
    { id: "impostazioni", Icon: IconIngranaggio, label: "Impostazioni", vai: () => apriImpostazioni() },
  ];
  // "Altro" resta acceso finché sei dentro una delle sue destinazioni: senza,
  // da Condizionamento nessuna delle cinque voci sarebbe attiva e la barra
  // direbbe che non sei da nessuna parte.
  const inAltro = altre.some(a => a.id === view);

  const Voce = ({ Icon, label, attivo, acceso, onClick }) => (
    <button onClick={onClick} aria-current={attivo ? "page" : undefined} style={tastoVoce}>
      <span style={pillola(attivo ? "qui" : acceso ? "acceso" : null)}><Icon size={21} color="currentColor" strokeWidth={1.9} /></span>
      <span style={nomeVoce(attivo)}>{label}</span>
    </button>
  );
  const inTimer = view === "timer", corre = !!recupero || inCorso, conTempo = recupero || (sessione && tempo);

  return (
    <>
      <nav aria-label="Sezioni"
        style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 300, maxWidth: 480, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "flex-end", background: ui.card, borderTop: `1px solid ${ui.hairline}`, height: "var(--navbar-h)", boxSizing: "border-box", padding: `7px 4px calc(8px + env(safe-area-inset-bottom, 0px))` }}>
          {voci.slice(0, 2).map(v => (
            <Voce key={v.id} Icon={v.Icon} label={v.label} attivo={(view === v.id || (view === "blocco" && v.id === "dashboard")) && !inAltro} onClick={v.vai} />
          ))}

          {/* Una voce come le altre: si accende solo quando c'è un tempo da guardare,
              e lo mostra da qualunque schermata. */}
          <button onClick={apriTimer} aria-label={recupero ? `Recupero, ${recupero.tempo}` : inCorso ? `Timer in corso, ${tempo}` : "Timer"} aria-current={inTimer ? "page" : undefined} style={tastoVoce}>
            <span style={pillola(inTimer ? "qui" : corre ? "acceso" : conTempo ? "fermo" : null)}>
              {conTempo ? (recupero ? recupero.tempo : tempo) : <IconTimer size={21} color="currentColor" strokeWidth={1.9} />}
            </span>
            <span style={nomeVoce(inTimer)}>{recupero ? "Recupero" : "Timer"}</span>
          </button>

          <Voce Icon={voci[2].Icon} label={voci[2].label} attivo={view === voci[2].id} onClick={voci[2].vai} />
          <Voce Icon={IconDots} label="Altro" attivo={inAltro} acceso={menuAltro === true} onClick={() => setMenuAltro(v => v !== true)} />
        </div>
      </nav>

      {menuAltro === "recupero" && recupero && (
        <PannelloRecupero recupero={recupero} onChiudi={() => setMenuAltro(false)} onTimer={() => { setMenuAltro(false); apriPagina(); }} />
      )}

      {menuAltro === true && createPortal(
        <>
          <div onClick={() => setMenuAltro(false)}
            style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 340 }} />
          <div data-foglio-altro="true" style={{ position: "fixed", left: 0, right: 0, bottom: "calc(78px + env(safe-area-inset-bottom, 0px))", maxWidth: 480, margin: "0 auto", zIndex: 341, padding: "0 12px", boxSizing: "border-box" }}>
            <div style={{ background: ui.card2, borderRadius: 22, padding: 8, boxShadow: "0 20px 60px rgba(0,0,0,0.6)" }}>
              {altre.map(a => (
                <button key={a.id} onClick={() => { setMenuAltro(false); a.vai(); }}
                  style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", background: view === a.id ? "rgba(255,255,255,0.05)" : "transparent", border: "none", borderRadius: 15, padding: "14px 14px", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
                  <a.Icon size={20} color={view === a.id ? ui.accent : ui.t2} strokeWidth={1.9} />
                  <span style={{ fontSize: 15, fontWeight: 550, color: view === a.id ? ui.accent : ui.t1, letterSpacing: "-0.015em" }}>{a.label}</span>
                </button>
              ))}
            </div>
          </div>
        </>,
        document.body
      )}
    </>
  );
}
