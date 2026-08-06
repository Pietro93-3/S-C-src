import { useState, useEffect, useRef } from "react";
import { AppErrorBoundary } from "./components/ErrorBoundary.jsx";
import { LastTimeModal, ExNoteModal } from "./components/Modals.jsx";
import { NuovoProtocolloView } from "./components/OnboardingView.jsx";
import { BottomNav } from "./views/BottomNav.jsx";
import { BarraSezioni } from "./components/BarraSezioni.jsx";
import { StorageWarningBanner } from "./components/StorageWarningBanner.jsx";
import { IconTrash } from "./components/icons.jsx";
import { SetPopup } from "./components/SetPopup.jsx";
import { SelettoreEsercizi } from "./components/SelettoreEsercizi.jsx";
import { CardioModal } from "./components/CardioModal.jsx";
import { CopyFromModal } from "./components/CopyFromModal.jsx";
import { OperatorSetupView } from "./views/OperatorSetupView.jsx";
import { Dashboard } from "./views/Dashboard.jsx";
import { CalendarView } from "./views/CalendarView.jsx";
import { ExercisesView } from "./views/ExercisesView.jsx";
import { ConditioningView } from "./views/ConditioningView.jsx";
import { SeView } from "./views/SeView.jsx";
import { NutritionView } from "./views/NutritionView.jsx";
import { TimerView } from "./views/TimerView.jsx";
import { ZuluSetupView } from "./views/ZuluSetupView.jsx";
import { SchemaSetupView } from "./views/SchemaSetupView.jsx";
import { KratosSetupView } from "./views/KratosSetupView.jsx";
import { BloccoBaseSetupView } from "./views/BloccoBaseSetupView.jsx";
import { WorkCapacitySetupView } from "./views/WorkCapacitySetupView.jsx";
import { IpertrofiaSetupView } from "./views/IpertrofiaSetupView.jsx";
import { FrSetupView } from "./views/FrSetupView.jsx";
import { SuperProgramSetupView } from "./views/SuperProgramSetupView.jsx";
import { TestMaxView } from "./views/TestMaxView.jsx";
import { DebugGestureHUD } from "./components/DebugGestureHUD.jsx";
import { useAppState } from "./store/useAppState.js";
import { AppContext } from "./store/AppContext.jsx";
import { buildBackup, backupSummary, listInternalBackups, createInternalBackup, deleteInternalBackup, formatBackupSize, restoreBackup, resetAppToFreshProfile, isAppBackupKey, setActivePrefix, BACKUP_SCHEMA_VERSION, MAX_INTERNAL_BACKUPS } from "./lib/storage.js";





// Calcola il carico in kg da una percentuale e un massimale.
// Arrotonda a 0.5 kg (unità minima del disco).


// Epley: stima 1RM da un peso e un numero di reps effettive.
// Usata per ricavare 1RM dai 6RM/3RM testati nel Protocollo 2.


// Autoregolazione P2: dati i reps della 3a serie e il blocco corrente,
// ritorna {adj: [min, max], colore: "green"|"yellow"|"red", label}
// La tabella è quella dell'autore — nessuna modifica.


// Espande la rotazione 4 giorni del P2: dato un numero di settimana (0-based)
// e il numero di sessione nella settimana (0-based, 0-3), ritorna l'indice
// del giorno-tipo (0=G1, 1=G2, 2=G3) da usare.
// Logica: puntatore ciclico G1→G2→G3 che avanza di seduta in seduta.





// Esercizi isometrici / a tempo: si registrano in secondi (durata della tenuta), non in ripetizioni.




// massimali. Se l'atleta è molto stanco, alza di 1 il RIR nelle settimane di lavoro (intensità
// più conservativa) lasciando invariato il volume.
// Alternative equivalenti per gruppo/funzione, usate per la variabilità (qualità/dedizione alta).


// Catalogo varianti per punto critico (sticking point) di ogni fondamentale.
// In buca → lavoro nella parte bassa (fermi/deficit); a metà → fermi/pin a mezza alzata;
// in chiusura → lockout (rack pull, board, presa stretta). "Non lo so" → variante generica, meno condizionata.




// ─── SCHEDE REALI: estratte dai 17 file Excel originali (esercizi, serie, reps, RIR, recuperi, AMRAP) ───

