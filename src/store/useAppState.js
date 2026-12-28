// ─── STATE CENTRALIZZATO DELL'APP ────────────────────────────────────────────
// Custom hook che raccoglie tutti gli useState, useRef, useEffect di persistenza
// e le azioni sui protocolli. Restituisce tutto ciò di cui le view hanno bisogno.

import { programma, pulisciPiano, stacca } from "../lib/programmaPasti.js";
import { proteggiDati } from "../lib/salvataggio.js";
import { useState, useEffect, useRef } from "react";
import {
  loadLS, saveLS, setActivePrefix, rawGet, rawSet,
  createInternalBackup, deepClone, newSerieId,
} from "../lib/storage.js";
import { getProtocollo, registraProtocolli } from "../data/protocols.js";
import { BOZZA_CARDIO } from "../data/cardio.js";
import { GRUPPO_PER_CATEGORIA } from "../data/conditioning.js";
import { creaCircuito, comeWorkout } from "../lib/mieiCircuiti.js";
import { generaSlotCalendario, buildSessioneProtocollo, normalizeCardio, applySessionMove, dayKey } from "../lib/schedule.js";
import { baseEvat, incrementoEvat, EVAT_REPS as EVAT_REPS_MIG } from "../lib/metodoEvat.js";
import { carichi605 } from "../lib/metodo605.js";
import { riscalaVoce } from "../lib/nutrizione.js";
import { MICRO_IDS } from "../lib/micronutrienti.js";
import { oggiChiave } from "../lib/dateKeys.js";
import { latestBodyweight, isWeightedLift, zavorraFromTotal } from "../lib/weightedLifts.js";
import { riferimentiTutti } from "../lib/carichiRiferimento.js";
import { compilaProtocollo } from "../lib/metodi.js";
import { sedutaToccata } from "../lib/progressoProtocollo.js";
import { aggiornaTMdopoAmrap, serie531 } from "../lib/metodo531.js";
import { serieSvolta } from "../lib/serieSvolta.js";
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
// I 17 mesocicli storici NON compaiono mai automaticamente: ogni utente vede solo i protocolli
// che ha generato e confermato lui stesso (salvati in pb_saved_cycles → savedCycles).
// "freshProfile" resta utile solo per decidere la view iniziale (questionario vs calendario).
const savedInit = loadLS("pb_saved_cycles", []);
const BASE_CYCLES = []; // mai i 17 storici hardcoded: ogni profilo parte vuoto

const [view, setView] = useState("calendar");
// Esposto per l'error boundary: "Torna alla Home" riporta al calendario senza ricaricare.
useEffect(() => {
  window.__pbGoHome = () => setView("calendar");
  return () => { if (window.__pbGoHome) delete window.__pbGoHome; };
}, []);

// Protocolli salvati oltre ai 17 storici (i nuovi protocolli confermati diventano correnti)
const [savedCycles, setSavedCycles] = useState(savedInit);
// Protocolli storici nascosti dall'utente (#1-17 sono fissi, nascondibili e ripristinabili).
const ALL_CYCLES = [...BASE_CYCLES, ...savedCycles];
const [selectedCycle, setSelectedCycle] = useState(() => {
  if (savedInit.length) return savedInit[savedInit.length - 1].id;
  return null; // nessun ciclo salvato → null (mostra questionario)
});
const [selectedWeek, setSelectedWeek] = useState(0);
const [expandedEx, setExpandedEx] = useState(null);
const [feedback, setFeedback] = useState(() => loadLS("pb_feedback", {
  squat_amrap: "", bench_amrap: "", dead_amrap: "", pullup_zav_amrap: "", dip_zav_amrap: "", leg_press_amrap: "", hip_thrust_amrap: "",
  init_squat: "", init_bench: "", init_dead: "", init_pullup_zav: "", init_dip_zav: "", init_leg_press: "", init_hip_thrust: "", init_military: "", tempo_stop: "Meno di un mese", strengthMethod: "none",
  peso: "", difficulty: 7, feeling: "Normale", miglioramenti: "Non saprei", sonno: "",
  diff_squat: "Non lo so", diff_bench: "Non lo so", diff_dead: "Non lo so",
  impegno: 8, sessioni: 4, giorni_sett: ["Lun", "Mar", "Gio", "Ven"], attrezzatura: "Bilanciere,Manubri,Macchine",
  focus: "Ipertrofia (Squat/Panca/Stacco)", liftStyle: "Squat/Panca/Stacco", metodo: "Powerbuilding – Focus BodyBuilding",
  dieta: "Massa", carente: "Nessuno", tut: false
}));

