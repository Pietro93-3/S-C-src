// ─── STATE CENTRALIZZATO DELL'APP ────────────────────────────────────────────
// Custom hook che raccoglie tutti gli useState, useRef, useEffect di persistenza
// e le azioni sui protocolli. Restituisce tutto ciò di cui le view hanno bisogno.

import { pesoValido } from "../lib/misureCorpo.js";
import { alleggerisci } from "../lib/alleggerisci.js";
import { sessioniConNomi, risultatiConNomi, wodConNomi } from "../lib/nomiCircuiti.js";
import { eAfterburner } from "../lib/afterburner.js";
import { bozzaCardio } from "../lib/cardioCircuito.js";
import { programma, pulisciPiano, stacca } from "../lib/programmaPasti.js";
import { proteggiDati } from "../lib/salvataggio.js";
import { copiaDelGiorno } from "../lib/cartella.js";
import { useMemo, useState, useEffect, useRef } from "react";
import {
  loadLS, saveLS, setActivePrefix, rawGet, rawSet, nsKey,
  createInternalBackup, deepClone, newSerieId,
} from "../lib/storage.js";
import { getProtocollo, registraProtocolli } from "../data/protocols.js";
import { BOZZA_CARDIO } from "../data/cardio.js";
import { liftDaNome } from "../lib/carichiRiferimento.js";
import { applicaRimando } from "../lib/rimanda.js";
import { inAttesa, massimaliSaliti, alzaCarichi } from "../lib/carichiInAttesa.js";
import { circuitoInDiario } from "../lib/circuitoInDiario.js";
import { aSettimane, compilaSettimane, slotSettimane, sedutaDelGiorno, scartiUltimaVolta, lunediDiRipresa, ricolloca } from "../lib/settimane.js";
import { creaCircuito, comeWorkout } from "../lib/mieiCircuiti.js";
import { generaSlotCalendario, aggiornaSedute, ordineScelto, buildSessioneProtocollo, normalizeCardio, applySessionMove, dayKey } from "../lib/schedule.js";
import { baseEvat, incrementoEvat, EVAT_REPS as EVAT_REPS_MIG } from "../lib/metodoEvat.js";
import { carichi605 } from "../lib/metodo605.js";
import { riscalaVoce } from "../lib/nutrizione.js";
import { MICRO_IDS, soloMicro } from "../lib/micronutrienti.js";
import { oggiChiave, giorniPrima } from "../lib/dateKeys.js";
import { latestBodyweight, isWeightedLift, zavorraFromTotal } from "../lib/weightedLifts.js";
import { riferimentiTutti } from "../lib/carichiRiferimento.js";
import { compilaProtocollo } from "../lib/metodi.js";
import { sedutaToccata } from "../lib/progressoProtocollo.js";
import { aggiornaTMdopoAmrap, serie531, trainingMax } from "../lib/metodo531.js";
import { tornaA } from "../lib/tema.js";
import { serieNuove } from "../lib/preferenze.js";
import { serieSvolta, assurdo } from "../lib/serieSvolta.js";
import { versioni } from "../lib/versioni.js";
import { liftOf } from "../lib/liftOf.js";
import { eFinisher, giriDalTimer } from "../lib/finisher.js";
import { avviaRecupero, recuperoDopoAggiunta, togliRecuperoDi } from "../lib/recupero.js";
import { sbloccaAudio } from "../lib/suonoTimer.js";
import { recalcSession, lastTimeForExercise } from "../lib/calc.js";

export function useAppState(storagePrefix) {
  // Imposta il prefisso profilo prima di qualsiasi lettura/scrittura storage.
  // Usato in useEffect per evitare side-effect durante il render (CRITICO-3 fix).
  useEffect(() => { setActivePrefix(storagePrefix); }, [storagePrefix]);
const [view, setView] = useState(tornaA ? "impostazioni" : "calendar");
// Impostazioni: la pagina aperta e, se ci si arriva da un'altra sezione, dove tornare
const [imposta, setImposta] = useState({ pagina: tornaA, torna: null });
const apriImpostazioni = (pagina = null, torna = null) => { setImposta({ pagina, torna }); setView("impostazioni"); };
const chiudiImpostazioni = () => { if (imposta.torna) setView(imposta.torna); setImposta({ pagina: null, torna: null }); };
// Esposto per l'error boundary: "Torna alla Home" riporta al calendario senza ricaricare.
useEffect(() => {
  window.__pbGoHome = () => setView("calendar");
  return () => { if (window.__pbGoHome) delete window.__pbGoHome; };
}, []);

// Editing state

// Profilo utente per gli standard di forza
const [profile, setProfile] = useState(() => loadLS("pb_profile", { sex: "M", age: 25, weight: 75 }));

// Sezione metodo (accordion)

// ── Diario allenamenti ──
// sessions: { "YYYY-MM-DD": { groups:["Legs",...], exs, sets, kg, min, sessione:[{nome, lift, serie:[{kg,reps,sforzo}]}] } }
const [sessions, setSessions] = useState(() => alleggerisci(sessioniConNomi(loadLS("pb_sessions", {}))));
// Log peso corporeo DATATO: { [dateKey]: { kg, ts } }. A differenza di profile.weight (valore singolo
// sovrascritto), questo è uno storico — necessario per leggere il trend di ricomposizione, e per i
// segnali oggettivi di recupero/fatica (cali rapidi di peso). Un dato non registrato è perso per
// sempre: per questo il log esiste a sé, non derivato dal profilo.
const [bwLog, setBwLog] = useState(() => loadLS("pb_bw_log", {}));
const [cardioModal, setCardioModal] = useState(null); // { dkey } quando aperto il form di inserimento attività aerobica
const [cardioDraft, setCardioDraft] = useState(BOZZA_CARDIO);
const [calMonth, setCalMonth] = useState(() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() }; });
const goToday = () => {
  const d = new Date();
  setCalMonth({ y: d.getFullYear(), m: d.getMonth() });
  setSelectedDay(dayKey(d.getFullYear(), d.getMonth(), d.getDate()));
};
// L'app resta viva per giorni: ripresa il mattino dopo mostrava ancora ieri, e l'allenamento
// finiva nel giorno sbagliato. Serve una pausa vera (un'ora), o chi si allena a cavallo della
// mezzanotte verrebbe spostato fra una serie e l'altra.
const [giornoAperto, setGiornoAperto] = useState(oggiChiave);
useEffect(() => {
  let via = null;
  const cambia = () => {
    if (document.visibilityState === "hidden") { via = Date.now(); return; }
    const oggi = oggiChiave(), pausa = via && Date.now() - via;
    via = null;
    if (oggi === giornoAperto || !(pausa >= 3600000)) return;
    setGiornoAperto(oggi);
    setSelectedDay(k => (k === giornoAperto ? oggi : k));
    setCalMonth(m => { const [y, mm] = oggi.split("-").map(Number); return m.y === Number(giornoAperto.slice(0, 4)) && m.m === Number(giornoAperto.slice(5, 7)) - 1 ? { y, m: mm - 1 } : m; });
  };
  document.addEventListener("visibilitychange", cambia);
  return () => document.removeEventListener("visibilitychange", cambia);
}, [giornoAperto]);
const [calOpen, setCalOpen] = useState(false); // calendario collassato di default: si apre/chiude col pulsante calendario
const [selectedDay, setSelectedDay] = useState(() => { const d = new Date(); return dayKey(d.getFullYear(), d.getMonth(), d.getDate()); }); // "YYYY-MM-DD", default: oggi
const [movingDay, setMovingDay] = useState(null);
  // popup inserimento serie: { di, ei, kg, reps, sforzo } oppure null
const [setPopup, setSetPopup] = useState(null);
const [exMenu, setExMenu] = useState(null);       // menu ⋮ per esercizio: { dkey, ei }
const [exPicker, setExPicker] = useState(null);   // selettore esercizio: { mode:"add"|"replace", dkey, ei }
const [lastTimeView, setLastTimeView] = useState(null); // "Ultima volta": { name, beforeKey }
const [exNote, setExNote] = useState(null);       // commento esercizio: { dkey, ei, text }
const [copyFrom, setCopyFrom] = useState(null);   // copia esercizi da un altro giorno: { toKey }
const [wodLog, setWodLog] = useState(() => wodConNomi(loadLS("pb_wod_log", {}))); // { "YYYY-MM-DD": [{wodId, nome, tipo, scaling, risultato, ts}] }
// Log attività aerobiche/cardio datato: { "YYYY-MM-DD": [{ id, tipo, durataMin, intensita, distanzaKm?, nota?, ts }] }.
// Stessa forma del wodLog (datato, in lista) così eredita storico, somma nel diario e inclusione nei backup.
// L'intensità è registrata fin da subito (Z1-Z2 di recupero vs intenso = effetti opposti sulla fatica):
// dato gratis ora, prezioso se in futuro il readiness terrà conto del carico cardio.
const [cardioLog, setCardioLog] = useState(() => loadLS("pb_cardio_log", {}));

// ── Nutrizione ──────────────────────────────────────────────────────────────
// foodLog: { "YYYY-MM-DD": [{ id, pasto, nome, qta, kcal, carb, prot, gras }] }
// myFoods: alimenti riutilizzabili creati dall'utente (nessun database precaricato)
// nutriGoals: { kcal, carb, prot, gras, bonusAllenamento, auto }
const [foodLog, setFoodLog] = useState(() => loadLS("pb_food_log", {}));
// Pasti previsti (lib/programmaPasti.js): fuori da foodLog finché non si confermano
const [pianoPasti, setPianoPasti] = useState(() => pulisciPiano(loadLS("pb_piano_pasti", {}), oggiChiave()));
const [myFoods, setMyFoods] = useState(() => loadLS("pb_my_foods", []));
const [nutriGoals, setNutriGoals] = useState(() => loadLS("pb_nutri_goals", null));
// recipes: [{ id, nome, porzioni, ingredienti: [{ nome, qta, kcal, carb, prot, gras }] }]
const [recipes, setRecipes] = useState(() => loadLS("pb_recipes", []));
// waistLog: { "YYYY-MM-DD": { cm, ts } } — la circonferenza vita distingue se il
// peso sale per i motivi giusti: in massa il peso cresce comunque.
const [waistLog, setWaistLog] = useState(() => loadLS("pb_waist_log", {}));
// Log workout a timer fatti dal diario (AMRAP/EMOM/...): { "YYYY-MM-DD": [{ id, mode, sub, esercizi, risultato, ts }] }.
// Stessa forma datata di wodLog/cardioLog: entra nei backup (prefisso pb_) e nel diario come card.
const [timerWodLog, setTimerWodLog] = useState(() => risultatiConNomi(loadLS("pb_timerwod_log", {})));
// Giorno di destinazione quando il timer è aperto dal diario (null = oggi)
const [timerDkey, setTimerDkey] = useState(null);
// menu a 3 puntini in homepage
const [showBackup, setShowBackup] = useState(false);
// Tendina "Opzioni avanzate" del questionario iniziale: chiusa di default per non appesantire (i tester
// dicevano "troppa roba"). Dentro va il punto critico per alzata, opzionale.
const [backupMsg, setBackupMsg] = useState(null); // messaggio post-azione nel modale backup
const [restoreConfirm, setRestoreConfirm] = useState(null); // backup in attesa di conferma ripristino
const [safetyBackupPrompt, setSafetyBackupPrompt] = useState(null); // prima del ripristino: chiede backup di sicurezza
const [resetConfirm, setResetConfirm] = useState(false); // conferma prima del reset completo a profilo nuovo
const [backupListTick, setBackupListTick] = useState(0); // forza il refresh dell'elenco dopo create/delete
const backupScrollRef = useRef(null); // contenitore scrollabile del modale backup
// Ogni volta che cambia lo "step" del flusso (lista → prompt sicurezza → conferma ripristino),
// riporta lo scroll in cima: altrimenti, se l'utente era scrollato in fondo alla lista backup,
// il nuovo messaggio appare sopra la piega e sembra che il tasto "non abbia fatto nulla".
useEffect(() => {
  if (showBackup && backupScrollRef.current) backupScrollRef.current.scrollTop = 0;
}, [showBackup, safetyBackupPrompt, restoreConfirm]);

