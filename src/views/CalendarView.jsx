// ─── CALENDAR VIEW ────────────────────────────────────────────────────────────
import { useEffect, useState, useCallback, useRef, memo } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { dayKey } from "../lib/schedule.js";
import { DayPager } from "../components/DayPager.jsx";
import { getProtocollo } from "../data/protocols.js";
import { StorageWarningBanner } from "../components/StorageWarningBanner.jsx";
import { color } from "../lib/tokens.js";
import { IconActivity, IconCalendar, IconMove, IconTrash } from "../components/icons.jsx";
import { ConfirmDialog } from "../components/ConfirmDialog.jsx";

// Cella giorno memoizzata: quando cambia il giorno selezionato si ri-renderizzano
// solo le 2 celle interessate (vecchia e nuova selezione), mai l'intera griglia.
// Tutte le props sono primitive così il confronto shallow di memo è affidabile.
// Linguaggio dei segni sotto il numero: anello vuoto = in programma, pallino
// pieno = fatto. Il colore distingue solo il tipo (lime = allenamento, blu = test).
// dotsStr codifica ogni segno come "ring:<colore>" (anello) o "<colore>" (pieno).
const DayCell = memo(function DayCell({ dkey, d, circleBg, circleBorder, numColor, numWeight, hasDots, dotsStr, onCellClick }) {
  return (
    <div onClick={() => onCellClick(dkey)}
      role="button" tabIndex={0} aria-label={`Giorno ${d}`}
      onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onCellClick(dkey); } }}
      style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-start",
        paddingTop: 4, paddingBottom: 8, cursor: "pointer", position: "relative" }}>
      <div style={{
        width: 36, height: 36, borderRadius: "50%",
        background: circleBg,
        border: circleBorder ? `1.5px solid ${circleBorder}` : "none",
        boxSizing: "border-box",
        display: "flex", alignItems: "center", justifyContent: "center",
        transition: "background 100ms ease-out",
      }}>
        <span style={{ fontSize: 17, fontWeight: numWeight, color: numColor, letterSpacing: -0.3 }}>{d}</span>
      </div>
      {hasDots && (
        <div style={{ display: "flex", gap: 3, marginTop: 3 }}>
          {dotsStr.split("|").map((c, di) => c.startsWith("ring:") ? (
            <span key={di} style={{ width: 5, height: 5, borderRadius: "50%", border: `1px solid ${c.slice(5)}`, boxSizing: "border-box", display: "block", flexShrink: 0 }} />
          ) : (
            <span key={di} style={{ width: 5, height: 5, borderRadius: "50%", background: c, display: "block", flexShrink: 0 }} />
          ))}
        </div>
      )}
    </div>
  );
});