// Protocollo corrente (#17): clona la scheda reale e aggiunge i test dip/trazioni al Giorno 1
// ─── COMPONENTS ───────────────────────────────────────────────────────────────








// Ultima volta che un esercizio è stato eseguito prima di una certa data (per "Ultima volta").


// ─── MAIN APP ─────────────────────────────────────────────────────────────────

// Wrapper che gestisce i profili e imposta il prefisso di salvataggio.
// ── Sub-componenti estratti a livello modulo (memoizzati) ──────────────────────
// Costanti di presentazione condivise (non ricreate a ogni render).
// Set di icone SVG inline, coerenti tra loro (stroke 2px, 24x24 viewBox, currentColor): sostituiscono
// gli emoji funzionali, ambigui e poco leggibili a dimensioni piccole. Nessuna dipendenza esterna.

// Estratti da PowerbuildingApp per evitare la ridefinizione a ogni render e permettere a React
// di saltarne il re-render quando le props non cambiano (React.memo). Ricevono via props solo ciò
// che usano; gli helper a livello modulo (es. lastTimeForExercise) restano accessibili direttamente.







// ─── EXPORT per i test (e futuro refactoring in domain/) ──────────────────────

// ─── GESTIONE PROTOCOLLO SUL CALENDARIO ───────────────────────────────────────
//
// Ogni sessione pianificata da un protocollo riceve il tag fromProtocol:true, così
// è distinguibile dalle sessioni libere e può essere sospesa/rimossa senza toccare
// l'allenamento che l'utente ha già loggato a mano.
//
// Stato del protocollo attivo (pb_protocol_state):
// { protocolloId, giorni:["Lun","Mer","Ven"], startDate:"YYYY-MM-DD",
//   sospeso:bool, settimanaRipresa:0, giornoRipresa:0 }
//
// La pianificazione usa il puntatore ciclico G1→G2→G3 per 3 giorni,
// o la rotazione 4 giorni confermata dall'autore per 4 giorni.



// Costruisce una sessione-scheletro da un giorno-tipo del protocollo (solo metadati,
// nessun carico calcolato — i carichi li inserisce l'utente durante l'allenamento).









// Cambiando profilo, l'app interna viene rimontata (key) e ricarica i dati del profilo.
// Error Boundary: invece di una schermata nera muta quando una vista crasha, mostra il messaggio
// d'errore reale (diagnosticabile da te e dai tester) e offre vie d'uscita senza perdere i dati.



export default function PowerbuildingAppRoot() {
  const [epoch, setEpoch] = useState(0);
  useEffect(() => { setActivePrefix(""); }, []);
  useEffect(() => {
    window.__pbRemount = () => setEpoch(e => e + 1);
    return () => { if (window.__pbRemount) delete window.__pbRemount; };
  }, []);
  return (
    <AppErrorBoundary>
      <PowerbuildingApp key={epoch} storagePrefix="" />
    </AppErrorBoundary>
  );
}

