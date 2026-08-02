// ─── TOP BAR ──────────────────────────────────────────────────────────────────
// Solo la barra fissa in alto: logo, chip del timer attivo e azioni sul giorno.
// Nessun menu laterale e nessuna barra in basso — ogni sezione dell'app si
// raggiunge dai pulsanti del diario, che è la schermata di partenza.
import { useMemo, useState, useEffect, useSyncExternalStore } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { IconCalendar, IconMove, IconTrash, IconTimer } from "../components/icons.jsx";
import { getTimerSession, subscribeTimerSession } from "../lib/timerStore.js";

export function BottomNav() {
  const {
    view,
    setView,
    selectedDay,
    calOpen,
    setCalOpen,
    goToday,
    setMovingDay,
    setLogExpanded,
    confirmDeleteCycle,
    setConfirmDeleteCycle,
    removeSession,
  } = useAppContext();
  const timerSession = useSyncExternalStore(subscribeTimerSession, getTimerSession);

  // Live tick for the floating timer chip — drives re-render every 500ms
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!timerSession || timerSession.fermato != null || view === "timer") return;
    const id = setInterval(() => setTick(x => x + 1), 500);
    return () => clearInterval(id);
  }, [timerSession, view]);

  const timerDisplay = useMemo(() => {
    if (!timerSession) return null;
    const { mode, cfg, startTs, pausedAt, fermato } = timerSession;
    if (startTs == null) return "▶"; // armato, in attesa del tap "tocca per iniziare"
    const elapsed = fermato != null ? fermato : pausedAt != null ? pausedAt : (Date.now() - startTs) / 1000;
    const t = elapsed;
    const fmt = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, Math.floor(s)) % 60).padStart(2, "0")}`;

    if (t < 0) return fmt(Math.ceil(-t));
    if (mode === "amrap") return fmt(Math.max(0, cfg.amrapMin * 60 - t));
    if (mode === "fortime") return fmt(t);
    if (mode === "emom") {
      const total = cfg.emomRounds * cfg.emomIntSec;
      return fmt(Math.max(0, cfg.emomIntSec - (t % cfg.emomIntSec)));
    }
    if (mode === "tabata") {
      const ciclo = cfg.tabWorkSec + cfg.tabRestSec;
      const inCiclo = t % ciclo;
      return fmt(Math.max(0, (inCiclo < cfg.tabWorkSec ? cfg.tabWorkSec : ciclo) - inCiclo));
    }
    if (mode === "deathby") return fmt(Math.max(0, cfg.dbIntSec - (t % cfg.dbIntSec)));
    return null;
  }, [timerSession, timerSession?.pausedAt, timerSession?.fermato, tick]);

  // Tornare al diario: il logo in alto a sinistra fa da pulsante casa.
  const goDiario = () => { setView("calendar"); goToday(); };

  // Fuori dal diario la barra non c'è: ogni vista ha già il proprio titolo, e una
  // fascia col logo ripetuta ovunque toglierebbe solo altezza utile. Resta però il
  // chip del timer, che deve poter riportare al cronometro da qualunque schermata:
  // qui galleggia da solo, senza la barra sotto.
  if (view !== "calendar") {
    if (!timerSession || view === "timer") return null;
    return (
      <button onClick={() => setView("timer")} aria-label="Timer attivo"
        style={{ position: "fixed", zIndex: 320, top: "calc(env(safe-area-inset-top, 0px) + 8px)", right: 12, display: "flex", alignItems: "center", gap: 5, height: 28, padding: "0 10px", background: "#0d0d0f", border: `1px solid ${timerSession.colore || "#2DD4BF"}`, borderRadius: 14, cursor: "pointer", fontFamily: "inherit", animation: timerSession.pausedAt == null && timerSession.fermato == null ? "timerPulse 2s ease-in-out infinite" : "none" }}>
        <IconTimer size={13} color={timerSession.colore || "#2DD4BF"} />
        <span style={{ fontSize: 11, fontWeight: 900, color: timerSession.colore || "#2DD4BF", fontVariantNumeric: "tabular-nums", letterSpacing: 0.3 }}>
          {timerSession.pausedAt != null ? "⏸ " : ""}{timerDisplay || timerSession.label || "TIMER"}
        </span>
      </button>
    );
  }

  return (
    <>
      {/* Top bar fissa */}
      <div style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 320, height: "var(--topbar-h)", background: "#0d0d0f", borderBottom: "1px solid #1e1e22" }}>
        <div style={{ maxWidth: 480, margin: "0 auto", height: "100%", paddingTop: "env(safe-area-inset-top, 0px)", display: "flex", alignItems: "center", padding: "env(safe-area-inset-top, 0px) 14px 0", boxSizing: "border-box" }}>
          <button onClick={goDiario} aria-label="Vai al diario"
            style={{ fontFamily: "var(--font-display)", fontSize: 20, fontWeight: 600, color: "#fff", letterSpacing: 0.5, background: "transparent", border: "none", padding: 0, cursor: "pointer", flexShrink: 0 }}>
            S&amp;C
          </button>
          {/* Chip timer attivo: visibile ovunque con countdown live */}
          {timerSession && view !== "timer" && (
            <button onClick={() => setView("timer")} aria-label="Timer attivo"
              style={{ display: "flex", alignItems: "center", gap: 5, height: 28, marginLeft: 10, padding: "0 10px", background: `${timerSession.colore || "#2DD4BF"}16`, border: `1px solid ${timerSession.colore || "#2DD4BF"}`, borderRadius: 14, cursor: "pointer", fontFamily: "inherit", flexShrink: 0, animation: timerSession.pausedAt == null && timerSession.fermato == null ? "timerPulse 2s ease-in-out infinite" : "none" }}>
              <IconTimer size={13} color={timerSession.colore || "#2DD4BF"} />
              <span style={{ fontSize: 11, fontWeight: 900, color: timerSession.colore || "#2DD4BF", fontVariantNumeric: "tabular-nums", letterSpacing: 0.3 }}>
                {timerSession.pausedAt != null ? "⏸ " : ""}{timerDisplay || timerSession.label || "TIMER"}
              </span>
            </button>
          )}
          {/* Barra azioni calendario — solo su homepage con giorno selezionato */}
          {view === "calendar" && selectedDay && (
            <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 3 }}>
              <button onClick={() => setCalOpen(o => !o)} aria-label={calOpen ? "Chiudi calendario" : "Apri calendario"}
                style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 32, height: 32, background: "transparent", border: "none", color: calOpen ? "#CFEF32" : "#bbb", cursor: "pointer", borderRadius: 8 }}>
                <IconCalendar size={17} />
              </button>
              <button onClick={goToday}
                style={{ height: 32, background: "#3FB950", color: "#fff", fontSize: 12, fontWeight: 700, padding: "0 12px", borderRadius: 8, cursor: "pointer", border: "none", fontFamily: "inherit", whiteSpace: "nowrap" }}>
                Oggi
              </button>
              <button onClick={() => { setMovingDay(selectedDay); setLogExpanded(null); }} aria-label="Sposta allenamento"
                style={{ display: "flex", alignItems: "center", gap: 4, height: 32, background: "transparent", border: "1px solid #3A3A40", color: "#CFEF32", fontSize: 12, fontWeight: 700, padding: "0 10px", borderRadius: 8, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}>
                <IconMove size={14} /> Sposta
              </button>
              {confirmDeleteCycle === "sess:" + selectedDay ? (
                <>
                  <button onClick={() => { removeSession(selectedDay); setConfirmDeleteCycle(null); }}
                    style={{ height: 32, marginLeft: 4, background: "#F85149", border: "none", color: "#fff", fontSize: 12, fontWeight: 700, padding: "0 14px", borderRadius: 8, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}>
                    Sì
                  </button>
                  <button onClick={() => setConfirmDeleteCycle(null)}
                    style={{ height: 32, background: "transparent", border: "1px solid #3A3A40", color: "#aaa", fontSize: 12, fontWeight: 700, padding: "0 14px", borderRadius: 8, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}>
                    No
                  </button>
                </>
              ) : (
                <button onClick={() => setConfirmDeleteCycle("sess:" + selectedDay)} aria-label="Elimina allenamento"
                  style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 32, marginLeft: 4, background: "transparent", border: "none", color: "#777", padding: "0 6px", borderRadius: 8, cursor: "pointer" }}>
                  <IconTrash size={17} />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

    </>
  );
}