useEffect(() => { proteggiDati(); }, []);

// La copia nella cartella del telefono, se se n'è scelta una. Dopo quella interna.
useEffect(() => {
  const t = setTimeout(() => { copiaDelGiorno(); }, 4000);
  return () => clearTimeout(t);
}, [giornoAperto]);

// Backup automatico giornaliero: una volta al giorno, poco dopo la prima apertura.
useEffect(() => {
  const t = setTimeout(async () => {
    try {
      const today = oggiChiave();
      if (rawGet("pb_last_auto_backup") === today) return;
      await createInternalBackup("Automatico · giornaliero");
      rawSet("pb_last_auto_backup", today);
      setBackupListTick(n => n + 1);
    } catch { /* si riprova alla prossima apertura */ }
  }, 1500);
  return () => clearTimeout(t);
}, [giornoAperto]);

// ── Persistenza automatica sul dispositivo ──
// Correzione EVAt: le sessioni generate prima della correzione usavano la fascia
// di incremento letta sul 1RM invece che sul carico di lavoro. Si riscrivono solo
// le serie future ancora identiche al valore vecchio: se hai cambiato un carico a
// mano, resta com'è.
useEffect(() => {
  const oggi = new Date();
  const oggiKey = `${oggi.getFullYear()}-${String(oggi.getMonth() + 1).padStart(2, "0")}-${String(oggi.getDate()).padStart(2, "0")}`;
  const incVecchio = (rm) => (rm <= 0 ? 0 : rm < 90 ? 2 : rm < 140 ? 5 : 10);

  setSessions(prev => {
    const rms = { squat: Number(profile?.squat1rm) || 0, dead: Number(profile?.dead1rm) || 0, bench: Number(profile?.bench1rm) || 0 };
    let cambiato = false;
    const next = { ...prev };

    for (const dateKey of Object.keys(prev)) {
      if (dateKey < oggiKey) continue;                       // il passato non si tocca
      const giorno = prev[dateKey];
      const wk = Number(giorno?.settimana) + 1;
      if (!giorno?.sessione?.length || !Number.isFinite(wk)) continue;

      let giornoCambiato = false;
      const sessione = giorno.sessione.map(ex => {
        if (ex.tipo !== "evat" || !ex.lift || ex.ciclo) return ex;
        const rm = rms[ex.lift] || 0;
        if (rm <= 0) return ex;
        const base = baseEvat(rm);
        const incV = incVecchio(rm), incN = incrementoEvat(rm);
        if (incV === incN) return ex;                        // niente da correggere

        let exCambiato = false;
        const serie = (ex.serie || []).map((s, i) => {
          const vecchio = Math.round((base + incV * Math.max(0, wk - (i + 1))) * 2) / 2;
          const nuovo = Math.round((base + incN * Math.max(0, wk - (i + 1))) * 2) / 2;
          if (Number(s.kg) !== vecchio || vecchio === nuovo) return s;   // modificato a mano o già giusto
          exCambiato = true;
          return { ...s, kg: String(nuovo), note: `${EVAT_REPS_MIG} @ ${nuovo} kg` };
        });
        if (!exCambiato) return ex;
        giornoCambiato = true;
        return { ...ex, serie };
      });

      if (giornoCambiato) { next[dateKey] = { ...giorno, sessione }; cambiato = true; }
    }
    return cambiato ? next : prev;
  });
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [profile?.squat1rm, profile?.dead1rm, profile?.bench1rm]);

// Correzione diario alimentare: nei giorni che hanno sia il riepilogo dello
// Storico sia dei pasti registrati, il riepilogo va tolto — altrimenti le sue
// calorie si sommano a quelle vere e il totale del giorno parte già alto.
useEffect(() => {
  setFoodLog(prev => {
    let cambiato = false;
    const next = { ...prev };
    for (const k of Object.keys(prev)) {
      const voci = prev[k] || [];
      const veri = voci.filter(v => !v.riepilogo);
      if (veri.length && veri.length !== voci.length) { next[k] = veri; cambiato = true; }
    }
    return cambiato ? next : prev;
  });
}, []);

// Correzione EMOM: le sessioni generate prima producevano una sola serie con
// reps "-", inutilizzabile. Un "EMOM 4' · 5 reps" sono 4 serie da 5, una per
// minuto: si riscrivono quelle future ancora nello stato originale.
useEffect(() => {
  const oggi = new Date();
  const oggiKey = `${oggi.getFullYear()}-${String(oggi.getMonth() + 1).padStart(2, "0")}-${String(oggi.getDate()).padStart(2, "0")}`;

  setSessions(prev => {
    let cambiato = false;
    const next = { ...prev };
    for (const dateKey of Object.keys(prev)) {
      if (dateKey < oggiKey) continue;
      const giorno = prev[dateKey];
      if (!giorno?.sessione?.length) continue;

      let giornoCambiato = false;
      const sessione = giorno.sessione.map(ex => {
        // Solo i blocchi ancora nella forma vecchia: una serie sola, reps "-", niente loggato
        const vecchio = (ex.serie || []).length === 1 && ex.serie[0]?.reps === "-" && !ex.serie[0]?.kg;
        if (!vecchio) return ex;
        const m = String(ex.commento || "").match(/EMOM\s*(\d+)\s*'?\s*[·:\-–]?\s*(\d+)\s*reps?/i);
        if (!m) return ex;
        const minuti = Number(m[1]), reps = Number(m[2]);
        if (!(minuti > 0 && minuti <= 60 && reps > 0)) return ex;

        giornoCambiato = true;
        return {
          ...ex,
          serie: Array.from({ length: minuti }, (_, i) => ({
            _id: `emom_${dateKey}_${i}_${Math.random().toString(36).slice(2, 7)}`,
            reps: String(reps), kg: "", tipo: "emom", minuto: i + 1,
            note: `Minuto ${i + 1} di ${minuti}`,
          })),
          commento: [
            `EMOM ${minuti}' · ${reps} ripetizioni ogni minuto`,
            `Allo scoccare di ogni minuto esegui ${reps} ripetizioni: il tempo che avanza è il recupero.`,
            `Totale ${minuti * reps} ripetizioni in ${minuti} minuti.`,
          ].join("\n"),
        };
      });

      if (giornoCambiato) { next[dateKey] = { ...giorno, sessione }; cambiato = true; }
    }
    return cambiato ? next : prev;
  });
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, []);

const saveP = (key, value) => { setActivePrefix(storagePrefix); saveLS(key, value); };
useEffect(() => { saveP("pb_profile", profile); }, [profile]);
// Il peso del profilo segue l'ultima pesata: calorie, livelli di forza e carichi
// devono partire tutti dallo stesso numero.
useEffect(() => {
  const w = latestBodyweight(bwLog, null);
  if (w > 0) setProfile(q => (Number(q.weight) === w ? q : { ...q, weight: w }));
}, [bwLog]);
useEffect(() => { saveP("pb_sessions", sessions); }, [sessions]);
useEffect(() => { saveP("pb_bw_log", bwLog); }, [bwLog]);
useEffect(() => { saveP("pb_wod_log", wodLog); }, [wodLog]);
useEffect(() => { saveP("pb_food_log", foodLog); }, [foodLog]);
useEffect(() => { saveP("pb_piano_pasti", pianoPasti); }, [pianoPasti]);
useEffect(() => { saveP("pb_my_foods", myFoods); }, [myFoods]);
useEffect(() => { saveP("pb_nutri_goals", nutriGoals); }, [nutriGoals]);
useEffect(() => { saveP("pb_recipes", recipes); }, [recipes]);
useEffect(() => { saveP("pb_waist_log", waistLog); }, [waistLog]);
useEffect(() => { saveP("pb_cardio_log", cardioLog); }, [cardioLog]);
useEffect(() => { saveP("pb_timerwod_log", timerWodLog); }, [timerWodLog]);

// ── Diario: colori gruppi muscolari ── (GROUP_COLORS è a livello modulo)
const SFORZO = { warmup: { color: "#58A6FF", label: "Risc." }, easy: { color: "#3FB950", label: "Facile" }, normal: { color: "#F0883E", label: "Medio" }, hard: { color: "#F85149", label: "Difficile" } };

// dayKey e groupOf sono ora a livello di modulo (vedi sopra): testabili e riusabili.

// Salva/aggiorna una sessione di un dato giorno con la scheda corrente come base
// amrapTestEntries e buildSessionFromProgramDay sono a livello di modulo (testabili): vedi sopra.

// Pianifica le 4 settimane di un protocollo nel calendario, a partire da startDate, sui giorni scelti

// ── EXERCISE EDITING (mantiene serie × reps × RIR invariati) ──
// ── Stato protocollo attivo ──────────────────────────────────────────────────
// Traccia quale protocollo è attivo, i giorni scelti, il punto di ripresa.
// Separato da sessions così sospendere/riprendere non tocca i dati loggati.
const [protocolState, setProtocolState] = useState(
  () => loadLS("pb_protocol_state", null)
);
const [operatorState, setOperatorState_] = useState(
  () => loadLS("pb_operator_state", null)
);
const setOperatorState = (s) => setOperatorState_(s);
useEffect(() => { saveP("pb_protocol_state", protocolState); }, [protocolState]);

// ── I protocolli creati dall'utente ──
// Si salva la forma che si modifica ({ sedute: [{ esercizi }] }); quella che il
// calendario sa leggere si ricava ogni volta. La registrazione avviene durante il
// render, non in un effetto: chi legge getProtocollo() nello stesso render deve
// già trovarli.
const [mieiProtocolli, setMieiProtocolli] = useState(() => loadLS("pb_miei_protocolli", []));
registraProtocolli(mieiProtocolli.map(p => (aSettimane(p) ? compilaSettimane(p) : compilaProtocollo(p))));
useEffect(() => { saveP("pb_miei_protocolli", mieiProtocolli); }, [mieiProtocolli]);

// I circuiti creati dall'utente (lib/mieiCircuiti.js)
const [mieiCircuiti, setMieiCircuiti] = useState(() => loadLS("pb_miei_circuiti", []));
useEffect(() => { saveP("pb_miei_circuiti", mieiCircuiti); }, [mieiCircuiti]);
// Quello che si sta creando ({}) o modificando: lo legge il Timer quando si apre
const [circuitoBozza, setCircuitoBozza] = useState(null);
const salvaCircuito = dati => {
  const c = creaCircuito(dati);
  setMieiCircuiti(prev => (prev.some(x => x.id === c.id) ? prev.map(x => (x.id === c.id ? c : x)) : [c, ...prev]));
  return c;
};
// I traguardi (lib/traguardi.js) e un allenamento arrivato da un link
const [traguardi, setTraguardi] = useState(() => loadLS("pb_traguardi", []));
useEffect(() => { saveP("pb_traguardi", traguardi); }, [traguardi]);
// I test dei massimali in programma (lib/testProgrammati.js)
const [testProgrammati, setTestProgrammati] = useState(() => loadLS("pb_test_programmati", {}) || {});
useEffect(() => { saveP("pb_test_programmati", testProgrammati); }, [testProgrammati]);
// La stessa app aperta due volte (icona e Chrome, dopo un link): ognuna salvava tutto il suo
// stato e cancellava quello scritto dall'altra. Qui si prende il nuovo appena l'altra salva.
// Una chiave tolta si ignora: è un ripristino a metà, il valore vero arriva subito dopo.
useEffect(() => {
  const chi = {
    pb_profile: setProfile, pb_sessions: setSessions, pb_bw_log: setBwLog, pb_wod_log: setWodLog, pb_food_log: setFoodLog,
    pb_piano_pasti: setPianoPasti, pb_my_foods: setMyFoods, pb_nutri_goals: setNutriGoals, pb_recipes: setRecipes, pb_waist_log: setWaistLog,
    pb_cardio_log: setCardioLog, pb_timerwod_log: setTimerWodLog, pb_protocol_state: setProtocolState, pb_operator_state: setOperatorState_,
    pb_miei_protocolli: setMieiProtocolli, pb_miei_circuiti: setMieiCircuiti, pb_traguardi: setTraguardi, pb_test_programmati: setTestProgrammati,
  };
  const arriva = e => {
    const k = Object.keys(chi).find(x => nsKey(x) === e.key);
    if (!k || e.newValue == null) return;
    try { const v = JSON.parse(e.newValue); chi[k](prev => (JSON.stringify(prev) === e.newValue ? prev : v)); } catch { /* scrittura illeggibile: resta la nostra */ }
  };
  window.addEventListener("storage", arriva);
  return () => window.removeEventListener("storage", arriva);
}, []);
const [ricevuto, setRicevuto] = useState(null);
const [paginaProtocolli, setPaginaProtocolli] = useState(null); // quella da cui aprire Protocolli, una volta sola
const eliminaCircuito = id => setMieiCircuiti(prev => prev.filter(x => x.id !== id));
const salvaProtocollo = (p) => {
  // Di quello in corso si tiene com'era: il diario si riscrive solo alla conferma
  const era = protocolState?.protocolloId === p.id && !protocolState.prima && mieiProtocolli.find(x => x.id === p.id);
  if (era) setProtocolState(ps => (ps?.protocolloId === p.id && !ps.prima ? { ...ps, prima: era } : ps));
  setMieiProtocolli(prev => (prev.some(x => x.id === p.id) ? prev.map(x => (x.id === p.id ? p : x)) : [...prev, p]));
};
// Il protocollo in corso, se è diverso da quello che c'è in calendario. In pausa no: le
// modifiche entrano riprendendolo. Il nome da solo non cambia nessuna seduta.
const modificheInSospeso = useMemo(() => {
  const prima = protocolState?.prima;
  if (!prima || protocolState.sospeso) return null;
  const ora = mieiProtocolli.find(x => x.id === protocolState.protocolloId);
  const senzaNome = x => JSON.stringify({ ...x, nome: "" });
  return ora && senzaNome(ora) !== senzaNome(prima) ? ora : null;
}, [protocolState, mieiProtocolli]);
const confermaModifiche = () => { if (modificheInSospeso) aggiornaProtocollo(modificheInSospeso); };
const annullaModifiche = () => {
  const { prima, ...resto } = protocolState || {};
  if (!prima) return;
  setMieiProtocolli(prev => prev.map(x => (x.id === prima.id ? { ...prima, nome: x.nome } : x)));
  setProtocolState(resto);
};
const eliminaProtocollo = (id) => {
  setMieiProtocolli(prev => prev.filter(x => x.id !== id));
  if (protocolState?.protocolloId === id) cancellaProtocollo();
};
// Toglie dal calendario le sedute indicate, tranne quelle con qualcosa di svolto.
const togliSeduteFuture = (chiavi) => setSessions(prev => {
  const next = { ...prev };
  for (const k of chiavi) if (next[k] && !sedutaToccata(next[k])) delete next[k];
  return next;
});

// Correzione 605: le sessioni generate prima ripiegavano sul 1RM quando il 6RM
// non era ancora stato inserito, proponendo carichi molto più alti del dovuto
// (per la panca il massimale stesso). Si ricalcolano le serie future dal 6RM
// corrente. Tocca solo le serie senza ripetizioni registrate: quelle già
// eseguite, o compilate a mano, restano come sono.
useEffect(() => {
  const oggi = new Date();
  const oggiKey = `${oggi.getFullYear()}-${String(oggi.getMonth() + 1).padStart(2, "0")}-${String(oggi.getDate()).padStart(2, "0")}`;

  setSessions(prev => {
    const sixState = protocolState?.sixRM || {};
    let cambiato = false;
    const next = { ...prev };

    for (const dateKey of Object.keys(prev)) {
      if (dateKey < oggiKey) continue;                    // il passato non si tocca
      const giorno = prev[dateKey];
      const wk = Number(giorno?.settimana);
      if (!giorno?.sessione?.length || !Number.isFinite(wk)) continue;

      let giornoCambiato = false;
      const sessione = giorno.sessione.map(ex => {
        if (ex.tipo !== "605" || !ex.lift) return ex;
        // Solo un 6RM inserito a mano: senza, il carico viene dal riferimento
        // recente con cui la seduta è stata generata, e il massimale del
        // profilo lo riscriverebbe con un numero più vecchio.
        const six = Number(sixState[ex.lift]) || 0;
        if (six <= 0) return ex;
        const attesi = carichi605(six, ex.settMetodo ?? (ex.ciclo ? wk % ex.ciclo : wk), (ex.serie || []).length || 4);

        let exCambiato = false;
        const serie = (ex.serie || []).map((s, i) => {
          if (String(s.reps || "").trim()) return s;      // già eseguita: non si tocca
          const nuovo = attesi[i];
          if (nuovo == null || Number(s.kg) === nuovo) return s;
          exCambiato = true;
          return { ...s, kg: String(nuovo), note: `${nuovo} kg (a cedimento)` };
        });
        if (!exCambiato) return ex;
        giornoCambiato = true;
        return { ...ex, serie };
      });

      if (giornoCambiato) { next[dateKey] = { ...giorno, sessione }; cambiato = true; }
    }
    return cambiato ? next : prev;
  });
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [profile?.squat1rm, profile?.bench1rm, profile?.dead1rm, protocolState?.sixRM]);

useEffect(() => { saveP("pb_operator_state", operatorState); }, [operatorState]);


// Da cosa i metodi calcolano i kg: massimali, Training Max del 5/3/1 e 6RM del 605.
// Carichi di riferimento: il meglio degli ultimi 30 giorni di allenamento,
// col massimale del profilo come riserva per le alzate mai loggate. È quello
// che chiedono i protocolli ibridi, ed è anche l'unico numero che resta vero
// nel tempo — il 1RM del profilo si inserisce una volta e poi invecchia.
const carichiMetodi = (sess, ripresa) => {
  const rif = riferimentiTutti(sess, profile, { bwLog }), bw = latestBodyweight(bwLog, profile);
  const daProfilo = z => (Number(z) > 0 && bw > 0 ? Number(z) + bw : 0);
  const rms = { ...rif };
  for (const k of ["squat", "bench", "dead", "military"]) rms[k] = Number(rif[k]) || 0;
  // Zavorrati: il riferimento è il totale (peso corporeo + zavorra); se non
  // c'è ancora nulla nei log si parte dalla zavorra del profilo più il corpo.
  rms.pullupZav = Number(rif.pullupZav) || daProfilo(profile?.pullupZav1rm);
  rms.dipZav = Number(rif.dipZav) || daProfilo(profile?.dipZav1rm);
  // Training Max: quello aggiornato dopo gli AMRAP, altrimenti il 90% del massimale.
  // Il 6RM vive solo in protocolState.sixRM. Chiavi "<lift>_tm" e "<lift>_6rm".
  for (const k of ["squat", "bench", "dead", "pullupZav", "dipZav", "military"]) rms[`${k}_tm`] = Number(ripresa?.trainingMax?.[k]) || trainingMax(rms[k]);
  for (const [k, v] of Object.entries(protocolState?.sixRM || {})) if (Number(v) > 0) rms[`${k}_6rm`] = Number(v);
  return rms;
};
// Si può mettere lì una seduta? Mai sopra il lavoro svolto o scritto a mano.
const giornoLibero = (gia, id, sostituisci) => {
  if (!gia?.sessione?.length) return true;
  if (!(gia.fromProtocol || gia.fromHybrid || gia.tipoHybrid) || sedutaToccata(gia)) return false;
  if (gia.fromProtocol && gia.sessione.some(e => !e.fromProtocol)) return false; // ci ha aggiunto qualcosa l'utente
  return gia.protocolloId === id || sostituisci;
};
// Il Training Max da cui parte il 5/3/1: da qui vive nello stato e si aggiorna dopo gli AMRAP
const conTrainingMax = (stato, lift531, ripresa) => {
  if (!lift531.length) return stato;
  const rms = carichiMetodi(sessions, ripresa), tm = { ...(ripresa?.trainingMax || {}) };
  for (const lift of lift531) if (!tm[lift] && rms[lift] > 0) tm[lift] = trainingMax(rms[lift]);
  return { ...stato, trainingMax: tm };
};

// I massimali con cui si scrivono i kg restano nello stato: finché il protocollo non è cominciato
// le sue sedute seguono quelli nuovi (lib/carichiInAttesa.js)
const carichiDi = ripresa => ({ rms: carichiMetodi(sessions, ripresa), bw: latestBodyweight(bwLog, profile) });
useEffect(() => {
  const st = protocolState;
  if (!st?.carichi || !inAttesa(sessions, st)) return;
  const ora = carichiDi(st), rms = massimaliSaliti(st.carichi.rms, ora.rms), p = mieiProtocolli.find(x => x.id === st.protocolloId);
  if (!rms || !p) return;
  const nuovi = { rms, bw: ora.bw }, c = aSettimane(p) ? null : compilaProtocollo(p);
  const costruisci = (s, x) => {
    if (c) return c.giorni[s.giornoTipoIdx] ? buildSessioneProtocollo(c, s.giornoTipoIdx, s.settimana, x.rms, x.bw) : null;
    const n = p.piano.length, voci = p.piano[s.settimana % n]?.[s.giornoNellaSettimana];
    return voci ? sedutaDelGiorno(p, { voci, settimana: s.settimana, giorno: s.giornoNellaSettimana, giro: Math.floor(s.settimana / n) }, { ...x, pesi: st.pesi }) : null;
  };
  setSessions(prev => alzaCarichi(prev, st, { oggi: oggiChiave(), costruisci, prima: st.carichi, ora: nuovi }));
  setProtocolState(ps => ps && ({ ...ps, carichi: nuovi, ...(ps.trainingMax ? { trainingMax: Object.fromEntries(Object.entries(ps.trainingMax).map(([k, v]) => [k, Math.max(v, rms[`${k}_tm`] || 0)])) } : {}) }));
}, [sessions, profile, bwLog, protocolState, mieiProtocolli]); // eslint-disable-line react-hooks/exhaustive-deps

// Mette in calendario un protocollo a settimane (lib/settimane.js). `pesi`: { ultimi, piu, perGiro }
const pianificaSettimane = (p, { lunedi, giri = 1, pesi = {}, da = { settimana: 0, giorno: 0 }, sostituisci = false }) => {
  const ripresa = protocolState?.protocolloId === p.id && protocolState?.sospeso ? protocolState : null;
  // Rifacendo quello appena finito il Training Max resta quello raggiunto
  const prima = ripresa || (protocolState?.protocolloId === p.id ? protocolState : null);
  const oggi = oggiChiave(), slots = slotSettimane(p, { lunedi, giri, da }).filter(s => s.date >= oggi);
  // Gli scarti si fissano all'avvio: riprendendo dopo una pausa il piano resta quello
  const scarti = pesi.scarti || (pesi.ultimi ? scartiUltimaVolta(p, sessions) : {});
  setSessions(prev => {
    const next = { ...prev }, rms = carichiMetodi(prev, prima), bw = latestBodyweight(bwLog, profile);
    for (const slot of slots) if (giornoLibero(next[slot.date], p.id, sostituisci)) next[slot.date] = sedutaDelGiorno(p, slot, { rms, bw, pesi: { ...pesi, scarti } });
    return next;
  });
  const lift531 = [...new Set(p.piano.flat(2).filter(v => v.metodo === "531").map(v => liftDaNome(v.nome)).filter(Boolean))];
  setProtocolState(conTrainingMax({
    protocolloId: p.id, startDate: slots[0]?.date || lunedi, sospeso: false, settimanaRipresa: da.settimana, giornoRipresa: da.giorno,
    inizio: ripresa?.inizio || slots[0]?.date || lunedi, lunedi, da, giri, pesi: { ...pesi, scarti }, carichi: carichiDi(prima),
    ...(protocolState?.sixRM ? { sixRM: protocolState.sixRM } : {}),
  }, lift531, prima));
};
// Dopo una modifica al piano: riscrive le sedute ancora da fare, le altre restano
const aggiornaSettimane = p => {
  const { lunedi, da, giri = 1, pesi } = protocolState || {};
  if (!lunedi || protocolState.protocolloId !== p.id || protocolState.sospeso) return;
  setSessions(prev => ricolloca(p, prev, {
    slots: slotSettimane(p, { lunedi, giri, da }), oggi: oggiChiave(), dal: protocolState.inizio || "", libero: g => giornoLibero(g, p.id),
    dati: { rms: carichiMetodi(prev, protocolState), bw: latestBodyweight(bwLog, profile), pesi },
  }));
  setProtocolState({ ...protocolState, prima: undefined, carichi: carichiDi(protocolState) });
};

// ABA, BAB…: quello del protocollo com'è adesso, se è fatto per gli stessi giorni
const ordineOra = p => { const d = protocolState?.giorni?.length; return p?.calendario?.giorni?.length === d ? ordineScelto(p, d) : protocolState?.ordine || null; };
// Lo stesso per i protocolli a sedute
const aggiornaProtocollo = p => {
  if (aSettimane(p)) { aggiornaSettimane(p); return; }
  if (!protocolState || protocolState.protocolloId !== p.id || protocolState.sospeso) return;
  const ordine = ordineOra(p);
  const c = compilaProtocollo(p), lift531 = [...new Set(c.giorni.flatMap(g => g.esercizi).filter(e => e.tipo === "percentuale_531").map(e => e.lift))];
  setSessions(prev => aggiornaSedute(c, prev, {
    giorni: protocolState.giorni, ordine, dal: protocolState.inizio || protocolState.startDate || "", oggi: oggiChiave(), libero: g => giornoLibero(g, p.id),
    rms: carichiMetodi(prev, protocolState), bw: latestBodyweight(bwLog, profile),
  }));
  setProtocolState(conTrainingMax({ ...protocolState, prima: undefined, ordine, carichi: carichiDi(protocolState) }, lift531, protocolState));
};

// Sposta in avanti quello che resta del protocollo (lib/rimanda.js), con "Annulla"
const rimanda = mappa => {
  const date = [...new Set([...Object.keys(mappa), ...Object.values(mappa)])], prima = Object.fromEntries(date.map(k => [k, sessions[k]]));
  setSessions(prev => applicaRimando(prev, mappa));
  const riparte = Object.values(mappa).sort()[0];
  setSelectedDay(riparte);
  setTolto({ testo: "Protocollo rimandato", key: riparte, rimetti: () => setSessions(prev => {
    const n = { ...prev };
    for (const k of date) if (prima[k] === undefined) delete n[k]; else n[k] = prima[k];
    return n;
  }) });
};

// Piazza le sessioni future del protocollo sul calendario dal punto di ripresa.
// `sostituisci`: nei giorni già occupati da una seduta generata e mai svolta mette
// quella nuova. Senza, quei giorni restano com'erano. Il lavoro svolto e le sedute
// scritte a mano non si toccano in nessun caso.
const pianificaProtocollo = (protocollo, giorni, dataDal, settimanaStart = 0, giornoStart = 0, { sostituisci = false, ordine = null } = {}) => {
  const ripresa = protocolState?.protocolloId === protocollo.id && protocolState?.sospeso ? protocolState : null;
  const slots = generaSlotCalendario({ protocollo, giorni, dataDal, settimanaStart, giornoStart, ordine });
  const oggi = oggiChiave();
  setSessions(prev => {
    const next = { ...prev };
    const _rms = carichiMetodi(prev, ripresa);
    const _bw = latestBodyweight(bwLog, profile);
    for (const slot of slots) {
      if (slot.date < oggi) continue;               // non sovrascrive il passato
      if (!giornoLibero(next[slot.date], protocollo.id, sostituisci)) continue;
      const sess = buildSessioneProtocollo(protocollo, slot.giornoTipoIdx, slot.settimana, _rms, _bw);
      if (sess) next[slot.date] = { ...sess, giornoNellaSettimana: slot.giornoNellaSettimana };
    }
    return next;
  });
  const stato = {
    protocolloId: protocollo.id,
    giorni,
    ...(ordine ? { ordine } : {}),
    startDate: dataDal,
    sospeso: false,
    settimanaRipresa: settimanaStart,
    giornoRipresa: giornoStart,
    carichi: carichiDi(ripresa),
  };
  // Dove è cominciato davvero: startDate si sposta a ogni ripresa, e contare le
  // sedute da lì farebbe sparire quelle fatte prima della pausa.
  stato.inizio = ripresa?.inizio || ripresa?.startDate || dataDal;
  if (protocolState?.sixRM) stato.sixRM = protocolState.sixRM;
  const lift531 = [...new Set(protocollo.giorni.flatMap(g => g.esercizi).filter(e => e.tipo === "percentuale_531").map(e => e.lift))];
  setProtocolState(conTrainingMax(stato, lift531, ripresa));
};

// Sospende il protocollo: rimuove le sessioni future con fromProtocol:true,
// salva il punto di ripresa (settimana e giorno del protocollo dove ci si è fermati).
const sospendiProtocollo = () => {
  if (!protocolState) return;
  const oggi = oggiChiave();
  let settimanaRipresa = protocolState.settimanaRipresa;
  let giornoRipresa = protocolState.giornoRipresa;
  setSessions(prev => {
    const next = { ...prev };
    let found = false;
    // Itera in ordine cronologico per trovare il punto di ripresa corretto
    for (const k of Object.keys(next).sort()) {
      if (k <= oggi) continue;
      const v = next[k];
      if (v?.fromProtocol && v?.protocolloId === protocolState.protocolloId) {
        // Salva il punto di ripresa dalla prima sessione futura rimossa (settimana + giorno nella settimana)
        if (!found && v.settimana !== undefined) {
          settimanaRipresa = v.settimana;
          // giornoNellaSettimana è salvato nella sessione — usa quello se disponibile
          giornoRipresa = typeof v.giornoNellaSettimana === "number" ? v.giornoNellaSettimana : 0;
          found = true;
        }
        delete next[k];
      }
    }
    return next;
  });
  setProtocolState(prev => ({ ...prev, sospeso: true, settimanaRipresa, giornoRipresa }));
};

// Riprende il protocollo: ri-pianifica dal punto salvato, a partire da oggi.
const riprendiProtocollo = () => {
  if (!protocolState?.sospeso) return;
  const protocollo = getProtocollo(protocolState.protocolloId);
  if (!protocollo?.giorni.length) return;
  // Oggi c'è ancora la sua seduta (o quella già fatta): la prossima comincia da domani, o andrebbe persa
  const oggi = sessions[oggiChiave()]?.sessione?.length ? giorniPrima(oggiChiave(), -1) : oggiChiave();
  if (aSettimane(protocollo)) {
    const { settimanaRipresa: settimana = 0, giornoRipresa: giorno = 0, giri, pesi } = protocolState;
    pianificaSettimane(protocollo, { lunedi: lunediDiRipresa(giorno, oggi), giri, pesi, da: settimana < protocollo.piano.length * (giri || 1) ? { settimana, giorno } : { settimana: 0, giorno: 0 } });
    return;
  }
  pianificaProtocollo(
    protocollo,
    protocolState.giorni,
    oggi,
    protocolState.settimanaRipresa,
    protocolState.giornoRipresa,
    { ordine: ordineOra(mieiProtocolli.find(x => x.id === protocollo.id)) }
  );
  setProtocolState(prev => ({ ...prev, sospeso: false }));
};

// Cancella il protocollo: rimuove solo le sessioni future con fromProtocol:true.
// Le sessioni passate (loggate o saltate) restano intatte.
const cancellaProtocollo = () => {
  const oggi = oggiChiave();
  setSessions(prev => {
    const next = { ...prev };
    for (const [k, v] of Object.entries(next)) {
      if (k <= oggi) continue;
      if (v?.fromProtocol && (!protocolState || v?.protocolloId === protocolState.protocolloId)) {
        delete next[k];
      }
    }
    return next;
  });
  setProtocolState(null);
};


  // ── Azioni sessioni ────────────────────────────────────────────────────────
  const todayKeyNow = () => { const d = new Date(); return dayKey(d.getFullYear(), d.getMonth(), d.getDate()); };

  // === updateSet ===
  // `id`: la serie che si crede di scrivere. Chi salva mentre sparisce dallo schermo
  // può arrivare quando gli indici sono già scalati: se non è più lei, si ignora.
  const updateSet = (key, ei, si, patch, id) => {
    const buone = Object.entries(patch).filter(([k, v]) => !assurdo(k, v));
    if (!buone.length) return;
    patch = Object.fromEntries(buone);
    const altra = g => id && g?.sessione?.[ei]?.serie?.[si]?._id !== id;
    if (altra(sessions[key])) return;
    setSessions(prev => {
      if (!prev[key] || altra(prev[key])) return prev;
      const sess = deepClone(prev[key]);
      // Timbra l'orario quando si registra un valore reale (kg o reps non vuoti): serve a derivare la
      // durata della seduta come (ultimo − primo timestamp), senza un cronometro fragile. Non si timbra
      // quando si svuota un campo, per non spostare i confini temporali cancellando un dato.
      const writesValue = ("kg" in patch && patch.kg !== "" && patch.kg != null) || ("reps" in patch && patch.reps !== "" && patch.reps != null);
      const oggi = todayKeyNow();
      const spunta = patch.eseguita === true;
      const segnaFatta = writesValue || spunta || !!patch.sforzo || (patch.rir !== "" && patch.rir != null);
      const stamped = { ...patch };
      if (key > oggi) {
        // Un giorno che deve arrivare si prepara, non si svolge
        if (segnaFatta) stamped.daFare = true;
      } else {
        // La spunta messa nei giorni dopo non sposta l'orario della seduta
        if (writesValue || (spunta && key === oggi)) stamped.ts = Date.now();
        if (segnaFatta) stamped.daFare = undefined;
      }
      const nuova = { ...sess.sessione[ei].serie[si], ...stamped };
      for (const k of ["daFare", "ts"]) if (nuova[k] === undefined) delete nuova[k];
      sess.sessione[ei].serie[si] = nuova;
      // BUG 15: recalcSession è costoso su sessioni grandi (P3: 50+ serie) — eseguilo solo
      // quando l'utente ha effettivamente inserito un valore, non ad ogni keystroke intermedio.
      return ("kg" in patch || "reps" in patch || "sec" in patch) ? { ...prev, [key]: recalcSession(sess) } : { ...prev, [key]: sess };
    });

    // ── Recupero: parte nel passaggio da "da fare" a "fatta", solo oggi ──
    if (key === todayKeyNow()) {
      const sess0 = sessions[key], ex0 = sess0?.sessione?.[ei], s0 = ex0?.serie?.[si];
      if (s0) {
        const scritto = ["kg", "reps", "sec"].some(k => patch[k] !== "" && patch[k] != null);
        const fatta = patch.eseguita === true || scritto || !!patch.sforzo || (patch.rir !== "" && patch.rir != null);
        if (patch.daFare) togliRecuperoDi(key, ei, si, s0._id);
        else if (fatta && !serieSvolta(s0, ex0, sess0)) {
          const dopo = { ...sess0, sessione: sess0.sessione.map((x, i) => (i !== ei ? x : { ...x, serie: x.serie.map((y, j) => (j !== si ? y : { ...y, ...patch, daFare: undefined, eseguita: true })) })) };
          if (avviaRecupero(dopo, key, ei, si)) sbloccaAudio();
        }
      }
    }

    // ── 5/3/1: aggiornamento Training Max post-AMRAP (guardia per-lift) ──
    // Separato dall'updater di sessions: quando si logga le reps della serie AMRAP
    // di settimana 3 o 7 (fine blocco), il TM del lift sale dell'incremento fisso
    // se reps ≥ minimo prescritto (1), altrimenti resta. TM in protocolState (Opzione B).
    const exNow = sessions[key]?.sessione?.[ei];
    const serieNow = exNow?.serie?.[si];
    const wk0 = exNow?.settMetodo ?? (typeof exNow?.settimana === 'number' ? exNow.settimana : -1);
    // La terza settimana di ogni ciclo di quattro: 3, 7, 11…
    const isAmrapBlockEnd = wk0 >= 0 && wk0 % 4 === 2;
    const e531 = exNow?.tipo === '531' || exNow?.tipo === 'percentuale_531';
    if (e531 && serieNow?.amrap && exNow.lift && protocolState && sessions[key]?.protocolloId === protocolState.protocolloId &&
        isAmrapBlockEnd && 'reps' in patch && patch.reps !== '' && patch.reps != null) {
      const lift = exNow.lift;
      // Si riparte sempre dal TM che c'era PRIMA di questa serie: correggere le
      // ripetizioni non deve sommare l'aumento una seconda volta.
      const segno = `${key}|${lift}`;
      const prima = Number(protocolState.tmPrima?.[segno] ?? protocolState.trainingMax?.[lift]) || 0;
      if (prima > 0) {
        const nuovoTM = aggiornaTMdopoAmrap(prima, lift, Number(patch.reps) || 0, 1);
        setProtocolState(ps => ps && ({
          ...ps,
          trainingMax: { ...(ps.trainingMax || {}), [lift]: nuovoTM },
          tmPrima: { ...(ps.tmPrima || {}), [segno]: prima },
        }));
        // Le settimane dopo sono già in calendario coi carichi vecchi: si
        // aggiornano quelle non ancora svolte.
        const bw = latestBodyweight(bwLog, profile);
        setSessions(prev => {
          const next = { ...prev };
          for (const k of Object.keys(prev)) {
            const g = prev[k];
            if (k <= key || g?.protocolloId !== protocolState.protocolloId || sedutaToccata(g)) continue;
            if (!g.sessione?.some(e => e.tipo === 'percentuale_531' && e.lift === lift)) continue;
            next[k] = { ...g, sessione: g.sessione.map(e => {
              if (e.tipo !== 'percentuale_531' || e.lift !== lift) return e;
              const w = Number(g.settimana) || 0;
              const attese = serie531(nuovoTM, (e.settMetodo ?? (e.ciclo ? w % e.ciclo : w)) + 1);
              return {
              ...e,
              commento: String(e.commento || '').replace(/TM = [\d.,]+ kg/, `TM = ${nuovoTM} kg`),
              serie: e.serie.map((x, i) => (attese[i] ? { ...x, kg: String(isWeightedLift(lift) ? zavorraFromTotal(attese[i].kg, bw) : attese[i].kg) } : x)),
              };
            }) };
          }
          return next;
        });
      }
    }
  };
  // === topSetOf ===
  const topSetOf = serie => {
    const withKg = (serie || []).filter(s => s.kg !== "" && s.kg != null);
    if (!withKg.length) return null;
    const top = withKg.reduce((a, b) => (Number(b.kg) > Number(a.kg) ? b : a));
    return { kg: top.kg, reps: top.reps != null ? top.reps : 8 };
  };
  // === addSetToEx ===
  const addSetToEx = (key, ei) => {
    const s0 = sessions[key];
    if (key === todayKeyNow() && s0?.sessione?.[ei]) {
      recuperoDopoAggiunta({ ...s0, sessione: s0.sessione.map((x, i) => (i === ei ? { ...x, serie: [...(x.serie || []), { daFare: true }] } : x)) }, key, ei);
    }
    setSessions(prev => {
      if (!prev[key]?.sessione?.[ei]) return prev; // sessione o esercizio inesistente: no-op sicuro
      const sess = deepClone(prev[key]);
      const serie = sess.sessione[ei].serie || (sess.sessione[ei].serie = []);
      const last = serie[serie.length - 1];
      let kg = last && last.kg !== "" && last.kg != null ? last.kg : "";
      let reps = last ? last.reps : 8;
      if (kg === "") {
        // nessun kg nella serie precedente → usa l'ultima volta che hai fatto questo esercizio
        const lt = lastTimeForExercise(prev, sess.sessione[ei].nome, key);
        const top = lt && topSetOf(lt.serie);
        if (top) { kg = top.kg; reps = top.reps; }
      }
      // In un protocollo con "8-10" anche la serie in più è da 8-10, non da quante ne sono uscite prima
      const x = sess.sessione[ei], previste = x.fromProtocol && (x.settimaneData?.[0]?.reps ?? x.settimaneData?.reps);
      if (x.settimaneData?.[0]?.tempo) reps = ""; else if (/^\d+-\d+$/.test(previste || "")) reps = previste;
      serie.push({ _id: newSerieId(), kg, reps, ...(x.settimaneData?.[0]?.tempo && last?.sec ? { sec: last.sec } : {}), sforzo: null, daFare: true });
      return { ...prev, [key]: recalcSession(sess) };
    });
  };
  // === removeSet ===
  const removeSet = (key, ei, si) => {
    // Commit any mid-edit inline value before splicing (prevents stale InlineSetCard local state).
    try { if (document.activeElement?.blur) document.activeElement.blur(); } catch {}
    setSessions(prev => {
      if (!prev[key]) return prev;
      const sess = deepClone(prev[key]);
      if (!sess.sessione[ei]) return prev;
      sess.sessione[ei].serie.splice(si, 1);
      return { ...prev, [key]: recalcSession(sess) };
    });
  };
  // === moveSession ===
  const moveSession = (from, to) => {
    if (!from || !to || from === to) return;
    // Forza il commit di un eventuale input inline ancora in focus (kg/reps non salvati): senza questo,
    // spostando la sessione mentre un campo è in editing il valore digitato andrebbe perso (il componente
    // della serie viene smontato al cambio giorno). blur() fa scattare onBlur → commit nel diario.
    try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch {}
    setSessions(prev => applySessionMove(prev, from, to));
    setSelectedDay(to);
    setMovingDay(null);
  };
  // === logCardio ===
  const logCardio = (input, dateKey = todayKeyNow()) => {
    const norm = normalizeCardio(input);
    if (!norm) return false;
    const entry = { id: "cardio_" + Date.now() + "_" + Math.floor(Math.random() * 1e6), ...norm, ts: Date.now() };
    setCardioLog(prev => ({ ...prev, [dateKey]: [...(prev[dateKey] || []), entry] }));
    return true;
  };
  // === Nutrizione: diario alimentare ===
  // Aggiunge una voce al pasto del giorno. Se "salva" è true la memorizza anche
  // fra i propri alimenti, così la volta dopo si riusa senza reinserire i valori.
  const addFood = (dateKey, voce, salva = false) => {
    const v = {
      id: "food_" + Date.now() + "_" + Math.floor(Math.random() * 1e6),
      pasto: voce.pasto || "Colazione",
      nome: (voce.nome || "").trim(),
      qta: (voce.qta || "").trim(),
      kcal: Number(voce.kcal) || 0,
      carb: Number(voce.carb) || 0,
      prot: Number(voce.prot) || 0,
      gras: Number(voce.gras) || 0,
      ts: Date.now(),
    };
    // Micronutrienti: si portano dietro solo quelli valorizzati, così le voci
    // senza dettaglio restano leggere.
    for (const id of MICRO_IDS) {
      const n = Number(voce?.[id]);
      if (Number.isFinite(n) && n > 0) v[id] = n;
    }
    if (!v.nome) return false;
    // Se il giorno aveva un riepilogo dallo Storico, registrare un pasto vero lo
    // rende obsoleto: va tolto, altrimenti il totale conterebbe due volte.
    setFoodLog(prev => ({
      ...prev,
      [dateKey]: [...(prev[dateKey] || []).filter(x => !x.riepilogo), v],
    }));
    if (salva) {
      setMyFoods(prev => {
        const esiste = prev.some(f => f.nome.toLowerCase() === v.nome.toLowerCase() && f.qta === v.qta);
        if (esiste) return prev;
        const mf = { id: "mf_" + Date.now(), nome: v.nome, qta: v.qta, kcal: v.kcal, carb: v.carb, prot: v.prot, gras: v.gras };
        for (const id of MICRO_IDS) if (v[id] > 0) mf[id] = v[id];
        return [...prev, mf];
      });
    }
    return true;
  };
  const removeFood = (dateKey, id) => {
    setFoodLog(prev => {
      const list = (prev[dateKey] || []).filter(f => f.id !== id);
      if (!list.length) { const c = { ...prev }; delete c[dateKey]; return c; }
      return { ...prev, [dateKey]: list };
    });
  };
  // "Annulla" dopo una ×: la voce torna dov'era
  const rimettiFood = (dateKey, voce, posto) => setFoodLog(prev => {
    const list = prev[dateKey] || [];
    if (list.some(f => f.id === voce.id) || (voce.riepilogo && list.length)) return prev;
    return { ...prev, [dateKey]: [...list.slice(0, posto), voce, ...list.slice(posto)] };
  });
  const programmaPasti = (giorni) => {
    const nuovi = programma(giorni, foodLog, oggiChiave());
    setPianoPasti(prev => ({ ...prev, ...nuovi }));
    return Object.keys(nuovi).sort();
  };
  const togliPrevisti = (dateKey, pasto = null) => setPianoPasti(prev => stacca(prev, dateKey, pasto).piano);
  const mangiatiPrevisti = (dateKey, pasto = null) => {
    const presi = stacca(pianoPasti, dateKey, pasto).presi.map(v => ({ ...v, ts: Date.now() }));
    if (!presi.length) return;
    togliPrevisti(dateKey, pasto);
    setFoodLog(prev => ({ ...prev, [dateKey]: [...(prev[dateKey] || []).filter(v => !v.riepilogo), ...presi] }));
  };
  // Cambia la quantità di una voce già nel diario: kcal e macro si riscalano in
  // proporzione, così non serve rifare i conti a mano.
  const updateFoodQta = (dateKey, id, nuovaQta) => {
    setFoodLog(prev => ({
      ...prev,
      [dateKey]: (prev[dateKey] || []).map(v => {
        if (v.id !== id) return v;
        const n = riscalaVoce(v, nuovaQta);
        return n.kcal > 20000 ? v : n; // uno zero di troppo: resta com'era
      }),
    }));
  };

  const logVita = (dateKey, cm) => {
    const v = Number(cm);
    if (!(v > 0)) { setWaistLog(prev => { const c = { ...prev }; delete c[dateKey]; return c; }); return; }
    setWaistLog(prev => ({ ...prev, [dateKey]: { cm: v, ts: Date.now() } }));
  };

  // Copia i pasti di un altro giorno: se mangi spesso allo stesso modo evita di
  // reinserire tutto. Si aggiunge a quanto già registrato, non lo sostituisce.
  const copiaGiornoCibo = (daKey, aKey) => {
    if (!daKey || !aKey || daKey === aKey) return 0;
    let n = 0;
    setFoodLog(prev => {
      const sorgente = (prev[daKey] || []).filter(v => !v.riepilogo);
      if (!sorgente.length) return prev;
      const copie = sorgente.map((v, i) => ({
        ...v,
        id: "food_" + Date.now() + "_" + i + "_" + Math.floor(Math.random() * 1e4),
        ts: Date.now(),
      }));
      n = copie.length;
      // Anche qui il riepilogo dello Storico decade davanti ai pasti veri
      return { ...prev, [aKey]: [...(prev[aKey] || []).filter(v => !v.riepilogo), ...copie] };
    });
    return n;
  };

  const removeMyFood = (id) => setMyFoods(prev => prev.filter(f => f.id !== id));
  const updateMyFood = (id, cibo) => setMyFoods(prev => prev.map(f => {
    if (f.id !== id) return f;
    const n = k => Math.max(0, Number(cibo[k]) || 0);
    const nuovo = { id, nome: cibo.nome.trim(), qta: (cibo.qta || "").trim(), kcal: n("kcal"), carb: n("carb"), prot: n("prot"), gras: n("gras") };
    for (const m of MICRO_IDS) if (n(m) > 0) nuovo[m] = n(m);
    return nuovo;
  }));
  // Stesso cibo, nome nuovo: nel diario, nei pasti previsti e dentro le ricette
  const rinominaCibo = (vecchio, nome) => {
    const v = vecchio.trim().toLowerCase(), cambia = l => l.map(x => (x.nome?.trim().toLowerCase() === v && !x.riepilogo ? { ...x, nome } : x));
    const giorni = log => Object.fromEntries(Object.entries(log).map(([k, l]) => [k, cambia(l)]));
    setFoodLog(giorni); setPianoPasti(giorni);
    setRecipes(prev => prev.map(r => ({ ...r, ingredienti: cambia(r.ingredienti || []) })));
  };
  // === Ricette ===
  // Una ricetta è un insieme di ingredienti diviso in porzioni: aggiungendola
  // al diario si conteggia una porzione, non l'intera preparazione.
  const saveRecipe = (ricetta) => {
    const nome = (ricetta.nome || "").trim();
    if (!nome || !(ricetta.ingredienti || []).length) return false;
    const r = {
      id: ricetta.id || "rc_" + Date.now() + "_" + Math.floor(Math.random() * 1e6),
      nome,
      porzioni: Math.max(1, Number(ricetta.porzioni) || 1),
      ingredienti: ricetta.ingredienti.map(i => ({
        nome: (i.nome || "").trim(), qta: (i.qta || "").trim(),
        kcal: Number(i.kcal) || 0, carb: Number(i.carb) || 0,
        prot: Number(i.prot) || 0, gras: Number(i.gras) || 0,
        ...soloMicro(i),
      })),
    };
    setRecipes(prev => prev.some(x => x.id === r.id) ? prev.map(x => x.id === r.id ? r : x) : [...prev, r]);
    return true;
  };
  const removeRecipe = (id) => setRecipes(prev => prev.filter(r => r.id !== id));

  // Riepilogo di una giornata passata: un'unica voce coi totali, senza dettaglio
  // dei pasti. Serve a recuperare lo storico. Se il giorno ha già un riepilogo
  // lo sostituisce; se ha pasti veri li lascia stare e non fa nulla.
  const setRiepilogoGiorno = (dateKey, { kcal, carb, prot, gras, digiuno = false }) => {
    const k = Number(kcal) || 0;
    setFoodLog(prev => {
      const esistenti = prev[dateKey] || [];
      const veri = esistenti.filter(v => !v.riepilogo);
      if (veri.length) return prev;                 // giorno già dettagliato: non tocco
      if (k <= 0 && !digiuno) { const c = { ...prev }; delete c[dateKey]; return c; }
      return {
        ...prev,
        [dateKey]: [{
          id: "riep_" + dateKey, riepilogo: true, pasto: "Riepilogo",
          nome: digiuno ? "Digiuno" : "Totale giornata", qta: "", ...(digiuno ? { digiuno: true } : {}),
          kcal: k, carb: Number(carb) || 0, prot: Number(prot) || 0, gras: Number(gras) || 0,
          ts: Date.now(),
        }],
      };
    });
  };

  // Una giornata ricevuta (lib/dieta.js) si aggiunge ai pasti già segnati; un totale
  // senza pasti o un digiuno vanno solo in un giorno vuoto.
  const importaDieta = (dateKey, { voci, digiuno }) => {
    if (digiuno) { setRiepilogoGiorno(dateKey, { kcal: 0, digiuno: true }); return; }
    const somma = voci.filter(v => v.riepilogo);
    if (somma.length) { setRiepilogoGiorno(dateKey, somma[0]); return; }
    setFoodLog(prev => ({
      ...prev,
      [dateKey]: [...(prev[dateKey] || []).filter(v => !v.riepilogo), ...voci.map((v, i) => ({ ...v, id: `food_${Date.now()}_${i}_${Math.floor(Math.random() * 1e4)}`, ts: Date.now() }))],
    }));
  };

  // === updateCardio ===
  // Un'attività aerobica si registra spesso in due momenti: prima il tempo che
  // si vuole fare, poi al rientro i chilometri effettivi. Aggiornare la voce
  // esistente evita di cancellarla e reinserirla, e conserva id e data.
  const updateCardio = (dateKey, id, patch) => {
    // L'esito si decide qui, non dentro setCardioLog: React può eseguire quella
    // funzione più tardi, e il modale restava aperto come se non avesse salvato.
    const voce = (cardioLog[dateKey] || []).find(e => e.id === id);
    const norm = voce && normalizeCardio({ ...voce, ...patch });
    if (!norm) return false;                   // patch che svuota tipo o durata: si ignora
    setCardioLog(prev => ({ ...prev, [dateKey]: (prev[dateKey] || []).map(e => (e.id === id ? { ...e, bpm: undefined, luogo: undefined, dislivello: undefined, ...norm } : e)) }));
    return true;
  };

  // Il cardio fatto dentro un circuito (Afterburner sulla cyclette): resta legato
  // al circuito, così cancellarlo o spostarlo di giorno si porta dietro i minuti.
  // `voce` null lo toglie.
  const salvaCardioEsercizio = (dateKey, ei, voce) => {
    const n = voce && normalizeCardio(voce);
    if (voce && !n) return false;
    if (!sessions[dateKey]?.sessione?.[ei]) return false;
    setSessions(prev => {
      const sess = prev[dateKey];
      if (!sess?.sessione?.[ei]) return prev;
      const { runData, ...ex } = sess.sessione[ei];
      if (n) ex.runData = { tipo: n.tipo, sec: n.durataMin * 60 + n.durataSec, km: n.distanzaKm, intensita: n.intensita, nota: n.nota, ts: Date.now(), ...(n.bpm ? { bpm: n.bpm } : {}), ...(n.luogo ? { luogo: n.luogo } : {}), ...(n.dislivello ? { dislivello: n.dislivello } : {}), ...(voce.sprint ? { sprint: voce.sprint } : {}), ...(runData?.tratti ? { tratti: runData.tratti } : {}) };
      return { ...prev, [dateKey]: { ...sess, sessione: sess.sessione.map((e, i) => (i === ei ? ex : e)) } };
    });
    return true;
  };

  // Solo i battiti, senza toccare il resto: li chiede il cronometro a fine lavoro
  const segnaBattiti = (dateKey, ei, bpm) => setSessions(prev => {
    const sess = prev[dateKey];
    if (!sess?.sessione?.[ei]?.runData) return prev;
    const { bpm: _, ...rd } = sess.sessione[ei].runData; // eslint-disable-line no-unused-vars
    return { ...prev, [dateKey]: { ...sess, sessione: sess.sessione.map((e, i) => (i === ei ? { ...e, runData: { ...rd, ...(Number(bpm) ? { bpm: Math.round(Number(bpm)) } : {}) } } : e)) } };
  });

  // === conAnnulla ===
  // Toglie qualcosa dal diario lasciando "Annulla" per qualche secondo. Si tiene da parte
  // il giorno com'era; se intanto quel giorno cambia ancora l'offerta sparisce, perché
  // rimetterlo cancellerebbe quello che si è appena scritto.
  const [tolto, setTolto] = useState(null);
  const conAnnulla = (testo, key, togli) => {
    try { document.activeElement?.blur?.(); } catch { /* niente da confermare */ }
    const parti = [setSessions, setCardioLog, setTimerWodLog, setTestProgrammati], prima = [];
    parti.forEach((metti, i) => metti(p => { prima[i] = p[key]; return p; }));
    togli();
    setTolto({ testo, key, rimetti: () => parti.forEach((metti, i) => metti(p => {
      const c = { ...p };
      if (prima[i] === undefined) delete c[key]; else c[key] = prima[i];
      return c;
    })) });
  };
  const dopoTolto = useRef(null);
  useEffect(() => {
    if (!tolto) { dopoTolto.current = null; return; }
    const ora = [sessions, cardioLog, timerWodLog, testProgrammati].map(x => x[tolto.key]);
    if (dopoTolto.current?.tolto !== tolto) dopoTolto.current = { tolto, ora };
    else if (ora.some((x, i) => x !== dopoTolto.current.ora[i])) setTolto(null);
  }, [tolto, sessions, cardioLog, timerWodLog, testProgrammati]);

  // === removeCardio ===
  const removeCardio = (dateKey, id) => {
    setCardioLog(prev => {
      const list = (prev[dateKey] || []).filter(e => e.id !== id);
      if (!list.length) { const c = { ...prev }; delete c[dateKey]; return c; }
      return { ...prev, [dateKey]: list };
    });
  };
  // === setExerciseComment ===
  const setExerciseComment = (key, ei, comment) => {
    setSessions(prev => {
      if (!prev[key]?.sessione?.[ei]) return prev;
      const sess = deepClone(prev[key]);
      sess.sessione[ei].commento = comment;
      return { ...prev, [key]: recalcSession(sess) };
    });
  };
  // Attiva/disattiva il legame superset di un esercizio col successivo.
  const toggleSuperset = (key, ei) => {
    setSessions(prev => {
      if (!prev[key]?.sessione?.[ei]) return prev;
      const sess = deepClone(prev[key]);
      if (ei >= sess.sessione.length - 1) return prev; // l'ultimo non ha un "successivo"
      sess.sessione[ei].superset = !sess.sessione[ei].superset;
      return { ...prev, [key]: sess };
    });
  };
  // === addExerciseToDay ===
  const addExerciseToDay = (key, name) => {
    if (!name) return;
    setSessions(prev => {
      const base = prev[key] ? deepClone(prev[key]) : { groups: [], sessione: [], exs: 0, sets: 0, kg: 0, min: 0 };
      // Coi kg dell'ultima volta; quante serie lo dicono le impostazioni
      const lt = lastTimeForExercise(prev, name, key);
      const top = lt && topSetOf(lt.serie), quante = serieNuove();
      const lavoro = (lt?.serie || []).filter(s => s.sforzo !== "warmup").slice(0, 12);
      const base1 = { kg: top ? top.kg : "", reps: top ? top.reps : 8 };
      const nuove = quante !== "ultima" ? Array.from({ length: quante }, () => base1)
        : lavoro.length ? lavoro.map(s => ({ kg: s.kg ?? "", reps: s.reps ?? 8, ...(Number(s.sec) > 0 ? { sec: s.sec } : {}) })) : [base1];
      base.sessione.push({ nome: name, lift: null, rec: "", rir: "", serie: nuove.map(s => ({ _id: newSerieId(), ...s, sforzo: null, daFare: true })) });
      return { ...prev, [key]: recalcSession(base) };
    });
  };
  // === addConditioningToDay ===
  const addConditioningToDay = (key, workout, versione) => setSessions(prev => {
    const base = prev[key] ? deepClone(prev[key]) : { groups: [], sessione: [], exs: 0, sets: 0, kg: 0, min: 0 };
    base.sessione.push(circuitoInDiario(workout, versione));
    return { ...prev, [key]: recalcSession(base) };
  });
  // Un allenamento ricevuto (lib/condividi.js, già controllato) si aggiunge a quello che c'è
  const importaSeduta = (key, esercizi) => setSessions(prev => {
    const base = prev[key] ? deepClone(prev[key]) : { groups: [], sessione: [], exs: 0, sets: 0, kg: 0, min: 0 };
    for (const e of esercizi) {
      const ss = e.superset ? { superset: true } : {};
      base.sessione.push(e.workout
        ? { ...circuitoInDiario(e.workout, e.workout.mio ? { id: "classica", label: null, testo: null } : versioni(e.workout).find(v => v.id === e.versione) || versioni(e.workout)[0]), ...(e.giri ? { giriCircuito: e.giri } : {}), ...ss }
        : { nome: e.nome, lift: liftOf(e.nome) || null, rec: e.rec, rir: e.rir, ...ss, serie: e.serie.map(s => ({ _id: newSerieId(), kg: s.kg, reps: s.reps, ...(s.sec ? { sec: s.sec } : {}), sforzo: null, daFare: true })) });
    }
    return { ...prev, [key]: recalcSession(base) };
  });
  // === addWodToDay ===
  const addWodToDay = (key, wod, scaling) => {
    setSessions(prev => {
      const base = prev[key] ? deepClone(prev[key]) : { groups: [], sessione: [], exs: 0, sets: 0, kg: 0, min: 0 };
      base.sessione.push({
        nome: wod.nome, lift: null, rec: "", rir: "",
        serie: [],
        wodData: { wodId: wod.id, tipo: wod.tipo, durataMin: wod.durataMin ?? null, movimenti: wod.movimenti || null, rx: wod.rx || null, scaled: wod.scaled || null, scaling, risultato: null },
      });
      return { ...prev, [key]: recalcSession(base) };
    });
  };
  // === copyExercisesFromDay ===
  const copyExercisesFromDay = (fromKey, toKey) => {
    setSessions(prev => {
      const src = prev[fromKey];
      if (!src || !src.sessione.length) return prev;
      const base = prev[toKey] ? deepClone(prev[toKey]) : { groups: [], sessione: [], exs: 0, sets: 0, kg: 0, min: 0 };
      src.sessione.forEach(ex => {
        base.sessione.push({
          nome: ex.nome, lift: ex.lift || null, rec: ex.rec || "", rir: ex.rir ?? "",
          ...(ex.commento ? { commento: ex.commento } : {}),
          // Finisher, WOD e circuiti non hanno serie: senza la loro scheda si
          // copiava solo il titolo. I risultati invece ripartono da zero.
          ...deepClone(Object.fromEntries(["condData", "hicData", "enduranceData", "seData", "wodData", "gruppo", "superset", "previsto"].filter(k => ex[k]).map(k => [k, ex[k]]))),
          ...(ex.wodData ? { wodData: { ...ex.wodData, risultato: null } } : {}),
          ...(ex.finisher ? { finisher: { fatti: 0 } } : {}),
          serie: (ex.serie || []).map(s => ({ _id: newSerieId(), kg: "", reps: s.reps, sforzo: null, daFare: true })),
        });
      });
      return { ...prev, [toKey]: recalcSession(base) };
    });
  };
  // === replaceDayExercise ===
  const replaceDayExercise = (key, ei, newName) => {
    setSessions(prev => {
      if (!prev[key]?.sessione?.[ei]) return prev;
      const sess = deepClone(prev[key]);
      const ex = sess.sessione[ei];
      ex.nome = newName;
      ex.lift = null;
      // I kg/sforzo già inseriti erano relativi al vecchio movimento: su un esercizio diverso sarebbero
      // valori privi di senso (es. 80kg ereditati dalla panca finiti sulle croci). Li azzero, mantenendo
      // le reps come prescrizione di volume. Se le serie erano ancora vuote, è un no-op innocuo.
      if (Array.isArray(ex.serie)) {
        // E tornano da fare: con la spunta di prima il movimento nuovo risultava già svolto.
        ex.serie = ex.serie.map(({ ts, eseguita, sec, ...s }) => ({ ...s, kg: "", sforzo: undefined, rir: undefined, daFare: true })); // eslint-disable-line no-unused-vars
      }
      return { ...prev, [key]: recalcSession(sess) };
    });
  };

  // === removeDayExercise === rimuove un esercizio dalla scheda del giorno
  const removeDayExercise = (key, ei) => {
    try { if (document.activeElement?.blur) document.activeElement.blur(); } catch {}
    setSessions(prev => {
      if (!prev[key]?.sessione?.[ei]) return prev;
      const sess = deepClone(prev[key]);
      // Se l'esercizio precedente era in superset con quello rimosso, libera il suo flag.
      if (ei > 0 && sess.sessione[ei - 1]?.superset) sess.sessione[ei - 1].superset = false;
      // Se l'esercizio rimosso era il primo di un superset, il flag va liberato da lui stesso
      // (dopo lo splice il successore diventa l'elemento i, non legato a nessuno).
      // Nessuna azione necessaria: sess.sessione[ei].superset viene rimosso insieme all'esercizio.
      sess.sessione.splice(ei, 1);
      // Se la scheda resta vuota, elimina del tutto la voce del giorno.
      if (sess.sessione.length === 0) { const cp = { ...prev }; delete cp[key]; return cp; }
      return { ...prev, [key]: recalcSession(sess) };
    });
  };


  const reorderDayExercises = (key, fromIdx, toIdx) => {
    if (fromIdx === toIdx) return;
    setSessions(prev => {
      if (!prev[key]?.sessione) return prev;
      const sess = deepClone(prev[key]);
      const [moved] = sess.sessione.splice(fromIdx, 1);
      sess.sessione.splice(toIdx, 0, moved);
      return { ...prev, [key]: recalcSession(sess) };
    });
  };

  // ── Sessioni: delete, free-add, peso corporeo ─────────────────────────────
  const removeSession = (key) => {
    setSessions(prev => { const next = { ...prev }; delete next[key]; return next; });
  };

  const logBw = (dateKey, kg) => {
    const v = Number(kg);
    if (!v) { setBwLog(prev => { const c = { ...prev }; delete c[dateKey]; return c; }); return; } // casella svuotata: la pesata si toglie
    if (!pesoValido(v)) return;
    setBwLog(prev => ({ ...prev, [dateKey]: { kg: v, ts: Date.now() } }));
  };

  // Peso corretto a mano nel profilo: se si tiene un diario delle pesate conta come
  // quella di oggi, altrimenti alla riapertura l'ultima pesata lo rimetterebbe indietro.
  const pesoAMano = (kg) => {
    const ultimo = latestBodyweight(bwLog, null), n = Number(kg);
    if (ultimo > 0 && pesoValido(n) && n !== ultimo) logBw(todayKeyNow(), n);
  };

  // Imposta il 6RM di un lift per il metodo 605 (vive in protocolState.sixRM).
  // Chiamata dall'input inline del DayLog. Ricalcola i carichi 605 al volo (calcolo lazy).
  const setSixRM = (lift, kg) => {
    if (!lift) return;
    const val = Number(kg) || 0;
    setProtocolState(ps => {
      const base = ps || {};
      const six = { ...(base.sixRM || {}) };
      if (val > 0) six[lift] = val; else delete six[lift];
      return { ...base, sixRM: six };
    });
  };

  // === Timer WOD (workout a timer dal diario) ===
  const logTimerWod = (dateKey, entry) => {
    const e = { id: "twod_" + Date.now() + "_" + Math.floor(Math.random() * 1e6), ...entry, ts: Date.now() };
    setTimerWodLog(prev => ({ ...prev, [dateKey]: [...(prev[dateKey] || []), e] }));
    if (entry.cond?.id) segnaCircuitoFatto(dateKey, e);
  };
  // Il circuito nel diario diventa svolto. Uno dei miei, avviato dal Timer senza
  // essere in programma, ci entra ora; e se conta come cardio i minuti sono quelli
  // del cronometro.
  const segnaCircuitoFatto = (dateKey, { id, cond, durataSec, km, tratti, mode, giri }) => setSessions(prev => {
    const sess = prev[dateKey];
    const suo = ex => ex.condData?.condId === cond.id;
    let ei = (sess?.sessione || []).findIndex(ex => suo(ex) && !ex.fatto);
    // Un finisher rifatto lo stesso giorno: i giri si aggiornano sulla stessa scheda
    if (ei < 0) ei = (sess?.sessione || []).findLastIndex(ex => suo(ex) && eFinisher(ex));
    if (ei < 0 && !cond.mio) return prev;
    const base = sess ? deepClone(sess) : { groups: [], sessione: [], exs: 0, sets: 0, kg: 0, min: 0 };
    if (ei < 0) {
      const w = comeWorkout({ id: cond.id, nome: cond.nome, cardio: cond.mio.cardio, ...cond.mio.timer });
      ei = base.sessione.push({ nome: w.nome, lift: null, rec: "", rir: "", serie: [], gruppo: null, condData: { condId: w.id, categoria: w.categoria, schema: w.schema, versione: "classica", versioneLabel: null, versioneTesto: null, mio: w.mio } }) - 1;
    }
    const ex = base.sessione[ei];
    ex.fatto = true;
    // I giri toccati sul cronometro non si segnano due volte
    const dalTimer = eFinisher(ex) ? giriDalTimer(ex.condData, { mode, giri }) : null;
    if (dalTimer > (ex.finisher?.fatti || 0)) ex.finisher = { ...(ex.finisher || {}), fatti: dalTimer, dalTimer, ts: Date.now() };
    const sec = Math.round(durataSec || 0);
    if (cond.mio?.cardio && sec >= 60 && !ex.runData?.sec) {
      ex.runData = { tipo: cond.mio.timer.cfg.mezzo || "altro", sec, km: km || null, intensita: cond.mio.cardio, nota: "", ts: Date.now(), dalTimer: id, ...(tratti?.length ? { tratti } : {}) };
    }
    // Anche CBI e CAI del catalogo: il mezzo è l'ultimo usato, e si cambia con un tocco
    if (["cbi", "cai"].includes(ex.condData.categoria) && !eAfterburner(ex) && sec >= 60 && !ex.runData?.sec) {
      const { tipo, intensita } = bozzaCardio(ex, prev);
      ex.runData = { tipo, sec, km: km || null, intensita, nota: "", ts: Date.now(), dalTimer: id, ...(tratti?.length ? { tratti } : {}) };
    }
    return { ...prev, [dateKey]: recalcSession(base) };
  });
  // I minuti scritti dal cronometro se ne vanno col suo risultato; quelli corretti a
  // mano (salvaCardioEsercizio non riporta `dalTimer`) restano.
  const removeTimerWod = (dateKey, id) => {
    const tolto = (timerWodLog[dateKey] || []).find(e => e.id === id)?.cond?.id;
    if (tolto && !(timerWodLog[dateKey] || []).some(e => e.id !== id && e.cond?.id === tolto)) {
      setSessions(prev => {
        const sess = prev[dateKey];
        if (!sess?.sessione?.some(ex => ex.fatto && ex.condData?.condId === tolto)) return prev;
        return { ...prev, [dateKey]: recalcSession({ ...sess, sessione: sess.sessione.map(ex => { if (ex.condData?.condId !== tolto) return ex; const { fatto, ...resto } = ex; if (resto.finisher?.dalTimer && resto.finisher.dalTimer === resto.finisher.fatti) resto.finisher = { ...resto.finisher, fatti: 0, dalTimer: undefined }; if (resto.runData?.dalTimer === id) delete resto.runData; return resto; }) }) }; // eslint-disable-line no-unused-vars
      });
    }
    setTimerWodLog(prev => {
      const list = (prev[dateKey] || []).filter(e => e.id !== id);
      if (!list.length) { const c = { ...prev }; delete c[dateKey]; return c; }
      return { ...prev, [dateKey]: list };
    });
  };

  // Risultato di un WOD svolto col Timer standalone. Stesso formato di
  // saveWodResult (risultato { tipo:"time"|"rounds", ... }): un WOD per giorno,
  // il nuovo risultato sostituisce il precedente. Aggiorna anche wodData nel diario.
  const logWodResult = (dateKey, wodRef, risultato) => {
    const entry = { wodId: wodRef.id, nome: wodRef.nome, tipo: wodRef.tipo, scaling: wodRef.scaling, risultato, ts: Date.now() };
    setWodLog(prev => {
      const dayList = prev[dateKey] || [];
      const idx = dayList.findIndex(e => e.wodId === wodRef.id);
      const nextList = idx >= 0 ? dayList.map((e, i) => (i === idx ? entry : e)) : [...dayList, entry];
      return { ...prev, [dateKey]: nextList };
    });
    setSessions(prev => {
      const sess = prev[dateKey];
      if (!sess) return prev;
      const i = sess.sessione.findIndex(ex => ex.wodData?.wodId === wodRef.id);
      if (i === -1) return prev;
      const next = { ...sess, sessione: sess.sessione.map((ex, j) => j === i
        ? { ...ex, wodData: { ...ex.wodData, risultato, scaling: wodRef.scaling } } : ex) };
      return { ...prev, [dateKey]: next };
    });
  };

  const removeWod = (dateKey, wodId) => {
    setWodLog(prev => {
      const list = (prev[dateKey] || []).filter(e => e.wodId !== wodId);
      if (!list.length) { const c = { ...prev }; delete c[dateKey]; return c; }
      return { ...prev, [dateKey]: list };
    });
  };


  // ── Return: tutto ciò di cui le view hanno bisogno ──────────────────────────
  return {
    // Navigazione
    view, setView,
    // Profilo
    profile, setProfile,
    // Sessioni e diario
    sessions, setSessions, bwLog,
    salvaCardioEsercizio, segnaBattiti, conAnnulla, tolto, setTolto, cardioModal, setCardioModal, cardioDraft, setCardioDraft,
    calMonth, setCalMonth, goToday,
    calOpen, setCalOpen,
    selectedDay, setSelectedDay,
    movingDay, setMovingDay,
    setPopup, setSetPopup, exMenu, setExMenu, exPicker, setExPicker,
    lastTimeView, setLastTimeView, exNote, setExNote, copyFrom, setCopyFrom,
    wodLog, setWodLog, cardioLog,
    timerWodLog, logTimerWod, removeTimerWod, logWodResult, timerDkey, setTimerDkey,
    foodLog, myFoods, nutriGoals, setNutriGoals, addFood, removeFood, removeMyFood, setRiepilogoGiorno,
    pianoPasti, setPianoPasti, programmaPasti, togliPrevisti, mangiatiPrevisti, rimettiFood, rinominaCibo,
    updateMyFood, recipes, saveRecipe, removeRecipe, updateFoodQta,
    waistLog, logVita, copiaGiornoCibo,
    // Backup
    showBackup, setShowBackup, backupMsg, setBackupMsg,
    restoreConfirm, setRestoreConfirm, safetyBackupPrompt, setSafetyBackupPrompt,
    resetConfirm, setResetConfirm, backupListTick, setBackupListTick, backupScrollRef,
    // Protocollo attivo
    protocolState,
    pianificaProtocollo, pianificaSettimane, aggiornaProtocollo, modificheInSospeso, confermaModifiche, annullaModifiche, rimanda, paginaProtocolli, setPaginaProtocolli, sospendiProtocollo, riprendiProtocollo, cancellaProtocollo,
    // Program editing helpers (need state closure)
    SFORZO,
    // Session action handlers
    todayKeyNow, updateSet, addSetToEx, removeSet, moveSession,
    logCardio, updateCardio, removeCardio, setExerciseComment, toggleSuperset, addExerciseToDay,
    addConditioningToDay, addWodToDay, copyExercisesFromDay, replaceDayExercise, removeDayExercise,
    removeSession, reorderDayExercises, logBw, pesoAMano, imposta, apriImpostazioni, chiudiImpostazioni, removeWod, setSixRM,
    operatorState, setOperatorState,
    mieiCircuiti, salvaCircuito, eliminaCircuito, traguardi, setTraguardi, testProgrammati, setTestProgrammati, ricevuto, setRicevuto, importaSeduta, importaDieta, circuitoBozza, setCircuitoBozza,
    mieiProtocolli, salvaProtocollo, eliminaProtocollo, togliSeduteFuture,
  };
}