function PowerbuildingApp({ storagePrefix }) {
  const appState = useAppState(storagePrefix);
  const {
    view,
    setView,    profile,
    setProfile,
    showBackup,
    setShowBackup,
    backupMsg,
    setBackupMsg,
    restoreConfirm,
    setRestoreConfirm,
    safetyBackupPrompt,
    setSafetyBackupPrompt,
    resetConfirm,
    setResetConfirm,
    backupListTick,
    setBackupListTick,
    backupScrollRef,
    pianificaProtocollo,
    sessions,
    showOperatorSetup,
    setShowOperatorSetup,
    showZuluSetup,
    setShowZuluSetup,
    showSchemaSetup,
    setShowSchemaSetup,
    protocolState,
    cancellaProtocollo,
    sospendiProtocollo,
    riprendiProtocollo,
    operatorState,
    // Overlay che coprono il diario: senza di loro nel gestore qui sotto, il
    // gesto "indietro" li attraversa e chiude l'app invece di richiuderli.
    exPicker,
    setExPicker,
    copyFrom,
    setCopyFrom,
    cardioModal,
    setCardioModal,
    exNote,
    setExNote,
    lastTimeView,
    setLastTimeView,
  } = appState;

  // Foglio "Altro" della barra in basso. Sta qui e non dentro BarraSezioni
  // perché il tasto indietro di Android lo deve poter chiudere, e il guardiano
  // della cronologia (sotto) conosce solo gli stati dichiarati in questo file.
  const [menuAltro, setMenuAltro] = useState(false);

  // ── Android back-button / swipe-back handler ──────────────────────────────
  // Strategy: keep exactly one "guard" history entry while inside any sub-view.
  // On popstate (back gesture), call the active handler or go to calendar.
  // The wizard registers its own handler to step backward through its pages.
  const backHandlerRef = useRef(null);   // overridable by sub-components (wizard)
  const defaultBackRef = useRef(null);   // reflects current top-level state
  const guardPushedRef = useRef(false);  // prevent duplicate guard pushes
  // Con un overlay aperto (wizard protocollo, backup, modal) il back deve chiudere
  // l'overlay, non azionare il handler della pagina rimasta montata sotto
  const overlayOpenRef = useRef(false);

  // Keep defaultBackRef current (runs after every relevant state change)
  useEffect(() => {
    overlayOpenRef.current = !!(showOperatorSetup || showZuluSetup || showSchemaSetup || showBackup
      || exPicker || copyFrom || cardioModal || exNote || lastTimeView || menuAltro);
    // I più esterni per primi: se due sono aperti, indietro chiude quello sopra.
    if (menuAltro) {
      defaultBackRef.current = () => { setMenuAltro(false); return true; };
    } else if (exPicker) {
      defaultBackRef.current = () => { setExPicker(null); return true; };
    } else if (cardioModal) {
      defaultBackRef.current = () => { setCardioModal(null); return true; };
    } else if (copyFrom) {
      defaultBackRef.current = () => { setCopyFrom(null); return true; };
    } else if (exNote) {
      defaultBackRef.current = () => { setExNote(null); return true; };
    } else if (lastTimeView) {
      defaultBackRef.current = () => { setLastTimeView(null); return true; };
    } else if (showOperatorSetup) {
      defaultBackRef.current = () => { setShowOperatorSetup(false); return true; };
    } else if (showZuluSetup) {
      defaultBackRef.current = () => { setShowZuluSetup(false); return true; };
    } else if (showSchemaSetup) {
      defaultBackRef.current = () => { setShowSchemaSetup(null); return true; };
    } else if (showBackup) {
      defaultBackRef.current = () => { setShowBackup(false); setBackupMsg(null); return true; };
    } else if (view !== "calendar") {
      defaultBackRef.current = () => { setView("calendar"); return false; };
    } else {
      defaultBackRef.current = null;
    }
  }, [view, showOperatorSetup, showZuluSetup, showSchemaSetup, showBackup,
      exPicker, copyFrom, cardioModal, exNote, lastTimeView, menuAltro]);

  // Push ONE guard entry when entering any sub-view; reset when returning to root
  useEffect(() => {
    const inSub = view !== "calendar" || showOperatorSetup || showZuluSetup || !!showSchemaSetup || showBackup
      || !!exPicker || !!copyFrom || !!cardioModal || !!exNote || !!lastTimeView || menuAltro;
    if (inSub && !guardPushedRef.current) {
      history.pushState({ sc_guard: true }, "");
      guardPushedRef.current = true;
    } else if (!inSub) {
      guardPushedRef.current = false;
    }
  }, [view, showOperatorSetup, showZuluSetup, showSchemaSetup, showBackup,
      exPicker, copyFrom, cardioModal, exNote, lastTimeView, menuAltro]);

  // Stable popstate listener — reads refs, never re-registered
  useEffect(() => {
    if (!history.state) history.replaceState({ sc_root: true }, "");

    const handlePop = () => {
      // Overlay aperto → il suo handler (defaultBackRef) vince sul handler
      // della pagina sottostante (backHandlerRef), che resta montata
      const handler = overlayOpenRef.current
        ? defaultBackRef.current
        : (backHandlerRef.current || defaultBackRef.current);
      if (!handler) return; // at root with nothing to intercept — let browser do its thing
      const stayInSub = handler(); // returns true → still in a sub-view, re-push guard
      if (stayInSub !== false) {
        history.pushState({ sc_guard: true }, "");
      }
    };

    window.addEventListener("popstate", handlePop);
    return () => window.removeEventListener("popstate", handlePop);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps


;

  // ── REUSABLE: render giorni with expandable exercises ──
  // ── PROGRAM VIEW ──
  // ── CALISTHENICS ENDURANCE VIEW ──────────────────────────────────────────────
  // ── METHOD VIEW (spiegazione del metodo) ──;

  // ── CALENDAR VIEW (diario allenamenti) ──
  // ── Readiness giornaliero + feedback fine seduta ──
  // Registra una pesata datata nel log storico (fonte di verità del trend) e aggiorna profile.weight
  // come "ultimo valore noto" — così i livelli di forza relativi in Home continuano a funzionare senza
  // modifiche. Valida il range fisiologico (30-300kg): scarta input assurdi invece di sporcare la serie.

  // Card check-in (5 domande, 1 volta al giorno)
  // Card check-in: usa il componente top-level stabile CheckinCardCmp (vedi sopra) per non perdere il
  // focus negli input. Qui passa solo stato e callback.


  // Navigazione inferiore: 4 voci per frequenza d'uso reale invece di 6 di pari rango. Le destinazioni
  // quotidiane (scheda del giorno, progressi, genera) restano in basso; quelle rare (Legenda, Scheda
  // completa, Backup) vanno dietro "Altro" — più difficili da toccare per sbaglio, ma raccolte in un
  // posto prevedibile invece che annegate tra sei icone uguali.;

  // ── Questionario nuovo protocollo — componente separato (regole degli Hook) ──


  // Banner critico: appare se lo storage è degradato (pieno/non disponibile) e i dati non persistono
  // più alla chiusura. Invita a esportare un backup subito. Si ricontrolla a ogni render della Home.
  return (
    <AppContext.Provider value={appState}>
    <div style={{
      // Fondo del linguaggio 2026: due tacche piu' profondo del precedente
      // #0A0A0B. Su OLED il nero quasi puro fa sparire il bordo dello schermo,
      // e le card sembrano sospese invece che appoggiate.
      // border-box non e" cosmetico: senza, minHeight 100vh NON comprende il
      // padding in alto, il contenitore diventa 100vh + altezza della testata e
      // il documento scorre di 44px sotto la barra delle sezioni.
      minHeight: "100vh", boxSizing: "border-box", background: "#08090A", color: "#ddd",
      fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif",
      maxWidth: 480, margin: "0 auto",
      // La vista calendario è a tutto schermo (100dvh) con scroll interno: il
      // padding-bottom qui creerebbe overflow del documento → doppio scroll che
      // taglia il fondo della lista. La safe-area viene gestita dentro lo scroller.
      // La barra in alto esiste solo nel diario: nelle altre viste il titolo della
      // pagina fa già da intestazione, e una fascia con lo stesso logo ovunque
      // sarebbe una riga di rumore fissa. Lì basta lo spazio della safe-area.
      // Progressi e Nutrizione hanno adottato il linguaggio 2026, che porta il
      // margine di schermo da 16 a 22 px: è la voce che da sola cambia di più
      // la percezione di qualità. Le altre viste seguiranno.
      padding: view === "calendar"
        ? "var(--topbar-h) 16px 0"
        : `calc(env(safe-area-inset-top, 0px) + 8px) ${view === "dashboard" || view === "nutrizione" ? 22 : 16}px calc(16px + var(--navbar-h))`,
      // Le viste che si comportano come il diario (intestazione ferma, contenuto
      // che scorre dentro) hanno bisogno di un'altezza definita da cui partire:
      // con box-sizing border-box il padding qui sopra è già compreso, così il
      // figlio a height:100% coincide esattamente con l'area visibile.
      ...(view === "nutrizione" ? { height: "100dvh", boxSizing: "border-box" } : null),
    }}>
      <StorageWarningBanner />
      {view === "dashboard" && <Dashboard />}
      {view === "calendar" && <CalendarView />}
      {view === "conditioning" && <ConditioningView />}
      {view === "se" && <SeView />}
      {view === "nutrizione" && <NutritionView />}
      {view === "timer" && <TimerView />}
      {view === "testmax" && <TestMaxView />}
      {(view === "feedback" || view === "next") && <NuovoProtocolloView setView={setView} setProfile={setProfile} profile={profile} sessions={sessions} pianificaProtocollo={pianificaProtocollo} setShowOperatorSetup={setShowOperatorSetup} backHandlerRef={backHandlerRef} protocolState={protocolState} cancellaProtocollo={cancellaProtocollo} sospendiProtocollo={sospendiProtocollo} riprendiProtocollo={riprendiProtocollo} operatorState={operatorState} />}

      {showOperatorSetup && (
        <div style={{ position: "fixed", inset: 0, background: "#0A0A0B", zIndex: 500, overflowY: "auto", padding: "var(--topbar-h) 16px calc(84px + env(safe-area-inset-bottom, 0px))", maxWidth: 480, margin: "0 auto" }}>
          <OperatorSetupView onClose={() => setShowOperatorSetup(false)} />
        </div>
      )}

      {showZuluSetup && (
        <div style={{ position: "fixed", inset: 0, background: "#0A0A0B", zIndex: 500, overflowY: "auto", padding: "calc(var(--topbar-h) + 20px) 16px calc(84px + env(safe-area-inset-bottom, 0px))", maxWidth: 480, margin: "0 auto" }}>
          <ZuluSetupView onClose={() => setShowZuluSetup(false)} />
        </div>
      )}

      {showSchemaSetup && (
        <div style={{ position: "fixed", inset: 0, background: "#0A0A0B", zIndex: 500, overflowY: "auto", padding: "calc(var(--topbar-h) + 20px) 16px calc(84px + env(safe-area-inset-bottom, 0px))", maxWidth: 480, margin: "0 auto" }}>
          {["kratos", "atlante", "ares"].includes(showSchemaSetup)
            ? <KratosSetupView proto={showSchemaSetup} onClose={() => setShowSchemaSetup(null)} />
            : showSchemaSetup === "bloccobase"
            ? <BloccoBaseSetupView onClose={() => setShowSchemaSetup(null)} />
            : showSchemaSetup === "wcblock"
            ? <WorkCapacitySetupView onClose={() => setShowSchemaSetup(null)} />
            : showSchemaSetup === "ipertrofia"
            ? <IpertrofiaSetupView onClose={() => setShowSchemaSetup(null)} />
            : showSchemaSetup === "fr"
            ? <FrSetupView onClose={() => setShowSchemaSetup(null)} />
            : typeof showSchemaSetup === "string" && showSchemaSetup.startsWith("sp:")
            ? <SuperProgramSetupView spId={showSchemaSetup.slice(3)} onClose={() => setShowSchemaSetup(null)} />
            : <SchemaSetupView tipo={showSchemaSetup} onClose={() => setShowSchemaSetup(null)} />}
        </div>
      )}


      <BottomNav />
      <BarraSezioni menuAltro={menuAltro} setMenuAltro={setMenuAltro} />

      <SetPopup />
      <SelettoreEsercizi />
      <CardioModal />
      <LastTimeModal />
      <ExNoteModal />
      <CopyFromModal />

      {showBackup && (() => {
        const cur = backupSummary(buildBackup());
        const list = listInternalBackups(); // re-letto ad ogni render (anche via backupListTick)
        void backupListTick;
        const lastBackup = list[0] || null;

        const fileNameFor = (createdAt) => {
          const d = new Date(createdAt);
          const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}_${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}`;
          return `strength-hypertrophy-backup-${stamp}.json`;
        };
        const shareOrDownload = async (json, filename) => {
          try {
            if (navigator.share && navigator.canShare) {
              const file = new File([json], filename, { type: "application/json" });
              if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: filename }); return true; }
            }
          } catch {} // fallback sotto se l'utente annulla o l'API non è disponibile
          try {
            const blob = new Blob([json], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url; a.download = filename;
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            return true;
          } catch { return false; }
        };

        const doCreate = () => {
          const entry = createInternalBackup();
          setBackupListTick(t => t + 1);
          setBackupMsg(entry.saveFailed
            ? { type: "err", text: "Spazio insufficiente sul dispositivo: elimina vecchi backup e riprova." }
            : { type: "ok", text: "Backup creato correttamente." });
        };
        const doShare = async (entry) => {
          const ok = await shareOrDownload(entry.json, fileNameFor(entry.createdAt));
          setBackupMsg(ok ? { type: "ok", text: "Backup condiviso/esportato." } : { type: "err", text: "Condivisione non riuscita." });
        };
        const doDelete = (id) => { deleteInternalBackup(id); setBackupListTick(t => t + 1); };

        const onFile = (e) => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            let obj;
            try { obj = JSON.parse(String(reader.result)); }
            catch { setBackupMsg({ type: "err", text: "File corrotto o illeggibile." }); return; }
            if (!obj || typeof obj !== "object") { setBackupMsg({ type: "err", text: "File non valido." }); return; }
            if (obj.app !== "powerbuilding-ai") { setBackupMsg({ type: "err", text: "File non valido: non è un backup di Strength & Hypertrophy." }); return; }
            if (!obj.data || typeof obj.data !== "object" || Array.isArray(obj.data)) { setBackupMsg({ type: "err", text: "Backup incompleto: dati mancanti." }); return; }
            if (obj.backupVersion && obj.backupVersion > BACKUP_SCHEMA_VERSION) { setBackupMsg({ type: "err", text: "Backup creato con una versione più recente dell'app." }); return; }
            const badKey = Object.keys(obj.data).find(k => !isAppBackupKey(k));
            if (badKey) { setBackupMsg({ type: "err", text: "Backup non compatibile: contiene dati non riconosciuti." }); return; }
            const s = backupSummary(obj);
            setBackupMsg(null);
            setSafetyBackupPrompt({ obj, s, name: file.name });
          };
          reader.onerror = () => setBackupMsg({ type: "err", text: "Errore di lettura del file." });
          reader.readAsText(file);
          e.target.value = "";
        };
        const proceedToRestore = () => {
          const p = safetyBackupPrompt;
          setSafetyBackupPrompt(null);
          setRestoreConfirm(p);
        };
        const doRestore = () => {
          try {
            restoreBackup(restoreConfirm.obj);
            setBackupMsg({ type: "ok", text: "Backup ripristinato. Ricarico l'app…" });
            setTimeout(() => {
              try {
                if (window.__pbRemount) { window.__pbRemount(); }
                else { window.location.href = window.location.href; }
              } catch { try { window.location.reload(true); } catch {} }
            }, 600);
          } catch (err) {
            setBackupMsg({ type: "err", text: err?.message || "Ripristino non riuscito." });
            setRestoreConfirm(null);
          }
        };
        const restoreFromInternal = (entry) => {
          try {
            const obj = JSON.parse(entry.json);
            setSafetyBackupPrompt({ obj, s: entry.summary, name: fileNameFor(entry.createdAt) });
          } catch { setBackupMsg({ type: "err", text: "Backup interno corrotto." }); }
        };

        return (
          <div onClick={() => setShowBackup(false)}
            style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 20 }}>
            <div onClick={e => e.stopPropagation()} ref={backupScrollRef}
              style={{ background: "#17181C", borderRadius: 24, padding: 22, width: "100%", maxWidth: 380, maxHeight: "85vh", overflowY: "auto", border: "none", boxShadow: "0 20px 60px rgba(0,0,0,0.6)" }}>
              <div style={{ color: "#fff", fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Backup e ripristino</div>
              <div style={{ color: "#A1A1AA", fontSize: 12, lineHeight: 1.5, marginBottom: 16 }}>
                Tutti i tuoi dati restano sul dispositivo. Crea backup locali ed esportali dove vuoi — Google Drive, email, WhatsApp — per proteggerli o cambiare dispositivo.
              </div>

              {/* Ultimo backup */}
              <div style={{ background: "#101114", borderRadius: 14, padding: "14px 16px", marginBottom: 14, fontSize: 12.5, color: "#9AA0A8", lineHeight: 1.6 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: lastBackup ? 4 : 0 }}>
                  <span>Dati attuali</span>
                  <span style={{ color: "#ccc", fontWeight: 600 }}>{cur.profiles} {cur.profiles === 1 ? "profilo" : "profili"} · {cur.sessions} allenamenti</span>
                </div>
                {lastBackup && (
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Ultimo backup</span>
                    <span style={{ color: "#ccc", fontWeight: 600 }}>
                      {new Date(lastBackup.createdAt).toLocaleDateString("it-IT", { day: "numeric", month: "long" })} · {new Date(lastBackup.createdAt).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })} · {formatBackupSize(lastBackup.sizeBytes)}
                    </span>
                  </div>
                )}
              </div>

              {backupMsg && (
                <div style={{ background: backupMsg.type === "ok" ? "rgba(39,174,96,0.15)" : "rgba(231,76,60,0.15)", border: `1px solid ${backupMsg.type === "ok" ? "rgba(39,174,96,0.5)" : "rgba(231,76,60,0.5)"}`, borderRadius: 14, padding: "13px 15px", marginBottom: 16, fontSize: 13.5, color: backupMsg.type === "ok" ? "#3FB950" : "#F85149", fontWeight: 600 }}>
                  {backupMsg.text}
                </div>
              )}

              {safetyBackupPrompt ? (
                <div style={{ background: "#101114", borderLeft: "2px solid #CFEF32", borderRadius: 14, padding: 18, marginBottom: 16 }}>
                  <div style={{ color: "#CFEF32", fontSize: 13, fontWeight: 700, marginBottom: 6 }}>Stai per sostituire tutti i dati presenti.</div>
                  <div style={{ color: "#bbb", fontSize: 12, lineHeight: 1.5, marginBottom: 12 }}>
                    Vuoi creare un backup di sicurezza dei dati attuali prima di ripristinare «{safetyBackupPrompt.name}»?
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <button onClick={() => { createInternalBackup("Sicurezza · prima del ripristino"); setBackupListTick(t => t + 1); proceedToRestore(); }}
                      style={{ background: "#CFEF32", color: "#0B0C0D", border: "none", borderRadius: 12, padding: "13px", fontWeight: 650, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
                      Crea Backup e Continua
                    </button>
                    <button onClick={proceedToRestore}
                      style={{ background: "#1F2126", color: "#F2F3F5", border: "none", borderRadius: 12, padding: "13px", fontWeight: 600, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
                      Continua senza backup
                    </button>
                    <button onClick={() => setSafetyBackupPrompt(null)}
                      style={{ background: "transparent", color: "#9AA0A8", border: "none", borderRadius: 12, padding: "11px", fontWeight: 550, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit" }}>
                      Annulla
                    </button>
                  </div>
                </div>
              ) : restoreConfirm ? (
                <div style={{ background: "#101114", borderLeft: "2px solid #CFEF32", borderRadius: 14, padding: 18, marginBottom: 16 }}>
                  <div style={{ color: "#CFEF32", fontSize: 13, fontWeight: 700, marginBottom: 6 }}>Ripristinare questo backup?</div>
                  <div style={{ color: "#bbb", fontSize: 12, lineHeight: 1.5, marginBottom: 12 }}>
                    «{restoreConfirm.name}» — {restoreConfirm.s.profiles} {restoreConfirm.s.profiles === 1 ? "profilo" : "profili"}, {restoreConfirm.s.sessions} allenamenti.
                    <br />I dati attuali verranno <b>sostituiti</b>.
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button onClick={doRestore}
                      style={{ flex: 1, background: "#CFEF32", color: "#0B0C0D", border: "none", borderRadius: 12, padding: "13px", fontWeight: 650, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
                      Sostituisci e ripristina
                    </button>
                    <button onClick={() => setRestoreConfirm(null)}
                      style={{ background: "#1F2126", color: "#F2F3F5", border: "none", borderRadius: 12, padding: "13px 16px", fontWeight: 600, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
                      Annulla
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                    <button onClick={doCreate}
                      style={{ flex: 1, background: "#3FB950", color: "#0B0C0D", border: "none", borderRadius: 14, padding: "14px 8px", fontWeight: 650, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
                      Crea Backup
                    </button>
                    <label style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", background: "#1F2126", color: "#F2F3F5", borderRadius: 14, padding: "14px 8px", fontWeight: 650, fontSize: 14, cursor: "pointer", textAlign: "center", boxSizing: "border-box" }}>
                      Da file
                      <input type="file" accept="application/json,.json" onChange={onFile} style={{ display: "none" }} />
                    </label>
                  </div>

                  <div style={{ fontSize: 12, color: "#A1A1AA", textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 8 }}>
                    Backup disponibili {list.length > 0 && <span style={{ color: "#71717A" }}>({list.length}/{MAX_INTERNAL_BACKUPS})</span>}
                  </div>
                  {list.length === 0 ? (
                    <div style={{ color: "#71717A", fontSize: 12, textAlign: "center", padding: "16px 0 20px" }}>
                      Nessun backup creato finora.
                    </div>
                  ) : (
                    <div style={{ marginBottom: 8 }}>
                      {list.map(b => (
                        <div key={b.id} style={{ background: "#101114", borderRadius: 14, padding: "14px 15px", marginBottom: 8, border: "none" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
                            <div>
                              <div style={{ color: "#ddd", fontSize: 13, fontWeight: 700 }}>
                                {new Date(b.createdAt).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" })}
                              </div>
                              <div style={{ color: "#A1A1AA", fontSize: 12, marginTop: 1 }}>
                                {new Date(b.createdAt).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })} · {formatBackupSize(b.sizeBytes)} · {b.deviceInfo}
                              </div>
                              {b.label && <div style={{ color: "#CFEF32", fontSize: 12, marginTop: 2 }}>{b.label}</div>}
                            </div>
                          </div>
                          <div style={{ display: "flex", gap: 6 }}>
                            <button onClick={() => doShare(b)}
                              style={{ flex: 1, background: "#1F2126", color: "#F2F3F5", border: "none", borderRadius: 10, padding: "10px", fontWeight: 600, fontSize: 12.5, cursor: "pointer", fontFamily: "inherit" }}>
                              Esporta
                            </button>
                            <button onClick={() => restoreFromInternal(b)}
                              style={{ flex: 1, background: "#1F2126", color: "#CFEF32", border: "none", borderRadius: 10, padding: "10px", fontWeight: 600, fontSize: 12.5, cursor: "pointer", fontFamily: "inherit" }}>
                              Ripristina
                            </button>
                            <button onClick={() => doDelete(b.id)}
                              aria-label="Elimina backup"
                              style={{ background: "#1F2126", color: "#F0625A", border: "none", borderRadius: 10, padding: "9px 12px", fontWeight: 600, fontSize: 12.5, cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center" }}>
                              <IconTrash size={16} color="#F85149" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {!safetyBackupPrompt && !restoreConfirm && (
                resetConfirm ? (
                  <div style={{ background: "#101114", borderLeft: "2px solid #F0625A", borderRadius: 14, padding: 18, marginTop: 6 }}>
                    <div style={{ color: "#F85149", fontSize: 13, fontWeight: 700, marginBottom: 6 }}>Resettare l'app come profilo nuovo?</div>
                    <div style={{ color: "#bbb", fontSize: 12, lineHeight: 1.5, marginBottom: 12 }}>
                      Protocolli, diario, check-in e statistiche verranno azzerati: si parte dal questionario iniziale. I backup salvati qui non vengono toccati.
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button onClick={() => { resetAppToFreshProfile(); (window.__pbRemount || (() => window.location.reload()))(); }}
                        style={{ flex: 1, background: "#F0625A", color: "#0B0C0D", border: "none", borderRadius: 12, padding: "13px", fontWeight: 650, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
                        Resetta tutto
                      </button>
                      <button onClick={() => setResetConfirm(false)}
                        style={{ background: "#1F2126", color: "#F2F3F5", border: "none", borderRadius: 12, padding: "13px 16px", fontWeight: 600, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
                        Annulla
                      </button>
                    </div>
                  </div>
                ) : (
                  <button onClick={() => setResetConfirm(true)}
                    style={{ width: "100%", background: "transparent", color: "#F0625A", border: "none", borderRadius: 12, padding: "13px", fontWeight: 600, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit", marginTop: 6 }}>
                    Resetta app come profilo nuovo
                  </button>
                )
              )}

              <button onClick={() => { setShowBackup(false); setSafetyBackupPrompt(null); setRestoreConfirm(null); setBackupMsg(null); setResetConfirm(false); }}
                style={{ width: "100%", background: "transparent", color: "#9AA0A8", border: "none", borderRadius: 12, padding: "14px", fontWeight: 550, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit", marginTop: 6 }}>
                Chiudi
              </button>
            </div>
          </div>
        );
      })()}

      <DebugGestureHUD />
    </div>
    </AppContext.Provider>
  );
}
