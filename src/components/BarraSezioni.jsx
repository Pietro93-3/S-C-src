// ─── BARRA DELLE SEZIONI ──────────────────────────────────────────────────────
// Barra fissa in basso, cinque posti. Prima non esisteva: ogni sezione si
// raggiungeva dai pulsanti in fondo alla scheda del giorno, che scorrevano via
// insieme al contenuto. Da Progressi non c'era modo di arrivare a Nutrizione
// senza tornare prima al diario.
//
// IL POSTO CENTRALE È IL TIMER, in rilievo. È la cosa che si lancia fra una
// serie e l'altra, in piedi, con una mano: sta dove arriva il pollice senza
// spostare la presa. Quando un cronometro gira mostra il tempo al posto
// dell'icona — ed è per questo che il chip che galleggiava sull'angolo in alto
// a destra di ogni schermata non serve più.
//
// PERCHÉ SOLO CINQUE. "Condizionamento" da solo vuole circa 85 px di etichetta;
// su 375 px divisi per sei ne restano 62. Condizionamento, Protocolli e Backup
// stanno dietro "Altro": un tocco in più, ma nessuna etichetta troncata.
import { useState, useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useAppContext } from "../store/AppContext.jsx";
import { getTimerSession, subscribeTimerSession } from "../lib/timerStore.js";
import { tempoTimer, timerInCorso } from "../lib/etichettaTimer.js";
import { ui } from "../lib/tokens.js";
import { IconCalendar, IconAndamento, IconTimer, IconFlame, IconDots, IconPulse, IconScheda, IconEsporta } from "./icons.jsx";

export function BarraSezioni({ menuAltro, setMenuAltro }) {
  const { view, setView, goToday, setShowBackup, setBackupMsg, setRestoreConfirm } = useAppContext();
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

  const voci = [
    { id: "calendar",   Icon: IconCalendar,  label: "Diario",     vai: () => { setView("calendar"); goToday(); } },
    { id: "dashboard",  Icon: IconAndamento, label: "Progressi",  vai: () => setView("dashboard") },
    { id: "nutrizione", Icon: IconFlame,     label: "Nutrizione", vai: () => setView("nutrizione") },
  ];
  const altre = [
    { id: "conditioning", Icon: IconPulse,   label: "Condizionamento", vai: () => setView("conditioning") },
    { id: "feedback",     Icon: IconScheda,  label: "Protocolli",      vai: () => setView("feedback") },
    { id: "backup",       Icon: IconEsporta, label: "Backup",          vai: () => { setShowBackup(true); setBackupMsg(null); setRestoreConfirm(null); } },
  ];
  // "Altro" resta acceso finché sei dentro una delle sue destinazioni: senza,
  // da Condizionamento nessuna delle cinque voci sarebbe attiva e la barra
  // direbbe che non sei da nessuna parte.
  const inAltro = altre.some(a => a.id === view);

  const Voce = ({ Icon, label, attivo, onClick }) => (
    <button onClick={onClick} aria-current={attivo ? "page" : undefined}
      style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, background: "transparent", border: "none", padding: "2px 0", cursor: "pointer", fontFamily: "inherit", minWidth: 0 }}>
      <Icon size={21} color={attivo ? ui.accent : ui.t3} strokeWidth={1.9} />
      <span style={{ fontSize: 12, fontWeight: attivo ? 600 : 450, color: attivo ? ui.accent : ui.t3, letterSpacing: "-0.01em", whiteSpace: "nowrap" }}>{label}</span>
    </button>
  );

  return (
    <>
      <nav aria-label="Sezioni"
        style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 300, maxWidth: 480, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "flex-end", background: ui.card, borderTop: `1px solid ${ui.hairline}`, height: "var(--navbar-h)", boxSizing: "border-box", padding: `10px 4px calc(13px + env(safe-area-inset-bottom, 0px))` }}>
          {voci.slice(0, 2).map(v => (
            <Voce key={v.id} Icon={v.Icon} label={v.label} attivo={view === v.id && !inAltro} onClick={v.vai} />
          ))}

          {/* Tasto centrale: cerchio pieno che sporge sopra la barra. È l'unico
              punto dell'app dove l'accento occupa un'area piena in modo fisso —
              speso su ciò che si tocca con le mani occupate. */}
          <button onClick={() => setView("timer")} aria-label={inCorso ? `Timer in corso, ${tempo}` : "Timer"} aria-current={view === "timer" ? "page" : undefined}
            style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 5, background: "transparent", border: "none", padding: 0, cursor: "pointer", fontFamily: "inherit" }}>
            <span style={{ width: 52, height: 52, borderRadius: "50%", marginTop: -27, background: ui.accent, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, animation: inCorso ? "timerPulse 2s ease-in-out infinite" : "none" }}>
              {sessione && tempo
                ? <span style={{ fontSize: tempo.length > 4 ? 14 : 16, fontWeight: 700, color: "#1a1a00", fontVariantNumeric: "tabular-nums", letterSpacing: "-0.02em" }}>{tempo}</span>
                : <IconTimer size={24} color="#1a1a00" />}
            </span>
            <span style={{ fontSize: 12, fontWeight: view === "timer" ? 600 : 450, color: view === "timer" ? ui.accent : ui.t3, letterSpacing: "-0.01em" }}>Timer</span>
          </button>

          <Voce Icon={voci[2].Icon} label={voci[2].label} attivo={view === voci[2].id} onClick={voci[2].vai} />
          <Voce Icon={IconDots} label="Altro" attivo={inAltro || menuAltro} onClick={() => setMenuAltro(v => !v)} />
        </div>
      </nav>

      {menuAltro && createPortal(
        <>
          <div onClick={() => setMenuAltro(false)}
            style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 340 }} />
          <div data-foglio-altro="true" style={{ position: "fixed", left: 0, right: 0, bottom: "calc(78px + env(safe-area-inset-bottom, 0px))", maxWidth: 480, margin: "0 auto", zIndex: 341, padding: "0 12px", boxSizing: "border-box" }}>
            <div style={{ background: ui.card2, borderRadius: 22, padding: 8, boxShadow: "0 20px 60px rgba(0,0,0,0.6)" }}>
              {altre.map(a => (
                <button key={a.id} onClick={() => { setMenuAltro(false); a.vai(); }}
                  style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", background: view === a.id ? "rgba(255,255,255,0.05)" : "transparent", border: "none", borderRadius: 15, padding: "14px 14px", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
                  <a.Icon size={20} color={view === a.id ? ui.accent : ui.t2} strokeWidth={1.9} />
                  <span style={{ fontSize: 15.5, fontWeight: 550, color: view === a.id ? ui.accent : ui.t1, letterSpacing: "-0.015em" }}>{a.label}</span>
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