// Editing state
const [addRir, setAddRir] = useState("");        // RIR scelto per il nuovo esercizio in scheda
const [confirmDeleteCycle, setConfirmDeleteCycle] = useState(null);

// Profilo utente per gli standard di forza
const [profile, setProfile] = useState(() => loadLS("pb_profile", { sex: "M", age: 25, weight: 75 }));

// Sezione metodo (accordion)

// ── Diario allenamenti ──
// sessions: { "YYYY-MM-DD": { groups:["Legs",...], exs, sets, kg, min, sessione:[{nome, lift, serie:[{kg,reps,sforzo}]}] } }
const [sessions, setSessions] = useState(() => loadLS("pb_sessions", {}));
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
  setLogExpanded(null);
};
const [calOpen, setCalOpen] = useState(false); // calendario collassato di default: si apre/chiude col pulsante calendario
const [selectedDay, setSelectedDay] = useState(() => { const d = new Date(); return dayKey(d.getFullYear(), d.getMonth(), d.getDate()); }); // "YYYY-MM-DD", default: oggi
const [movingDay, setMovingDay] = useState(null);
  const [logExpanded, setLogExpanded] = useState(null); // esercizio espanso nel log giornaliero // giorno-allenamento da spostare nel calendario
// popup inserimento serie: { di, ei, kg, reps, sforzo } oppure null
const [setPopup, setSetPopup] = useState(null);
const [exMenu, setExMenu] = useState(null);       // menu ⋮ per esercizio: { dkey, ei }
const [exPicker, setExPicker] = useState(null);   // selettore esercizio: { mode:"add"|"replace", dkey, ei }
const [lastTimeView, setLastTimeView] = useState(null); // "Ultima volta": { name, beforeKey }
const [exNote, setExNote] = useState(null);       // commento esercizio: { dkey, ei, text }
const [copyFrom, setCopyFrom] = useState(null);   // copia esercizi da un altro giorno: { toKey }
const [conditioningModal, setConditioningModal] = useState(null); // modale conditioning: { wod } oppure null se chiuso
const [wodLog, setWodLog] = useState(() => loadLS("pb_wod_log", {})); // { "YYYY-MM-DD": [{wodId, nome, tipo, scaling, risultato, ts}] }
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
const [timerWodLog, setTimerWodLog] = useState(() => loadLS("pb_timerwod_log", {}));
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

