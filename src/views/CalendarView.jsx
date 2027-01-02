// ─── CALENDAR VIEW ────────────────────────────────────────────────────────────
import { useState, useCallback, useRef, memo } from "react";
import { AvvisoCopia } from "../components/AvvisoCopia.jsx";
import { AvvisoFine } from "../components/FineProtocollo.jsx";
import { useAppContext } from "../store/AppContext.jsx";
import { dayKey } from "../lib/schedule.js";
import { DayPager } from "../components/DayPager.jsx";
import { AnelloGiorno, LegendaAnelli, comeTesto } from "../components/AnelloGiorno.jsx";
import { anelliGiorno } from "../lib/anelliGiorno.js";
import { settimanaCorrente } from "../lib/progressoProtocollo.js";
import { getProtocollo } from "../data/protocols.js";
import { StorageWarningBanner } from "../components/StorageWarningBanner.jsx";
import { color, ui, TAP_MIN } from "../lib/tokens.js";
import { IconActivity } from "../components/icons.jsx";
import { ConfirmDialog } from "../components/ConfirmDialog.jsx";

// Cella giorno memoizzata: quando cambia il giorno selezionato si ri-renderizzano
// solo le 2 celle interessate (vecchia e nuova selezione), mai l'intera griglia.
// Tutte le props sono primitive così il confronto shallow di memo è affidabile.
// Alta 44 px: il minimo comodo per il dito, e il mese intero resta basso.
const DayCell = memo(function DayCell({ dkey, d, fondo, colore, peso, anelli, sel, onCellClick }) {
  return (
    <div onClick={() => onCellClick(dkey)}
      role="button" tabIndex={0} aria-label={`Giorno ${d}`} aria-current={sel ? "date" : undefined}
      onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onCellClick(dkey); } }}
      style={{ display: "flex", alignItems: "center", justifyContent: "center", height: TAP_MIN, cursor: "pointer" }}>
      <AnelloGiorno n={d} anelli={anelli} fondo={fondo} colore={colore} peso={peso} />
    </div>
  );
});