// Striscia settimanale compatta mostrata quando il calendario è collassato:
// dà contesto (che settimana/giorno sto guardando) e navigazione rapida senza
// dover riaprire il calendario intero.
function WeekStrip({ selectedDay, todayKey, sessions, cardioLog, timerWodLog, onSelect }) {
  const base = new Date((selectedDay || todayKey) + "T00:00:00");
  const monday = new Date(base);
  monday.setDate(base.getDate() - ((base.getDay() + 6) % 7));
  const labels = ["LUN", "MAR", "MER", "GIO", "VEN", "SAB", "DOM"];
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return { key: dayKey(d.getFullYear(), d.getMonth(), d.getDate()), n: d.getDate(), label: labels[i] };
  });
  // Mese di riferimento della settimana (dal giovedì, il giorno "dominante"):
  // a calendario chiuso è l'unico posto dove si vede in che mese si sta navigando.
  const giovedi = new Date(monday); giovedi.setDate(monday.getDate() + 3);
  const mesi = ["Gennaio","Febbraio","Marzo","Aprile","Maggio","Giugno","Luglio","Agosto","Settembre","Ottobre","Novembre","Dicembre"];
  const meseLabel = `${mesi[giovedi.getMonth()]}${giovedi.getFullYear() !== new Date().getFullYear() ? ` ${giovedi.getFullYear()}` : ""}`;
  return (
    <div style={{ borderBottom: "1px solid #1e1e22", marginBottom: 4 }}>
      <div style={{ fontSize: 10, fontWeight: 700, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.8, padding: "8px 10px 0" }}>
        {meseLabel}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", padding: "4px 4px 6px" }}>
        {days.map(({ key, n, label }) => {
          const sess = sessions[key];
          const isSel = key === selectedDay;
          const isToday = key === todayKey;
          // Giorni futuri sempre "in programma" (anello), mai verdi — vedi griglia mese
          const done = key <= todayKey && sess && (
            sess.sessione?.some(e => e.serie?.some(s => Number(s.kg) > 0)) ||
            sess.testCompletato || sess.loggato || sess.notaLibera
          );
          return (
            <button key={key} onClick={() => onSelect(key)} aria-label={`Giorno ${n}`}
              style={{ background: "transparent", border: "none", cursor: "pointer", padding: 0, fontFamily: "inherit", display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
              <span style={{ fontSize: 9, fontWeight: 700, color: isSel ? "#a8c22c" : "#71717A", letterSpacing: 0.5 }}>{label}</span>
              <span style={{
                width: 26, height: 26, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 14, fontWeight: isSel || isToday ? 700 : 400,
                background: isSel ? "#CFEF32" : "transparent",
                color: isSel ? "#1a1a00" : isToday ? "#CFEF32" : sess ? "#ddd" : "#71717A",
              }}>{n}</span>
              {/* Stesso linguaggio della griglia: anello = in programma, pieno = fatto, teal = timer, rosso = cardio */}
              <span style={{ display: "flex", gap: 3, height: 5 }}>
                {sess && (
                  <span style={{
                    width: 5, height: 5, borderRadius: "50%", boxSizing: "border-box",
                    background: done ? "#3FB950" : "transparent",
                    border: !done ? "1px solid rgba(207,239,50,0.7)" : "none",
                    display: "block", flexShrink: 0,
                  }} />
                )}
                {(timerWodLog?.[key] || []).length > 0 && (
                  <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#2DD4BF", display: "block", flexShrink: 0 }} />
                )}
                {((cardioLog?.[key] || []).length > 0 || sess?.sessione?.some(e => e.enduranceData)) && (
                  <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#F85149", display: "block", flexShrink: 0 }} />
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function CalendarView() {
  const {
    sessions,
    cardioLog,
    timerWodLog,
    setView,
    setLogExpanded,
    calMonth,
    setCalMonth,
    calOpen,
    setCalOpen,
    selectedDay,
    setSelectedDay,
    movingDay,
    setMovingDay,
    protocolState,
    sospendiProtocollo,
    riprendiProtocollo,
    cancellaProtocollo,
    moveSession,
    goToday,
    confirmDeleteCycle,
    setConfirmDeleteCycle,
    removeSession,
  } = useAppContext();
  const { y, m } = calMonth;

  const [confirmDlg, setConfirmDlg] = useState(null); // conferme in-app (sostituto di window.confirm)

  const monthNames = ["Gennaio","Febbraio","Marzo","Aprile","Maggio","Giugno","Luglio","Agosto","Settembre","Ottobre","Novembre","Dicembre"];
  const firstDay = new Date(y, m, 1);
  const startWeekday = (firstDay.getDay() + 6) % 7; // lun=0
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const todayKey = (() => { const d = new Date(); return dayKey(d.getFullYear(), d.getMonth(), d.getDate()); })();

  const daysInPrevMonth = new Date(y, m, 0).getDate();
  const cells = [];
  for (let i = 0; i < startWeekday; i++) cells.push({ d: daysInPrevMonth - startWeekday + 1 + i, otherMonth: true });
  for (let d = 1; d <= daysInMonth; d++) cells.push({ d, otherMonth: false });

  const prevMonth = () => setCalMonth(m === 0 ? { y: y - 1, m: 11 } : { y, m: m - 1 });
  const nextMonth = () => setCalMonth(m === 11 ? { y: y + 1, m: 0 } : { y, m: m + 1 });

  // Swipe orizzontale sulla griglia del mese: stesso gesto del pager dei giorni.
  // Soglia 50px e prevalenza netta sull'asse X per non rubare lo scroll verticale.
  const swipeStart = useRef(null);
  const onCalTouchStart = e => { swipeStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
  const onCalTouchEnd = e => {
    const t = swipeStart.current;
    swipeStart.current = null;
    if (!t) return;
    const dx = e.changedTouches[0].clientX - t.x;
    const dy = e.changedTouches[0].clientY - t.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx < 0) nextMonth(); else prevMonth();
    }
  };

  // Cambio giorno dal pager (swipe orizzontale nativo) o programmatico: aggiorna
  // il giorno selezionato di ±1 e allinea il mese del calendario, che osserva.
  const handleChangeDay = useCallback((delta) => {
    if (!selectedDay) return;
    const [yy, mm, dd] = selectedDay.split("-").map(Number);
    const d = new Date(yy, mm - 1, dd + delta);
    setSelectedDay(dayKey(d.getFullYear(), d.getMonth(), d.getDate()));
    setCalMonth({ y: d.getFullYear(), m: d.getMonth() });
    setLogExpanded(null);
  }, [selectedDay, setSelectedDay, setCalMonth, setLogExpanded]);

  // Settimane (righe da 7) — riempi la fine con giorni del mese successivo
  const weeks = [];
  let nextD = 1;
  for (let i = 0; i < cells.length; i += 7) {
    const w = cells.slice(i, i + 7);
    while (w.length < 7) { w.push({ d: nextD++, otherMonth: true }); }
    weeks.push(w);
  }

  // Click su una cella del calendario. useCallback: identità stabile finché non
  // cambiano i dati da cui dipende, così le DayCell memoizzate non si ri-renderizzano.
  const handleCellClick = useCallback((key) => {
    if (movingDay) {
      if (key === movingDay) { setMovingDay(null); return; }
      const dest = sessions[key];
      const destHasData = dest?.sessione?.some(ex => ex.serie?.some(s => Number(s.kg) > 0));
      if (destHasData) {
        setConfirmDlg({
          message: "Il giorno di destinazione ha già un allenamento. Vuoi scambiare le due sessioni?",
          confirmLabel: "Scambia", onConfirm: () => moveSession(movingDay, key),
        });
        return;
      }
      moveSession(movingDay, key);
    } else {
      setSelectedDay(key); setLogExpanded(null);
      // Toccando un giorno il calendario si chiude e mostra la scheda (stile iOS).
      if (calOpen && setCalOpen) setCalOpen(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [movingDay, sessions, calOpen, moveSession]);

  const renderCell = ({ d, otherMonth }, i) => {
    // Giorni altri mesi: grigio scuro come Apple
    if (otherMonth) {
      return (
        <div key={`om-${i}`}
          style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-start", paddingTop: 4, paddingBottom: 8 }}>
          <div style={{ width: 36, height: 36, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ fontSize: 17, fontWeight: 400, color: "#3A3A3C", letterSpacing: -0.3 }}>{d}</span>
          </div>
        </div>
      );
    }

    const key = dayKey(y, m, d);
    const sess = sessions[key];
    const isToday = key === todayKey;
    const isSel = key === selectedDay;
    const isMoveSrc = key === movingDay;
    const isMoveTarget = movingDay && key !== movingDay;

    const isProtocolSess = sess?.fromProtocol && !sess.sessione?.some(e => e.serie?.length > 0);
    // I giorni futuri sono sempre "in programma" (anello), mai verdi: i protocolli
    // precompilano i kg, ma un allenamento non ancora arrivato non è eseguito
    const isCompleted = key <= todayKey && sess && (
      sess.sessione?.some(e => e.serie?.some(s => Number(s.kg) > 0))
    );

    // ── Stile Apple Calendar ──────────────────────────────────────────────────
    // Oggi = cerchio lime pieno. Selezionato = anello lime (non compete con oggi).
    let circleBg = "transparent";
    let circleBorder = null;
    let numColor = "#8E8E93";
    let numWeight = 400;

    if (isMoveSrc) {
      circleBg = "rgba(207,239,50,0.3)";
      numColor = color.accent; numWeight = 600;
    } else if (isSel && isToday) {
      circleBg = "#CFEF32";
      numColor = "#1a1a00"; numWeight = 700;
    } else if (isSel) {
      circleBorder = "#CFEF32";
      numColor = "#fff"; numWeight = 600;
    } else if (isToday) {
      circleBg = "#CFEF32";
      numColor = "#1a1a00"; numWeight = 700;
    } else if (isCompleted) {
      numColor = "#ffffff"; numWeight = 400;
    } else if (isProtocolSess) {
      numColor = "#ebebf5"; numWeight = 400;
    } else if (isMoveTarget) {
      circleBg = "rgba(255,255,255,0.07)";
      numColor = "#aeaeb2";
    }

    // Segni per giorno: pieno verde = pesi fatti; anello lime = allenamento in
    // programma; anello blu = test in programma; pieno rosso = cardio loggato.
    // Pesi e cardio convivono: due pallini affiancati.
    const isPlanned = isProtocolSess || (sess?.groups?.length > 0 && !isCompleted);
    // Rosso anche per le sessioni aerobiche aggiunte alla scheda (enduranceData):
    // sono giornate di allenamento pur senza serie coi pesi
    const hasCardio = (cardioLog?.[key] || []).length > 0 || !!sess?.sessione?.some(e => e.enduranceData);
    const hasTimerWod = (timerWodLog?.[key] || []).length > 0;
    const dots = [];
    if (isCompleted) dots.push("#3FB950");
    else if (sess && isPlanned) dots.push("ring:rgba(207,239,50,0.7)");
    if (hasTimerWod) dots.push("#2DD4BF");
    if (hasCardio) dots.push("#F85149");
    const hasDots = dots.length > 0;
    const dotsStr = dots.join("|");

    return (
      <DayCell key={key} dkey={key} d={d}
        circleBg={circleBg} circleBorder={circleBorder} numColor={numColor} numWeight={numWeight}
        hasDots={hasDots} dotsStr={dotsStr}
        onCellClick={handleCellClick} />
    );
  };


  return (
    <div className="pb-cal-screen">
      <StorageWarningBanner />

      {/* ── Pannello controllo protocollo ────────────────────────────────── */}
      {!protocolState && Object.keys(sessions).length === 0 && (
        <div style={{ background: "#141416", borderRadius: 14, padding: "24px 18px", marginBottom: 14, border: "1px solid #2A2A2E", textAlign: "center" }}>
          <div style={{ marginBottom: 10, display: "flex", justifyContent: "center" }}><IconActivity size={34} color={color.accent} /></div>
          <div style={{ fontSize: 17, fontWeight: 800, color: "#fff", marginBottom: 6 }}>Benvenuto</div>
          <div style={{ fontSize: 13, color: "#aaa", lineHeight: 1.5, marginBottom: 18, maxWidth: 300, margin: "0 auto 18px" }}>
            Crea il tuo primo protocollo: scegli il livello e i giorni, e l'app ti prepara il calendario di allenamento.
          </div>
          <button onClick={() => setView("feedback")}
            style={{ background: "#CFEF32", color: "#242428", border: "none", borderRadius: 12, padding: "13px 24px", fontWeight: 800, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
            Inizia qui
          </button>
        </div>
      )}


      {/* ── CONTENITORE: calendario collassabile (sopra) + scheda scrollabile (sotto) ──
          Architettura semplice: niente track traslato, niente will-change, niente
          altezze calcolate via JS. Il calendario è un pannello con max-height animata;
          la scheda è uno scroller nativo indipendente (flex:1, overflow-y:auto). */}
      <div style={{ position: "relative", overflow: "hidden", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>

        {/* ── CALENDARIO collassabile ── */}
        <div style={{ flex: "0 0 auto", maxHeight: calOpen ? "70vh" : "0px", overflow: "hidden", transition: "max-height 320ms cubic-bezier(0.22,1,0.36,1)" }}>
          <div style={{ paddingTop: 14 }}>
            {/* Stato protocollo: riga informativa compatta. La gestione (sospendi,
                riprendi, cancella) vive nella schermata Protocolli — qui solo il
                colpo d'occhio e il tap per arrivarci. */}
            {protocolState && (() => {
              const proto = getProtocollo(protocolState.protocolloId);
              const sospeso = protocolState.sospeso;
              const settDisplay = (protocolState.settimanaRipresa || 0) + 1;
              const totSett = proto?.settimane || "?";
              return (
                <button onClick={() => setView("feedback")}
                  style={{ width: "100%", margin: "0 0 8px", background: "#141416", border: "1px solid #2A2A2E", borderRadius: 10, padding: "9px 12px", display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontFamily: "inherit" }}>
                  <span style={{ width: 7, height: 7, borderRadius: "50%", background: sospeso ? "#F0883E" : "#CFEF32", flexShrink: 0 }} />
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: "#ccc", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", minWidth: 0, flex: 1, textAlign: "left" }}>
                    {proto?.nome || "Protocollo"} — Sett. {settDisplay}/{totSett}
                    {sospeso && <span style={{ color: "#F0883E", fontWeight: 600 }}> · In pausa</span>}
                  </span>
                  <span style={{ color: "#5f5e5a", fontSize: 16, lineHeight: 1, flexShrink: 0 }}>›</span>
                </button>
              );
            })()}
            {/* Banner modalità spostamento */}
            {movingDay && (() => {
              const [, sm, sd] = movingDay.split("-");
              return (
                <div style={{ background: "rgba(207,240,50,0.15)", border: "1px solid rgba(207,240,50,0.5)", borderRadius: 10, padding: "10px 14px", marginBottom: 12, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                  <span style={{ color: "#CFEF32", fontSize: 13, fontWeight: 600, lineHeight: 1.4 }}>
                    Sposto l'allenamento del <b>{sd}/{sm}</b>: tocca il giorno di destinazione.
                  </span>
                  <span onClick={() => setMovingDay(null)} style={{ color: "#aaa", fontSize: 12, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" }}>Annulla</span>
                </div>
              );
            })()}

            {/* ── CALENDARIO — mese corrente, navigazione con i pulsanti ‹ › ── */}
            <div data-cal-grid onTouchStart={onCalTouchStart} onTouchEnd={onCalTouchEnd} style={{ marginBottom: 8 }}>
              {/* Titolo mese con frecce di navigazione */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingLeft: 8, paddingRight: 8, marginBottom: 8 }}>
                <button onClick={prevMonth} aria-label="Mese precedente" style={{ color: "#8E8E93", fontSize: 22, fontWeight: 300, cursor: "pointer", background: "none", border: "none", padding: "4px 10px", fontFamily: "inherit", lineHeight: 1 }}>‹</button>
                <span style={{ color: "#fff", fontSize: 18, fontWeight: 500, letterSpacing: -0.3 }}>{monthNames[m]} {y}</span>
                <button onClick={nextMonth} aria-label="Mese successivo" style={{ color: "#8E8E93", fontSize: 22, fontWeight: 300, cursor: "pointer", background: "none", border: "none", padding: "4px 10px", fontFamily: "inherit", lineHeight: 1 }}>›</button>
              </div>
              {/* Intestazione giorni della settimana, attaccata alla griglia */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", marginBottom: 4, padding: "0 4px" }}>
                {["lun","mar","mer","gio","ven","sab","dom"].map(dn => (
                  <div key={dn} style={{ textAlign: "center", fontSize: 13, color: "#8E8E93", fontWeight: 400, paddingBottom: 2 }}>{dn}</div>
                ))}
              </div>
              {/* Griglia del mese */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", rowGap: 0, padding: "0 4px" }}>
                {weeks.flat().map((cell, ci) => renderCell(cell, ci))}
              </div>
            </div>
          </div>
          </div>

          {/* ── Striscia settimanale — solo a calendario chiuso ── */}
          {!calOpen && (
            <WeekStrip selectedDay={selectedDay} todayKey={todayKey} sessions={sessions} cardioLog={cardioLog} timerWodLog={timerWodLog}
              onSelect={key => { setSelectedDay(key); setLogExpanded(null); }} />
          )}

          {/* ── SCHEDA GIORNO — pager nativo (scroll-snap orizzontale + scroll
              verticale nativo per pagina). Nessun Pointer Event custom. ── */}
          <DayPager selectedDay={selectedDay} onChangeDay={handleChangeDay} />

      </div>
      <ConfirmDialog open={!!confirmDlg} {...(confirmDlg || {})} onClose={() => setConfirmDlg(null)} />
    </div>
  );
}