// Backup automatico giornaliero: una volta al giorno, alla prima apertura (non blocca l'avvio).
useEffect(() => {
  try {
    const today = (() => { const d = new Date(); return dayKey(d.getFullYear(), d.getMonth(), d.getDate()); })();
    const last = rawGet("pb_last_auto_backup");
    if (last !== today) {
      createInternalBackup("Automatico · giornaliero");
      rawSet("pb_last_auto_backup", today);
      setBackupListTick(t => t + 1);
    }
  } catch {}
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, []);

const cycle = ALL_CYCLES.find(c => c.id === selectedCycle) || ALL_CYCLES[ALL_CYCLES.length - 1] || null;
const currentId = ALL_CYCLES.length ? ALL_CYCLES[ALL_CYCLES.length - 1].id : null;
// Programma corrente: nessuno finché l'utente non genera e conferma il primo protocollo.
const [program, setProgram] = useState(() => loadLS("pb_program", null));
// La scheda mostrata: per i protocolli salvati usa la loro scheda; il protocollo corrente è editabile.
const savedProgramFor = id => (savedCycles.find(c => c.id === id) || {}).program;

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
useEffect(() => { saveP("pb_program", program); }, [program]);
useEffect(() => { saveP("pb_feedback", feedback); }, [feedback]);
// Il peso del profilo segue l'ultima pesata: calorie, livelli di forza e carichi
// devono partire tutti dallo stesso numero.
useEffect(() => {
  const w = latestBodyweight(bwLog, null);
  if (w > 0) setProfile(q => (Number(q.weight) === w ? q : { ...q, weight: w }));
}, [bwLog]);
useEffect(() => { saveP("pb_saved_cycles", savedCycles); }, [savedCycles]);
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



const latest = ALL_CYCLES[ALL_CYCLES.length - 1] || null;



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
registraProtocolli(mieiProtocolli.map(compilaProtocollo));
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
const [ricevuto, setRicevuto] = useState(null);
const eliminaCircuito = id => setMieiCircuiti(prev => prev.filter(x => x.id !== id));
const salvaProtocollo = (p) => setMieiProtocolli(prev =>
  prev.some(x => x.id === p.id) ? prev.map(x => (x.id === p.id ? p : x)) : [...prev, p]);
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
    const rms = { squat: Number(profile?.squat1rm) || 0, bench: Number(profile?.bench1rm) || 0,
                  dead: Number(profile?.dead1rm) || 0, military: Number(profile?.military1rm) || 0 };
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
        const attesi = carichi605(six, ex.ciclo ? wk % ex.ciclo : wk, (ex.serie || []).length || 4);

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

// Protocollo SE multi-blocco
const [seProtocolloState, setSeProtocolloState] = useState(
  () => loadLS("pb_se_protocollo", null)
);
useEffect(() => { saveP("pb_se_protocollo", seProtocolloState); }, [seProtocolloState]);

const startSeProtocollo = (blocco, settimana = 1) => {
  setSeProtocolloState({ blocco, settimana, dataInizio: oggiChiave() });
};
const avanzaSeSettimana = () => {
  setSeProtocolloState(prev => {
    if (!prev) return prev;
    if (prev.settimana < 4) return { ...prev, settimana: prev.settimana + 1 };
    if (prev.blocco < 7) return { ...prev, blocco: prev.blocco + 1, settimana: 1 };
    return prev;
  });
};
const resetSeProtocollo = () => setSeProtocolloState(null);

// Piazza le sessioni future del protocollo sul calendario dal punto di ripresa.
// `sostituisci`: nei giorni già occupati da una seduta generata e mai svolta mette
// quella nuova. Senza, quei giorni restano com'erano. Il lavoro svolto e le sedute
// scritte a mano non si toccano in nessun caso.
const pianificaProtocollo = (protocollo, giorni, dataDal, settimanaStart = 0, giornoStart = 0, { sostituisci = false } = {}) => {
  const ripresa = protocolState?.protocolloId === protocollo.id && protocolState?.sospeso ? protocolState : null;
  const slots = generaSlotCalendario({ protocollo, giorni, dataDal, settimanaStart, giornoStart });
  const oggi = oggiChiave();
  setSessions(prev => {
    const next = { ...prev };
    // Carichi di riferimento: il meglio degli ultimi 30 giorni di allenamento,
    // col massimale del profilo come riserva per le alzate mai loggate. È quello
    // che chiedono i protocolli ibridi, ed è anche l'unico numero che resta vero
    // nel tempo — il 1RM del profilo si inserisce una volta e poi invecchia.
    const _rif = riferimentiTutti(prev, profile, { bwLog });
    const _bw = latestBodyweight(bwLog, profile);
    const _daProfilo = (z) => (Number(z) > 0 && _bw > 0 ? Number(z) + _bw : 0);
    for (const slot of slots) {
      if (slot.date < oggi) continue;               // non sovrascrive il passato
      const gia = next[slot.date];
      if (gia?.sessione?.length) {
        const generata = gia.fromProtocol || gia.fromHybrid || gia.tipoHybrid;
        if (!generata || sedutaToccata(gia)) continue;
        if (gia.fromProtocol && gia.sessione.some(e => !e.fromProtocol)) continue; // ci ha aggiunto qualcosa l'utente
        if (gia.protocolloId !== protocollo.id && !sostituisci) continue;
      }
      const _rms = {
        ..._rif,
        squat: Number(_rif.squat) || 0,
        bench: Number(_rif.bench) || 0,
        dead:  Number(_rif.dead)  || 0,
        // Zavorrati: il riferimento è il totale (peso corporeo + zavorra); se non
        // c'è ancora nulla nei log si parte dalla zavorra del profilo più il corpo.
        pullupZav: Number(_rif.pullupZav) || _daProfilo(profile?.pullupZav1rm),
        dipZav:    Number(_rif.dipZav)    || _daProfilo(profile?.dipZav1rm),
        military:  Number(_rif.military)  || 0,
      };
      // Training Max per il 5/3/1 (Opzione B, calcolo lazy): se presente in
      // protocolState.trainingMax usa quello (aggiornato post-AMRAP), altrimenti
      // deriva da 90% del 1RM. 6RM per il 605: solo da protocolState.sixRM.
      const _tmState = ripresa?.trainingMax || {};
      const _sixState = protocolState?.sixRM || {};
      ['squat', 'bench', 'dead', 'pullupZav', 'dipZav', 'military'].forEach((k) => {
        const tm = Number(_tmState[k]) || 0;
        _rms[`${k}_tm`] = tm > 0 ? tm : Math.round((_rms[k] * 0.90) * 2) / 2;
        const six = Number(_sixState[k]) || 0;
        if (six > 0) _rms[`${k}_6rm`] = six;
      });
      // 5/3/1 (calcolo lazy, opzione B): il TM per lift vive in protocolState.trainingMax.
      // Se non ancora inizializzato, deriva dal 1RM (× 0.90). Chiavi "<lift>_tm".
      const tmState = ripresa?.trainingMax || {};
      for (const lift of ['squat', 'bench', 'dead', 'pullupZav', 'dipZav', 'military']) {
        const tm = Number(tmState[lift]) || (_rms[lift] > 0 ? Math.round(_rms[lift] * 0.90 * 2) / 2 : 0);
        if (tm > 0) _rms[`${lift}_tm`] = tm;
      }
      // 605 (calcolo lazy): il 6RM per lift vive in protocolState.sixRM. Chiavi "<lift>_6rm".
      const sixRMState = protocolState?.sixRM || {};
      for (const lift of Object.keys(sixRMState)) {
        const v = Number(sixRMState[lift]) || 0;
        if (v > 0) _rms[`${lift}_6rm`] = v;
      }
      const sess = buildSessioneProtocollo(protocollo, slot.giornoTipoIdx, slot.settimana, _rms, _bw);
      if (sess) next[slot.date] = { ...sess, giornoNellaSettimana: slot.giornoNellaSettimana };
    }
    return next;
  });
  // Se l'utente ha inserito i 1RM nell'onboarding e non esistono ancora cicli salvati,
  // crea automaticamente un ciclo iniziale così ProgressView mostra subito i dati.
  const sq = Number(profile?.squat1rm) || 0;
  const bp = Number(profile?.bench1rm) || 0;
  const dl = Number(profile?.dead1rm) || 0;
  if ((sq > 0 || bp > 0 || dl > 0)) {
    setSavedCycles(prev => {
      // Aggiorna il ciclo esistente se già presente con i nuovi 1RM, oppure crea il primo
      if (prev.length > 0) {
        // Aggiorna solo se i valori del profilo sono maggiori (non degrada dati storici)
        return prev.map((c, i) => i === prev.length - 1 ? {
          ...c,
          squat1rm: sq > 0 ? Math.max(c.squat1rm || 0, sq) : (c.squat1rm || 0),
          bench1rm: bp > 0 ? Math.max(c.bench1rm || 0, bp) : (c.bench1rm || 0),
          dead1rm:  dl > 0 ? Math.max(c.dead1rm  || 0, dl) : (c.dead1rm  || 0),
          pullupZav1rm: Math.max(c.pullupZav1rm || 0, Number(profile?.pullupZav1rm) || 0),
          dipZav1rm:    Math.max(c.dipZav1rm    || 0, Number(profile?.dipZav1rm)    || 0),
          military1rm:  Math.max(c.military1rm  || 0, Number(profile?.military1rm)  || 0),
        } : c);
      }
      // Nessun ciclo esistente: crea il ciclo #1 con i 1RM del profilo
      const newCycle = {
        id: `cycle_init_${Date.now()}`,
        num: 1,
        date: oggi,
        type: protocollo.id === "3" ? "Strength" : "Hypertrophy",
        squat1rm: sq,
        bench1rm: bp,
        dead1rm:  dl,
        pullupZav1rm: Number(profile?.pullupZav1rm) || 0,
        dipZav1rm:    Number(profile?.dipZav1rm)    || 0,
        military1rm:  Number(profile?.military1rm)  || 0,
        legPress1rm:  0,
        hipThrust1rm: 0,
        protocolloId: protocollo.id,
      };
      return [newCycle];
    });
  }
  const stato = {
    protocolloId: protocollo.id,
    giorni,
    startDate: dataDal,
    sospeso: false,
    settimanaRipresa: settimanaStart,
    giornoRipresa: giornoStart,
  };
  // Dove è cominciato davvero: startDate si sposta a ogni ripresa, e contare le
  // sedute da lì farebbe sparire quelle fatte prima della pausa.
  stato.inizio = ripresa?.inizio || ripresa?.startDate || dataDal;
  if (protocolState?.sixRM) stato.sixRM = protocolState.sixRM;
  // 5/3/1: il Training Max parte dal 90% del carico di riferimento. Da qui in poi
  // vive nello stato e si aggiorna dopo gli AMRAP.
  const lift531 = [...new Set(protocollo.giorni.flatMap(g => g.esercizi).filter(e => e.tipo === "percentuale_531").map(e => e.lift))];
  if (lift531.length) {
    const rif = riferimentiTutti(sessions, profile, { bwLog });
    const bw = latestBodyweight(bwLog, profile);
    const tm = { ...(ripresa?.trainingMax || {}) };
    for (const lift of lift531) {
      if (tm[lift]) continue;
      const zav = isWeightedLift(lift) && Number(profile?.[`${lift}1rm`]) > 0 && bw > 0 ? Number(profile[`${lift}1rm`]) + bw : 0;
      const rm = Number(rif[lift]) || zav;
      if (rm > 0) tm[lift] = Math.round(rm * 0.90 * 2) / 2;
    }
    stato.trainingMax = tm;
  }
  setProtocolState(stato);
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
  if (!protocollo) return;
  const oggi = oggiChiave();
  pianificaProtocollo(
    protocollo,
    protocolState.giorni,
    oggi,
    protocolState.settimanaRipresa,
    protocolState.giornoRipresa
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
    const wk0 = typeof exNow?.settimana === 'number' ? exNow.settimana : -1;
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
              const attese = serie531(nuovoTM, (e.ciclo ? w % e.ciclo : w) + 1);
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
      serie.push({ _id: newSerieId(), kg, reps, sforzo: null, daFare: true });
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
    setLogExpanded(null);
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
      [dateKey]: (prev[dateKey] || []).map(v => v.id === id ? riscalaVoce(v, nuovaQta) : v),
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
  const addMyFood = (cibo) => {
    const nome = (cibo.nome || "").trim();
    if (!nome) return false;
    setMyFoods(prev => [...prev, {
      id: "mf_" + Date.now() + "_" + Math.floor(Math.random() * 1e6),
      nome, qta: (cibo.qta || "").trim(),
      kcal: Number(cibo.kcal) || 0, carb: Number(cibo.carb) || 0,
      prot: Number(cibo.prot) || 0, gras: Number(cibo.gras) || 0,
    }]);
    return true;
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
    setCardioLog(prev => ({ ...prev, [dateKey]: (prev[dateKey] || []).map(e => (e.id === id ? { ...e, ...norm } : e)) }));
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
      if (n) ex.runData = { tipo: n.tipo, sec: n.durataMin * 60 + n.durataSec, km: n.distanzaKm, intensita: n.intensita, nota: n.nota, ts: Date.now(), ...(voce.sprint ? { sprint: voce.sprint } : {}), ...(runData?.tratti ? { tratti: runData.tratti } : {}) };
      return { ...prev, [dateKey]: { ...sess, sessione: sess.sessione.map((e, i) => (i === ei ? ex : e)) } };
    });
    return true;
  };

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
      // prima serie: prendi i kg dell'ultima volta che hai fatto questo esercizio
      const lt = lastTimeForExercise(prev, name, key);
      const top = lt && topSetOf(lt.serie);
      base.sessione.push({ nome: name, lift: null, rec: "", rir: "", serie: [{ _id: newSerieId(), kg: top ? top.kg : "", reps: top ? top.reps : 8, sforzo: null, daFare: true }] });
      return { ...prev, [key]: recalcSession(base) };
    });
  };
  // === addHicToDay ===
  const addHicToDay = (key, workout, versione) => {
    setSessions(prev => {
      const base = prev[key] ? deepClone(prev[key]) : { groups: [], sessione: [], exs: 0, sets: 0, kg: 0, min: 0 };
      base.sessione.push({
        nome: workout.nome, lift: null, rec: "", rir: "", serie: [],
        hicData: {
          hicId: workout.id, categoria: workout.categoria, schema: workout.schema || [],
          versione: versione ? versione.id : "classica",
          versioneLabel: versione ? versione.label : "Classica",
          versioneTesto: versione ? versione.testo : null,
        },
      });
      return { ...prev, [key]: recalcSession(base) };
    });
  };
  // === addEnduranceToDay ===
  const addEnduranceToDay = (key, sessione, versione) => {
    setSessions(prev => {
      const base = prev[key] ? deepClone(prev[key]) : { groups: [], sessione: [], exs: 0, sets: 0, kg: 0, min: 0 };
      base.sessione.push({
        nome: sessione.nome, lift: null, rec: "", rir: "", serie: [],
        enduranceData: {
          enduranceId: sessione.id,
          schema: (sessione.dettaglio && sessione.dettaglio.schema) || [],
          versione: versione ? versione.id : "classica",
          versioneLabel: versione ? versione.label : "Classica",
          versioneTesto: versione ? versione.testo : null,
        },
      });
      return { ...prev, [key]: recalcSession(base) };
    });
  };
  // === addConditioningToDay ===
  const daCircuito = (workout, versione) => ({
    nome: workout.nome, lift: null, rec: "", rir: "", serie: [],
    // Gruppo prevalente della categoria, quando esiste: i finisher sono
    // addome. recalcSession lo raccoglie e la giornata compare sotto
    // l'etichetta giusta invece che senza.
    gruppo: GRUPPO_PER_CATEGORIA[workout.categoria] || null,
    // Parte da zero giri: nei progressi entra quello che si segna, non quello
    // che era previsto.
    ...(workout.categoria === "finisher" ? { finisher: { fatti: 0 } } : {}),
    condData: {
      condId: workout.id, categoria: workout.categoria, schema: workout.schema || [],
      versione: versione ? versione.id : "classica",
      versioneLabel: versione ? versione.label : "Classica",
      versioneTesto: versione ? versione.testo : null,
      ...(workout.mio ? { mio: workout.mio } : {}),
    },
  });
  const addConditioningToDay = (key, workout, versione) => setSessions(prev => {
    const base = prev[key] ? deepClone(prev[key]) : { groups: [], sessione: [], exs: 0, sets: 0, kg: 0, min: 0 };
    base.sessione.push(daCircuito(workout, versione));
    return { ...prev, [key]: recalcSession(base) };
  });
  // Un allenamento ricevuto (lib/condividi.js, già controllato) si aggiunge a quello che c'è
  const importaSeduta = (key, esercizi) => setSessions(prev => {
    const base = prev[key] ? deepClone(prev[key]) : { groups: [], sessione: [], exs: 0, sets: 0, kg: 0, min: 0 };
    for (const e of esercizi) {
      const ss = e.superset ? { superset: true } : {};
      base.sessione.push(e.workout
        ? { ...daCircuito(e.workout, e.workout.mio ? { id: "classica", label: null, testo: null } : versioni(e.workout).find(v => v.id === e.versione)), ...ss }
        : { nome: e.nome, lift: liftOf(e.nome) || null, rec: e.rec, rir: e.rir, ...ss, serie: e.serie.map(s => ({ _id: newSerieId(), kg: s.kg, reps: s.reps, ...(s.sec ? { sec: s.sec } : {}), sforzo: null, daFare: true })) });
    }
    return { ...prev, [key]: recalcSession(base) };
  });
  // === addSeToDay ===
  const addSeToDay = (key, cluster) => {
    setSessions(prev => {
      const base = prev[key] ? deepClone(prev[key]) : { groups: [], sessione: [], exs: 0, sets: 0, kg: 0, min: 0 };
      base.sessione.push({
        nome: cluster.nome, lift: null, rec: "", rir: "", serie: [],
        seData: {
          clusterId: cluster.id,
          clusterLabel: cluster.nome,
          esercizi: cluster.esercizi,
          colore: cluster.colore,
        },
      });
      return { ...prev, [key]: recalcSession(base) };
    });
  };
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
          ...deepClone(Object.fromEntries(["condData", "hicData", "enduranceData", "seData", "wodData", "gruppo", "superset"].filter(k => ex[k]).map(k => [k, ex[k]]))),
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
        ex.serie = ex.serie.map(s => ({ ...s, kg: "", sforzo: undefined, rir: undefined }));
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

  const addFreeSession = (dateKey) => {
    setSessions(prev => ({
      ...prev,
      [dateKey]: { sessione: [], groups: [], exs: 0, sets: 0, kg: 0, fromProtocol: false },
    }));
  };

  const logBw = (dateKey, kg) => {
    if (!kg || isNaN(Number(kg))) return;
    setBwLog(prev => ({ ...prev, [dateKey]: { kg: Number(kg), ts: Date.now() } }));
  };

  // Peso corretto a mano nel profilo: se si tiene un diario delle pesate conta come
  // quella di oggi, altrimenti alla riapertura l'ultima pesata lo rimetterebbe indietro.
  const pesoAMano = (kg) => {
    const ultimo = latestBodyweight(bwLog, null), n = Number(kg);
    if (ultimo > 0 && n >= 30 && n <= 300 && n !== ultimo) logBw(todayKeyNow(), n);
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
    if (entry.cond?.id) segnaCircuitoFatto(dateKey, entry);
  };
  // Il circuito nel diario diventa svolto. Uno dei miei, avviato dal Timer senza
  // essere in programma, ci entra ora; e se conta come cardio i minuti sono quelli
  // del cronometro.
  const segnaCircuitoFatto = (dateKey, { cond, durataSec, km, tratti, mode, giri }) => setSessions(prev => {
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
      ex.runData = { tipo: cond.mio.timer.cfg.mezzo || "altro", sec, km: km || null, intensita: cond.mio.cardio, nota: "", ts: Date.now(), ...(tratti?.length ? { tratti } : {}) };
    }
    return { ...prev, [dateKey]: recalcSession(base) };
  });
  const removeTimerWod = (dateKey, id) => {
    const tolto = (timerWodLog[dateKey] || []).find(e => e.id === id)?.cond?.id;
    if (tolto && !(timerWodLog[dateKey] || []).some(e => e.id !== id && e.cond?.id === tolto)) {
      setSessions(prev => {
        const sess = prev[dateKey];
        if (!sess?.sessione?.some(ex => ex.fatto && ex.condData?.condId === tolto)) return prev;
        return { ...prev, [dateKey]: recalcSession({ ...sess, sessione: sess.sessione.map(ex => { if (ex.condData?.condId !== tolto) return ex; const { fatto, ...resto } = ex; if (resto.finisher?.dalTimer && resto.finisher.dalTimer === resto.finisher.fatti) resto.finisher = { ...resto.finisher, fatti: 0, dalTimer: undefined }; return resto; }) }) }; // eslint-disable-line no-unused-vars
      });
    }
    setTimerWodLog(prev => {
      const list = (prev[dateKey] || []).filter(e => e.id !== id);
      if (!list.length) { const c = { ...prev }; delete c[dateKey]; return c; }
      return { ...prev, [dateKey]: list };
    });
  };

  const logWod = (dateKey, wod, scaling, result) => {
    const entry = { id: "wod_" + Date.now(), wodId: wod.id, nome: wod.nome, scaling, result: result || null, ts: Date.now() };
    setWodLog(prev => ({ ...prev, [dateKey]: [...(prev[dateKey] || []), entry] }));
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
    // Cicli e progressi
    savedCycles, setSavedCycles, ALL_CYCLES, selectedCycle, setSelectedCycle,
    selectedWeek, setSelectedWeek, expandedEx, setExpandedEx,
    cycle, currentId, latest,
    // Feedback questionario
    feedback, setFeedback,
    // Editing scheda

    addRir, setAddRir, confirmDeleteCycle, setConfirmDeleteCycle,
    // Profilo
    profile, setProfile,
    // Sessioni e diario
    sessions, setSessions, bwLog, setBwLog,
    salvaCardioEsercizio, cardioModal, setCardioModal, cardioDraft, setCardioDraft,
    calMonth, setCalMonth, goToday,
    calOpen, setCalOpen,
    selectedDay, setSelectedDay,
    movingDay, setMovingDay,
    logExpanded, setLogExpanded,
    setPopup, setSetPopup, exMenu, setExMenu, exPicker, setExPicker,
    lastTimeView, setLastTimeView, exNote, setExNote, copyFrom, setCopyFrom,
    conditioningModal, setConditioningModal, wodLog, setWodLog, cardioLog, setCardioLog,
    timerWodLog, logTimerWod, removeTimerWod, logWodResult, timerDkey, setTimerDkey,
    foodLog, myFoods, nutriGoals, setNutriGoals, addFood, removeFood, removeMyFood, setRiepilogoGiorno,
    pianoPasti, setPianoPasti, programmaPasti, togliPrevisti, mangiatiPrevisti, rimettiFood, rinominaCibo,
    updateMyFood, addMyFood, recipes, saveRecipe, removeRecipe, updateFoodQta,
    waistLog, logVita, copiaGiornoCibo,
    // Backup
    showBackup, setShowBackup, backupMsg, setBackupMsg,
    restoreConfirm, setRestoreConfirm, safetyBackupPrompt, setSafetyBackupPrompt,
    resetConfirm, setResetConfirm, backupListTick, setBackupListTick, backupScrollRef,
    // Programma
    program, setProgram, savedProgramFor,
    saveP,
    // Protocollo attivo
    protocolState, setProtocolState,
    pianificaProtocollo, sospendiProtocollo, riprendiProtocollo, cancellaProtocollo,
    // Program editing helpers (need state closure)
    SFORZO,
    // Session action handlers
    todayKeyNow, updateSet, topSetOf, addSetToEx, removeSet, moveSession,
    logCardio, updateCardio, removeCardio, setExerciseComment, toggleSuperset, addExerciseToDay,
    addHicToDay, addEnduranceToDay, addConditioningToDay, addSeToDay, addWodToDay, copyExercisesFromDay, replaceDayExercise, removeDayExercise,
    removeSession, addFreeSession, reorderDayExercises, logBw, pesoAMano, logWod, removeWod, setSixRM,
    operatorState, setOperatorState,
    seProtocolloState, startSeProtocollo, avanzaSeSettimana, resetSeProtocollo,
    mieiCircuiti, salvaCircuito, eliminaCircuito, traguardi, setTraguardi, ricevuto, setRicevuto, importaSeduta, importaDieta, circuitoBozza, setCircuitoBozza,
    mieiProtocolli, salvaProtocollo, eliminaProtocollo, togliSeduteFuture,
  };
}