// Striscia settimanale mostrata a calendario chiuso: è quello che si guarda il
// 95% del tempo. Il giorno aperto è il disco pieno, oggi il numero acceso; attorno
// gli anelli (components/AnelloGiorno.jsx), gli stessi del mese.
//
// Il mese non c'è più: lo dice la data in testata, che è anche il tasto che
// apre il calendario. Prima era l'unico posto in cui leggerlo a pannello chiuso.
function WeekStrip({ selectedDay, todayKey, sessions, cardioLog, timerWodLog, testProgrammati, onSelect }) {
  const base = new Date((selectedDay || todayKey) + "T00:00:00");
  const monday = new Date(base);
  monday.setDate(base.getDate() - ((base.getDay() + 6) % 7));
  const labels = ["lun", "mar", "mer", "gio", "ven", "sab", "dom"];
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return { key: dayKey(d.getFullYear(), d.getMonth(), d.getDate()), n: d.getDate(), label: labels[i] };
  });
  return (
    <div style={{ borderBottom: `1px solid ${ui.hairline}`, marginBottom: 4 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", padding: "10px 4px" }}>
        {days.map(({ key, n, label }) => {
          const sess = sessions[key];
          const isSel = key === selectedDay;
          const isToday = key === todayKey;
          const anelli = comeTesto(anelliGiorno({ sess, cardioLog: cardioLog?.[key], timerWodLog: timerWodLog?.[key], test: testProgrammati?.[key], quando: key > todayKey ? "futuro" : key === todayKey ? "oggi" : "passato" }));
          return (
            <button key={key} onClick={() => onSelect(key)} aria-label={`Giorno ${n}`} aria-current={isSel ? "date" : undefined}
              style={{ background: "transparent", border: "none", cursor: "pointer", padding: 0, fontFamily: "inherit", display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
              <span style={{ fontSize: 13, fontWeight: isSel ? 600 : 450, color: isSel ? ui.accent : ui.t3, letterSpacing: "-0.01em" }}>{label}</span>
              <AnelloGiorno n={n} anelli={anelli}
                fondo={isSel ? ui.accent : undefined} colore={isSel ? "#1a1a00" : isToday ? ui.accent : anelli !== "||" ? ui.t1 : ui.t3} peso={isSel || isToday ? 700 : 400} />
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
    testProgrammati,
    setView,
    calMonth,
    setCalMonth,
    calOpen,
    setCalOpen,
    selectedDay,
    setSelectedDay,
    movingDay,
    setMovingDay,
    protocolState,
    moveSession,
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
  }, [selectedDay, setSelectedDay, setCalMonth]);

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
      // Anche un circuito o un cardio in programma è qualcosa: si chiede prima di scambiare
      const destHasData = dest?.sessione?.length > 0;
      if (destHasData) {
        setConfirmDlg({
          message: "Il giorno di destinazione ha già un allenamento. Vuoi scambiare le due sessioni?",
          confirmLabel: "Scambia", onConfirm: () => moveSession(movingDay, key),
        });
        return;
      }
      moveSession(movingDay, key);
    } else {
      setSelectedDay(key);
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
          style={{ display: "flex", alignItems: "center", justifyContent: "center", height: TAP_MIN }}>
          <span style={{ fontSize: 15, color: "#3A3A3C", letterSpacing: "-0.02em" }}>{d}</span>
        </div>
      );
    }

    const key = dayKey(y, m, d);
    const sess = sessions[key];
    const isToday = key === todayKey;
    const isSel = key === selectedDay;
    const isMoveSrc = key === movingDay;
    const isMoveTarget = movingDay && key !== movingDay;

    const anelli = comeTesto(anelliGiorno({ sess, cardioLog: cardioLog?.[key], timerWodLog: timerWodLog?.[key], test: testProgrammati?.[key], quando: key > todayKey ? "futuro" : key === todayKey ? "oggi" : "passato" }));

    // Come nella striscia: disco pieno = giorno aperto, numero acceso = oggi
    let fondo, colore = anelli === "||" ? "#A3A9B1" : "#F2F3F5", peso = 400;
    if (isMoveSrc) { fondo = "rgba(207,239,50,0.3)"; colore = color.accent; peso = 700; }
    else if (isSel) { fondo = "#CFEF32"; colore = "#1a1a00"; peso = 700; }
    else if (isToday) { colore = color.accent; peso = 700; }
    else if (isMoveTarget) fondo = "rgba(255,255,255,0.07)";

    return <DayCell key={key} dkey={key} d={d} fondo={fondo} colore={colore} peso={peso} anelli={anelli} sel={isSel} onCellClick={handleCellClick} />;
  };


  return (
    <div className="pb-cal-screen">
      <StorageWarningBanner />

      {/* ── Pannello controllo protocollo ────────────────────────────────── */}
      {!protocolState && Object.keys(sessions).length === 0 && (
        <div style={{ background: "#141416", borderRadius: 14, padding: "24px 18px", marginBottom: 14, border: "1px solid #2A2A2E", textAlign: "center" }}>
          <div style={{ marginBottom: 10, display: "flex", justifyContent: "center" }}><IconActivity size={34} color={color.accent} /></div>
          <div style={{ fontSize: 17, fontWeight: 700, color: "#F2F3F5", marginBottom: 6 }}>Benvenuto</div>
          <div style={{ fontSize: 13, color: "#A3A9B1", lineHeight: 1.5, marginBottom: 18, maxWidth: 300, margin: "0 auto 18px" }}>
            Crea il tuo primo protocollo: scegli esercizi, metodi e giorni, e l'app lo mette in calendario. Oppure aggiungi un esercizio al giorno e inizia subito.
          </div>
          <button onClick={() => setView("feedback")}
            style={{ background: "#CFEF32", color: "#242428", border: "none", borderRadius: 12, padding: "13px 24px", fontWeight: 700, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>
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
              const settDisplay = settimanaCorrente(sessions, protocolState);
              const totSett = proto ? proto.settimane * (protocolState.giri || 1) : "?";
              return (
                <button onClick={() => setView("feedback")}
                  style={{ width: "100%", margin: "0 0 8px", background: "#141416", border: "1px solid #2A2A2E", borderRadius: 10, padding: "9px 12px", display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontFamily: "inherit" }}>
                  <span style={{ width: 7, height: 7, borderRadius: "50%", background: sospeso ? "#F0883E" : "#CFEF32", flexShrink: 0 }} />
                  <span style={{ fontSize: 13, fontWeight: 700, color: "#F2F3F5", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", minWidth: 0, flex: 1, textAlign: "left" }}>
                    {proto?.nome || "Protocollo"} — Sett. {settDisplay}/{totSett}
                    {sospeso && <span style={{ color: "#F0883E", fontWeight: 600 }}> · In pausa</span>}
                  </span>
                  <span style={{ color: "#8B9199", fontSize: 15, lineHeight: 1, flexShrink: 0 }}>›</span>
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
                  <span onClick={() => setMovingDay(null)} style={{ color: "#A3A9B1", fontSize: 13, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" }}>Annulla</span>
                </div>
              );
            })()}

            {/* ── CALENDARIO — mese corrente, navigazione con i pulsanti ‹ › ── */}
            <div data-cal-grid onTouchStart={onCalTouchStart} onTouchEnd={onCalTouchEnd} style={{ marginBottom: 8 }}>
              {/* Titolo mese con frecce di navigazione */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingLeft: 8, paddingRight: 8, marginBottom: 8 }}>
                <button onClick={prevMonth} aria-label="Mese precedente" className="tocco tocco-largo" style={{ color: "#A3A9B1", fontSize: 20, fontWeight: 300, cursor: "pointer", background: "none", border: "none", padding: "4px 10px", fontFamily: "inherit", lineHeight: 1 }}>‹</button>
                <span style={{ color: "#F2F3F5", fontSize: 17, fontWeight: 500, letterSpacing: -0.3 }}>{monthNames[m]} {y}</span>
                <button onClick={nextMonth} aria-label="Mese successivo" className="tocco tocco-largo" style={{ color: "#A3A9B1", fontSize: 20, fontWeight: 300, cursor: "pointer", background: "none", border: "none", padding: "4px 10px", fontFamily: "inherit", lineHeight: 1 }}>›</button>
              </div>
              {/* Intestazione giorni della settimana, attaccata alla griglia */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", marginBottom: 4, padding: "0 4px" }}>
                {["lun","mar","mer","gio","ven","sab","dom"].map(dn => (
                  <div key={dn} style={{ textAlign: "center", fontSize: 13, color: "#A3A9B1", fontWeight: 400, paddingBottom: 2 }}>{dn}</div>
                ))}
              </div>
              {/* Griglia del mese */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", rowGap: 0, padding: "0 4px" }}>
                {weeks.flat().map((cell, ci) => renderCell(cell, ci))}
              </div>
              <LegendaAnelli />
            </div>
          </div>
          </div>

          {/* ── Striscia settimanale — solo a calendario chiuso ── */}
          {!calOpen && (
            <WeekStrip selectedDay={selectedDay} todayKey={todayKey} sessions={sessions} cardioLog={cardioLog} timerWodLog={timerWodLog} testProgrammati={testProgrammati}
              onSelect={key => { setSelectedDay(key); }} />
          )}

          {/* ── SCHEDA GIORNO — pager nativo (scroll-snap orizzontale + scroll
              verticale nativo per pagina). Nessun Pointer Event custom. ── */}
          {selectedDay === todayKey && !calOpen && <><AvvisoFine /><AvvisoCopia /></>}
          <DayPager selectedDay={selectedDay} onChangeDay={handleChangeDay} />

      </div>
      <ConfirmDialog open={!!confirmDlg} {...(confirmDlg || {})} onClose={() => setConfirmDlg(null)} />
    </div>
  );
}
