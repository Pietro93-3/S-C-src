// ─── DASHBOARD / PROGRESSI ─────────────────────────────────────────────────
import { useState, useMemo } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { TermineTecnico } from "../components/Glossario.jsx";
import { classifyLift, overallLevel, LEVEL_LABELS } from "../data/strengthStandards.js";
import { Sparkline, MultiLineChart, LevelBar } from "../components/ProgressCharts.jsx";
import { IconTrendUp, IconChart } from "../components/icons.jsx";
import { color, font, space, radius, tabularNums, sectionColor, ui, radiusUi, spaceUi, typeUi, cardUi } from "../lib/tokens.js";
import { runningSummary, fmtPace, fmtClock } from "../lib/runningStats.js";
import { epley } from "../lib/calc.js";
import { LIFT_META } from "../data/operator.js";
import {
  sessionsToArray, heroTotals, consistency, rmTimeline, filterTimeline,
  trendByExercise, aggregateStats, recentEstimated1RM,
  conditioningStats,
  bwVsStrengthTimeline,
} from "../lib/progressStats.js";
import {
  serieSettimanaliPerGruppo, statoGruppo, distribuzioneRipetizioni, confrontoBlocchi,
  SOGLIE_SERIE, GRUPPI_LABEL, statoFrequenza, verdettoIpertrofia,
} from "../lib/statsIpertrofia.js";
import {
  riepilogoCardio, statoLineeGuida, distribuzioneIntensita, minutiPerSettimana, LINEE_GUIDA,
} from "../lib/statsCardio.js";
import { progressioneForza, equilibrioAlzate } from "../lib/statsForza.js";
import { caricoAcutoCronico, minutiCardioPerGiorno, volumePerGiorno } from "../lib/caricoAcutoCronico.js";
import { riepilogoSettimana, statoRiposo } from "../lib/settimana.js";
import { incrocioPesoVita } from "../lib/nutrizione.js";
import { composizione, ripartizioneVariazione } from "../lib/composizione.js";
import { giorniPrima, giorniTra } from "../lib/dateKeys.js";

// Card senza bordo: la separazione la fa il salto di superficie. Ventiquattro
// riquadri con cornice a un pixel sommavano rumore e mangiavano larghezza.
const CARD = { ...cardUi };

// Colori fissi per lift — identici in tutti i grafici e tile così "il blu è sempre la panca"
const LIFT_COLORS = { squat: "#9BCB2E", bench: "#58A6FF", dead: "#3FB950" };

function EmptyHint({ children }) {
  return <div style={{ ...typeUi.meta, color: ui.t4, textAlign: "center", padding: "10px 4px" }}>{children}</div>;
}

// Titolo di sezione. Il maiuscoletto sopravvive solo qui, dove serve a separare
// senza disegnare una riga: la riga orizzontale è sparita, la fa lo spazio.
// Titolo di sezione come in Nutrizione: tondo e grande, non maiuscoletto.
function SectionHeader({ label }) {
  return (
    <div style={{ fontSize: 19, fontWeight: 650, color: ui.t1, letterSpacing: "-0.02em",
      margin: `${spaceUi.block}px 0 ${spaceUi.row}px` }}>
      {label}
    </div>
  );
}

// Tile numerica unificata. Niente sfondo proprio né centratura: dentro una card
// senza bordi, un riquadro annidato ricrea esattamente il rumore che si voleva
// togliere. Allineata a sinistra, come tutto il resto della colonna.
function MetricTile({ value, unit, label, valueColor }) {
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ ...typeUi.metricS, color: valueColor || ui.t1 }}>
        {value}{unit && <span style={{ fontSize: 12.5, color: ui.t4, marginLeft: 3, fontWeight: 400, letterSpacing: 0 }}>{unit}</span>}
      </div>
      <div style={{ ...typeUi.meta, color: ui.t3, marginTop: 6 }}>{label}</div>
    </div>
  );
}

// Barra di un gruppo muscolare sulla scala delle serie settimanali. La fascia
// 10–20 è disegnata sul fondo: si vede subito se si è dentro, sotto o oltre,
// senza dover ricordare i numeri.
function BarraGruppo({ label, gruppo, stato, frequenza, caricoMedio }) {
  const scala = 24;                                   // fondo scala della barra
  const pct = Math.min(100, (gruppo.serieSettimana / scala) * 100);
  const pctDure = Math.min(100, (gruppo.serieDureSettimana / scala) * 100);
  const daPct = (SOGLIE_SERIE.minimo / scala) * 100;
  const aPct  = (SOGLIE_SERIE.massimo / scala) * 100;
  return (
    <div style={{ padding: "9px 0", borderBottom: "1px solid #1C1C1F" }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 6 }}>
        <span style={{ fontSize: 13, color: "#ddd", flex: 1 }}>{label}</span>
        <span style={{ fontSize: 14, fontWeight: 800, color: stato.colore, ...tabularNums }}>{gruppo.serieSettimana}</span>
        <span style={{ fontSize: 12, color: "#5f5e5a" }}>serie · {frequenza.label}</span>
      </div>
      <div style={{ position: "relative", height: 6, background: "#1A1A1E", borderRadius: 3, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: `${daPct}%`, width: `${aPct - daPct}%`, top: 0, bottom: 0, background: "rgba(63,185,80,0.16)" }} />
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${pct}%`, background: stato.colore, opacity: 0.45, borderRadius: 3 }} />
        {/* Porzione portata vicino al cedimento: è quella che spinge la crescita */}
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${pctDure}%`, background: stato.colore, borderRadius: 3 }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
        <span style={{ fontSize: 12, color: stato.colore }}>{stato.label}</span>
        <span style={{ fontSize: 12, color: "#5f5e5a", ...tabularNums }}>
          {gruppo.serieDure > 0 ? `${gruppo.serieDureSettimana} vicino al cedimento` : "nessuna serie dura segnata"}
        </span>
      </div>
      {/* Da dove arrivano le serie: senza questa riga un totale di 7 sulle braccia
          sembrerebbe tutto lavoro di curl, e non si capirebbe perché aggiungendo
          panca e trazioni il numero sale da solo. */}
      {gruppo.indirette > 0 && (
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 3 }}>
          <span style={{ fontSize: 12, color: "#5f5e5a" }}>
            <TermineTecnico termine="Volume indiretto">provenienza delle serie</TermineTecnico>
          </span>
          <span style={{ fontSize: 12, color: "#5f5e5a", ...tabularNums }}>
            {gruppo.diretteSettimana} dirette + {gruppo.indiretteSettimana} indirette
          </span>
        </div>
      )}
      {/* Carico medio per serie: se il volume sale e questo resta fermo, stai
          lavorando di più, non più pesante — è il segnale classico di stallo. */}
      {caricoMedio != null && (
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 3 }}>
          <span style={{ fontSize: 12, color: "#5f5e5a" }}>carico medio per serie</span>
          <span style={{ fontSize: 12, color: caricoMedio.colore, ...tabularNums }}>
            {gruppo.caricoMedio} kg{caricoMedio.testo ? ` · ${caricoMedio.testo}` : ""}
          </span>
        </div>
      )}
    </div>
  );
}

// Intestazione di card con il "?" del glossario al posto del paragrafo esplicativo.
function TitoloCard({ termine, testo, nota }) {
  return (
    // Titolo di card in tondo: il maiuscoletto spaziato a 11 px era il dettaglio
    // che più invecchiava la schermata, ed era su ogni card.
    <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: spaceUi.row, flexWrap: "wrap" }}>
      <span style={{ ...typeUi.section, color: ui.t1 }}>
        {termine ? <TermineTecnico termine={termine}>{testo}</TermineTecnico> : testo}
      </span>
      {nota && <span style={{ ...typeUi.meta, color: ui.t4, marginLeft: "auto" }}>{nota}</span>}
    </div>
  );
}

// Riga di una misura corporea: etichetta e variazione a sinistra, andamento al
// centro, valore attuale a destra. Le tre colonne hanno larghezze fisse perché su
// 375px la variazione andava a capo tre volte.
function RigaMisura({ etichetta, valore, variazione, coloreVariazione, valori, colore, minRange, bordo }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderBottom: bordo ? "1px solid #1C1C1F" : "none" }}>
      <div style={{ width: 96, flexShrink: 0 }}>
        <div style={{ fontSize: 12.5, color: "#ddd" }}>{etichetta}</div>
        <div style={{ fontSize: 12, color: coloreVariazione, marginTop: 2, whiteSpace: "nowrap", ...tabularNums }}>
          {variazione}
        </div>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <Sparkline values={valori} color={colore} width={110} height={28} minRange={minRange} />
      </div>
      <span style={{ fontSize: 14, fontWeight: 800, color: "#eee", ...tabularNums, width: 58, textAlign: "right", flexShrink: 0 }}>
        {valore}
      </span>
    </div>
  );
}

// La settimana in corso, sopra le schede: vale per tutte, perché è l'unità in cui
// si decide cosa fare domani. Le altre statistiche guardano il mese o i tre mesi.
function StrisciaSettimana({ dati }) {
  const { questa, delta } = dati;
  const riposo = statoRiposo(questa.giorniRiposo, questa.sedute);
  const segno = n => n > 0 ? `+${n}` : String(n);
  const colore = n => n > 0 ? "#3FB950" : n < 0 ? "#F0883E" : "#5f5e5a";

  // La composizione va detta: "3 sedute" senza dire quante di pesi e quante di
  // corsa nasconde proprio l'informazione di chi fa doppia sessione.
  const composizione = questa.sedute === 0 ? null
    : [questa.sedutePesi ? `${questa.sedutePesi} pesi` : null,
       questa.seduteCardio ? `${questa.seduteCardio} aerobica` : null].filter(Boolean).join(" · ");

  const voci = [
    { id: "sedute", valore: questa.sedute, label: questa.sedute === 1 ? "seduta" : "sedute", delta: delta.sedute, sotto: composizione },
    { id: "serie", valore: questa.serieDure, label: "serie dure", delta: delta.serieDure },
    { id: "cardio", valore: questa.minutiCardio, unita: "min", label: "aerobica", delta: delta.minutiCardio },
  ];

  return (
    // È il primo blocco che si incontra aprendo Progressi: se resta nel vecchio
    // registro, la schermata sembra non essere cambiata anche quando tutto il
    // resto lo è. Valori allineati a sinistra e non centrati, come il resto
    // della colonna: tre numeri centrati costringono l'occhio a tre partenze.
    <div style={CARD}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: spaceUi.row }}>
        <span style={{ ...typeUi.section, color: ui.t1 }}>Questa settimana</span>
        <span style={{ ...typeUi.meta, color: riposo.colore, marginLeft: "auto" }}>{riposo.label}</span>
      </div>
      <div style={{ display: "flex", gap: 12 }}>
        {voci.map(v => (
          <div key={v.id} style={{ flex: 1, minWidth: 0 }}>
            <div style={{ ...typeUi.metricS, color: ui.t1 }}>
              {v.valore}
              {v.unita && <span style={{ fontSize: 12.5, color: ui.t4, marginLeft: 3, fontWeight: 400, letterSpacing: 0 }}>{v.unita}</span>}
            </div>
            <div style={{ ...typeUi.meta, color: ui.t3, marginTop: 6 }}>{v.label}</div>
            {v.sotto && <div style={{ ...typeUi.meta, fontSize: 11.5, color: ui.t4, marginTop: 2 }}>{v.sotto}</div>}
            <div style={{ ...typeUi.meta, fontSize: 11.5, color: v.delta === 0 ? ui.t4 : colore(v.delta), marginTop: 4 }}>
              {v.delta === 0 ? "come la scorsa" : `${segno(v.delta)} vs scorsa`}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// La frase che riassume la scheda, prima dei numeri.
function Verdetto({ principale, secondaria }) {
  if (!principale) return null;
  return (
    <div style={{ padding: "4px 4px 16px" }}>
      <div style={{ fontSize: 14, color: "#e8e8e8", lineHeight: 1.55 }}>{principale}</div>
      {secondaria && <div style={{ fontSize: 13, color: "#8b8b93", lineHeight: 1.55, marginTop: 3 }}>{secondaria}</div>}
    </div>
  );
}

// Barra impilata a tre segmenti, usata per le fasce di ripetizioni e per le
// intensità del cardio: stesso disegno, così si leggono allo stesso modo.
function BarraComposta({ parti, totale }) {
  if (!totale) return null;
  return (
    <>
      <div style={{ display: "flex", height: 10, borderRadius: 5, overflow: "hidden", background: "#1A1A1E" }}>
        {parti.filter(p => p.valore > 0).map(p => (
          <div key={p.id} style={{ width: `${(p.valore / totale) * 100}%`, background: p.colore }} />
        ))}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px", marginTop: 9 }}>
        {parti.map(p => (
          <span key={p.id} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12.5, color: "#A1A1AA" }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: p.colore, flexShrink: 0 }} />
            {p.label}
            <span style={{ color: "#e8e8e8", fontWeight: 700, ...tabularNums }}>{Math.round((p.valore / totale) * 100)}%</span>
          </span>
        ))}
      </div>
    </>
  );
}

// Riga "prima → ora" con la variazione percentuale. Il sovraccarico progressivo
// è un confronto, non un numero singolo: qui il confronto è esplicito.
function RigaConfronto({ label, prima, ora, unita, variazione }) {
  const su = variazione > 0, giu = variazione < 0;
  const colore = su ? "#3FB950" : giu ? "#F0883E" : "#71717A";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 0", borderBottom: "1px solid #1C1C1F" }}>
      <span style={{ fontSize: 12.5, color: "#ddd", flex: 1 }}>{label}</span>
      <span style={{ fontSize: 12, color: "#5f5e5a", ...tabularNums }}>{prima}{unita}</span>
      <span style={{ fontSize: 12, color: "#5f5e5a" }}>→</span>
      <span style={{ fontSize: 13.5, fontWeight: 800, color: "#e8e8e8", ...tabularNums }}>{ora}{unita}</span>
      <span style={{ fontSize: 11.5, fontWeight: 800, color: colore, ...tabularNums, minWidth: 44, textAlign: "right" }}>
        {su ? "+" : ""}{variazione}%
      </span>
    </div>
  );
}

function BwInput({ onLog, alreadyToday }) {
  const [val, setVal] = useState("");
  const [saved, setSaved] = useState(false);
  const salva = () => {
    const kg = Number(String(val).replace(",", "."));
    if (!(kg > 20 && kg < 300)) return;
    onLog(kg);
    setVal("");
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
      <input type="number" inputMode="decimal" step="0.1" min="20" max="300" value={val}
        placeholder={alreadyToday ? "aggiorna il peso" : "peso di oggi (kg)"}
        onChange={e => setVal(e.target.value)}
        onKeyDown={e => { if (e.key === "Enter") salva(); }}
        style={{ flex: 1, background: "#242428", border: "1px solid #3A3A40", borderRadius: 8, color: "#fff", fontSize: 14, padding: "9px 12px", fontFamily: "inherit", boxSizing: "border-box" }} />
      <button onClick={salva}
        style={{ background: saved ? "#3FB950" : "#CFEF32", color: "#1a1a00", border: "none", borderRadius: 8, padding: "9px 16px", fontWeight: 800, fontSize: 12.5, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}>
        {saved ? "✓" : "Salva"}
      </button>
    </div>
  );
}

export function Dashboard() {
  const {
    profile,
    setProfile,
    setView,
    sessions,
    bwLog,
    cardioLog,
    logBw,
    waistLog,
    todayKeyNow,
    operatorState,
    setOperatorState,
    setShowOperatorSetup,
  } = useAppContext();
  const today = todayKeyNow ? todayKeyNow() : null;

  const sessArr = useMemo(() => sessionsToArray(sessions), [sessions]);
  const hero    = useMemo(() => heroTotals(sessArr, profile, 30, today), [sessArr, profile, today]);
  const cons    = useMemo(() => consistency(sessArr, today), [sessArr, today]);
  const fullTimeline = useMemo(() => rmTimeline(sessArr), [sessArr]);
  const trend   = useMemo(() => trendByExercise(sessArr, today), [sessArr, today]);
  const stats   = useMemo(() => aggregateStats(sessArr, today), [sessArr, today]);
  const recentRM = useMemo(() => recentEstimated1RM(sessArr, 30, 6, today), [sessArr, today]);

  const condStats = useMemo(() => conditioningStats(sessions, today), [sessions, today]);
  const bwVsStr = useMemo(() => bwVsStrengthTimeline(bwLog, sessArr, today), [bwLog, sessArr, today]);
  const running = useMemo(() => runningSummary(cardioLog, sessions), [cardioLog, sessions]);

  // ── Ipertrofia: serie per gruppo, andamento del blocco, fasce di ripetizioni ──
  const gruppi     = useMemo(() => serieSettimanaliPerGruppo(sessArr, { settimane: 4, todayKey: today }), [sessArr, today]);
  const blocchi    = useMemo(() => confrontoBlocchi(sessArr, { settimane: 4, todayKey: today }), [sessArr, today]);
  const fasceReps  = useMemo(() => distribuzioneRipetizioni(sessArr, { giorni: 28, todayKey: today }), [sessArr, today]);
  const gruppiOrdinati = useMemo(
    () => Object.entries(gruppi).sort((a, b) => b[1].serieSettimana - a[1].serieSettimana),
    [gruppi]
  );

  // Carico medio per serie di un gruppo, confrontato col blocco precedente: dice
  // se il lavoro in più si è tradotto in carichi più alti o solo in più fatica.
  const confrontoCarico = (id) => {
    const ora = gruppi[id]?.caricoMedio || 0;
    const prima = blocchi.precedente?.[id]?.caricoMedio || 0;
    if (!ora) return null;
    if (!prima) return { colore: "#5f5e5a", testo: null };
    const diff = Math.round(((ora - prima) / prima) * 100);
    if (diff >= 3) return { colore: "#3FB950", testo: `+${diff}%` };
    if (diff <= -3) return { colore: "#F0883E", testo: `${diff}%` };
    return { colore: "#5f5e5a", testo: "stabile" };
  };

  const verdetto = useMemo(() => verdettoIpertrofia(gruppi), [gruppi]);

  // ── La settimana in corso, comune a tutte le schede ──
  const settimana = useMemo(
    () => riepilogoSettimana({ sessArr, cardioLog, sessions, todayKey: today }),
    [sessArr, cardioLog, sessions, today]
  );

  // ── Carico degli ultimi 7 giorni contro la media delle 4 settimane ──
  const caricoCardio = useMemo(
    () => caricoAcutoCronico(minutiCardioPerGiorno(cardioLog, sessions), { todayKey: today }),
    [cardioLog, sessions, today]
  );
  const caricoPesi = useMemo(
    () => caricoAcutoCronico(volumePerGiorno(sessArr), { todayKey: today }),
    [sessArr, today]
  );

  // ── Cardio: volume settimanale, intensità, andamento ──
  const cardio28   = useMemo(() => riepilogoCardio(cardioLog, { giorni: 28, todayKey: today, sessions }), [cardioLog, today, sessions]);
  const cardioSett = useMemo(() => minutiPerSettimana(cardioLog, { settimane: 8, todayKey: today }), [cardioLog, today]);
  const statoCardio = useMemo(() => statoLineeGuida(cardio28.equivalentiSettimana, cardio28), [cardio28]);
  const mixIntensita = useMemo(() => distribuzioneIntensita(cardio28.perIntensita), [cardio28]);

  // ── Forza: progressione a 90 giorni ed equilibrio fra le alzate ──
  const progForza  = useMemo(() => progressioneForza(sessArr, { giorni: 90, todayKey: today }), [sessArr, today]);
  const equilibrio = useMemo(
    () => equilibrioAlzate({ squat: progForza.perAlzata.squat.ora, bench: progForza.perAlzata.bench.ora, dead: progForza.perAlzata.dead.ora }),
    [progForza]
  );

  // Tab della schermata: una sezione alla volta, l'ultima scelta viene ricordata
  const [dashTab, setDashTab] = useState(() => {
    try { return localStorage.getItem("pb_dash_tab") || "forza"; } catch { return "forza"; }
  });
  const cambiaTab = (t) => { setDashTab(t); try { localStorage.setItem("pb_dash_tab", t); } catch { /* no-op */ } };

  const bwSeries = useMemo(() => {
    const points = Object.entries(bwLog || {})
      .map(([date, v]) => ({ date, kg: Number(v?.kg) }))
      .filter(p => p.kg > 0)
      .sort((a, b) => a.date.localeCompare(b.date));
    if (points.length === 0) return { points, current: null, delta30: null };
    const current = points[points.length - 1];
    const cutoffKey = giorniPrima(today || current.date, 30);
    const older = [...points].reverse().find(p => p.date <= cutoffKey);
    const delta30 = older ? Math.round((current.kg - older.kg) * 10) / 10 : null;
    return { points, current, delta30 };
  }, [bwLog, today]);

  // ── Traiettoria del corpo: peso e girovita sulle ultime 12 settimane ──
  // Il girovita si inserisce in Nutrizione, dove serve a decidere le calorie: qui
  // è solo mostrato, perché la domanda di questa scheda è un'altra — come sta
  // cambiando il corpo mentre ci si allena. Un secondo campo di inserimento
  // sarebbe la duplicazione vera.
  const corpoSerie = useMemo(() => {
    const da = giorniPrima(today, 83);   // 12 settimane
    const peso = (bwSeries.points || []).filter(p => p.date >= da);
    const vita = Object.entries(waistLog || {})
      .map(([date, v]) => ({ date, cm: Number(v?.cm) }))
      .filter(p => p.cm > 0 && p.date >= da)
      .sort((a, b) => a.date.localeCompare(b.date));

    const variazione = (arr, campo) => arr.length >= 2
      ? Math.round((arr[arr.length - 1][campo] - arr[0][campo]) * 10) / 10
      : null;
    const settimane = peso.length >= 2
      ? Math.max(1, giorniTra(peso[0].date, peso[peso.length - 1].date) / 7)
      : 0;

    return {
      peso, vita,
      deltaPeso: variazione(peso, "kg"),
      deltaVita: variazione(vita, "cm"),
      trendPesoSett: settimane > 0 && peso.length >= 2
        ? Math.round(((peso[peso.length - 1].kg - peso[0].kg) / settimane) * 100) / 100
        : null,
      settimane: Math.round(settimane),
    };
  }, [bwSeries, waistLog, today]);

  // ── Composizione stimata da altezza e girovita, e come si è mossa nella fase ──
  // Nessun campo nuovo da compilare: la percentuale di grasso non si chiede,
  // perché una bilancia impedenziometrica misura soprattutto quanta acqua hai in
  // corpo e come dato settimanale è rumore. Altezza e girovita bastano.
  const compos = useMemo(() => {
    const h = Number(profile?.heightCm) || 0;
    const sesso = profile?.sex === "F" ? "F" : "M";
    const pesoOra = corpoSerie.peso[corpoSerie.peso.length - 1]?.kg;
    const vitaOra = corpoSerie.vita[corpoSerie.vita.length - 1]?.cm;

    // Quando manca un ingrediente la card non sparisce: dice quale e dove si
    // inserisce. Un riquadro che si nasconde da solo lascia a chi guarda il
    // compito di indovinare perché — ed è il modo più veloce per far credere
    // che una funzione non esista.
    if (!pesoOra) return { manca: "Registra il peso per vedere la composizione stimata." };
    if (!vitaOra) return { manca: "Serve una misura del girovita: si inserisce in Nutrizione, in cima al giorno." };
    if (!h) return { manca: "Serve l'altezza: si imposta in Nutrizione › Progressi › Obiettivi, fra i dati per il calcolo." };

    const ora = composizione({ pesoKg: pesoOra, altezzaCm: h, vitaCm: vitaOra, sesso });

    // Variazione nel periodo: serve una misura di girovita anche all'inizio.
    let variazione = null;
    if (corpoSerie.vita.length >= 2 && corpoSerie.peso.length >= 2) {
      const vitaIniziale = corpoSerie.vita[0];
      // Il peso più vicino alla prima misura di girovita, non il primo in assoluto
      const pesoIniziale = corpoSerie.peso.reduce((best, p) =>
        Math.abs(new Date(p.date) - new Date(vitaIniziale.date)) < Math.abs(new Date(best.date) - new Date(vitaIniziale.date)) ? p : best,
        corpoSerie.peso[0]);
      variazione = ripartizioneVariazione({
        inizio: { pesoKg: pesoIniziale.kg, vitaCm: vitaIniziale.cm },
        oggi: { pesoKg: pesoOra, vitaCm: vitaOra },
        altezzaCm: h, sesso,
      });
    }
    return { ora, variazione };
  }, [corpoSerie, profile]);

  const letturaCorpo = useMemo(() => incrocioPesoVita({
    trendPesoKgSett: corpoSerie.trendPesoSett,
    deltaVitaCm: corpoSerie.deltaVita,
    settimane: corpoSerie.settimane,
  }), [corpoSerie]);


  const bilancio = useMemo(() => {
    if (!operatorState || operatorState.bilancioConsumato) return null;
    const tmMap = operatorState.trainingMax || {};
    if (Object.keys(tmMap).length === 0) return null;
    const opSess = Object.entries(sessions).filter(([d, s]) =>
      s?.fromHybrid && (s.tipoHybrid || "").startsWith("operator") &&
      d >= (operatorState.startDate || "")
    );
    if (opSess.length === 0) return null;
    const lastDate = opSess.map(([d]) => d).sort().pop();
    if (!today || lastDate >= today) return null;
    const bwOp = Number(operatorState.pesoCorporeo) || 0;
    const best = {};
    opSess.forEach(([, s]) => (s.sessione || []).forEach(ex => {
      if (!ex.lift || !(ex.lift in tmMap)) return;
      const wbw = !!LIFT_META[ex.lift]?.wbw;
      (ex.serie || []).forEach(sr => {
        if (!(sr.eseguita === true || (sr.eseguita === undefined && Number(sr.kg) > 0))) return;
        let kg = Number(sr.kg); const reps = Number(sr.reps);
        if (!kg || !reps) return;
        if (wbw && bwOp > 0) kg += bwOp;
        const e = epley(kg, reps);
        if (e && e > (best[ex.lift] || 0)) best[ex.lift] = Math.round(e * 2) / 2;
      });
    }));
    const rows = Object.entries(tmMap).map(([lift, tmv]) => ({
      lift, label: LIFT_META[lift]?.label || lift, tm: tmv,
      est: best[lift] || 0, delta: best[lift] ? Math.round(best[lift] - tmv) : null,
    }));
    if (!rows.some(r => r.est > 0)) return null;
    const totale = rows.reduce((a, r) => a + (r.delta > 0 ? r.delta : 0), 0);
    return { rows, totale, lastDate, settimane: operatorState.durataSettimane };
  }, [operatorState, sessions, today]);

  const PROFILE_RM_FIELDS = { squat: "squat1rm", bench: "bench1rm", dead: "dead1rm", military: "military1rm" };
  const aggiornaTMeRiparti = () => {
    if (!bilancio) return;
    setProfile(p => {
      const next = { ...p };
      bilancio.rows.forEach(r => {
        const f = PROFILE_RM_FIELDS[r.lift];
        if (f && r.est > 0 && r.est > (Number(p[f]) || 0)) next[f] = Math.round(r.est);
      });
      return next;
    });
    setOperatorState({ ...operatorState, bilancioConsumato: true });
    setShowOperatorSetup(true);
  };
  const ignoraBilancio = () => setOperatorState({ ...operatorState, bilancioConsumato: true });

  const relStrength = useMemo(() => {
    const bwNow = bwSeries.current?.kg || Number(profile?.weight) || 0;
    if (bwNow <= 0) return null;
    const opTM = operatorState?.trainingMax || {};
    const rmOf = (field, lift) => Number(profile?.[field]) || Number(opTM[lift]) || 0;
    const liftDefs = [
      { key: "squat", label: "Squat", rm: rmOf("squat1rm", "squat"), color: LIFT_COLORS.squat },
      { key: "bench", label: "Panca", rm: rmOf("bench1rm", "bench"), color: LIFT_COLORS.bench },
      { key: "dead",  label: "Stacco", rm: rmOf("dead1rm",  "dead"),  color: LIFT_COLORS.dead },
    ].map(l => ({ ...l, mult: l.rm > 0 ? Math.round((l.rm / bwNow) * 100) / 100 : 0 }));
    if (!liftDefs.some(l => l.mult > 0)) return null;
    const bwAt = (date) => {
      let last = null;
      for (const p of bwSeries.points) { if (p.date <= date) last = p.kg; else break; }
      return last || bwSeries.points[0]?.kg || bwNow;
    };
    const cutoff = new Date((today || new Date().toISOString().slice(0, 10)) + "T00:00:00");
    cutoff.setDate(cutoff.getDate() - 90);
    const cutoffKey = cutoff.toISOString().slice(0, 10);
    const pts = fullTimeline
      .filter(t => t.date >= cutoffKey)
      .map(t => {
        const w = bwAt(t.date);
        return { date: t.date, squat: t.squat > 0 ? t.squat / w : 0, bench: t.bench > 0 ? t.bench / w : 0, dead: t.dead > 0 ? t.dead / w : 0 };
      });
    const cutoff30 = new Date((today || cutoffKey) + "T00:00:00");
    cutoff30.setDate(cutoff30.getDate() - 30);
    const key30 = cutoff30.toISOString().slice(0, 10);
    const past = [...pts].reverse().find(p => p.date <= key30);
    const last = pts[pts.length - 1];
    const trendOf = (k) => {
      if (!past || !last || !past[k] || !last[k]) return 0;
      const d = last[k] - past[k];
      return d > 0.02 ? 1 : d < -0.02 ? -1 : 0;
    };
    return { bwNow, lifts: liftDefs.map(l => ({ ...l, trend: trendOf(l.key) })), pts: pts.length >= 2 ? pts : null };
  }, [profile, bwSeries, fullTimeline, today, operatorState]);

  const [period, setPeriod] = useState(90);
  const timeline = useMemo(() => filterTimeline(fullTimeline, period, today), [fullTimeline, period, today]);

  const bw  = Number(profile?.weight) || 75;
  const age = Number(profile?.age)    || 25;
  const sex = profile?.sex            || "M";

  const lifts = useMemo(() => {
    const defs = [
      { key: "squat", label: "Squat",  val: Number(profile?.squat1rm) || 0 },
      { key: "bench", label: "Panca",  val: Number(profile?.bench1rm) || 0 },
      { key: "dead",  label: "Stacco", val: Number(profile?.dead1rm)  || 0 },
    ];
    return defs.map(d => ({ ...d, cls: classifyLift(d.val, bw, sex, age, d.key) }));
  }, [profile, bw, sex, age]);

  const overall = useMemo(() => {
    const rms = { squat: Number(profile?.squat1rm) || 0, bench: Number(profile?.bench1rm) || 0, dead: Number(profile?.dead1rm) || 0 };
    return overallLevel(rms, bw, sex, age);
  }, [profile, bw, sex, age]);

  // `running` copre solo le corse con distanza e tempo: chi registra camminate,
  // bici o nuoto ha comunque dati da mostrare, e vederselo negare è peggio di una
  // scheda con poco dentro.
  const hasAnyData = hero.hasData || sessArr.length > 0 || Object.values(sessions).some(s => s?.fromHybrid)
    || !!running || cardio28.sessioni > 0 || corpoSerie.peso.length > 0 || corpoSerie.vita.length > 0;

  if (!hasAnyData) {
    return (
      <div style={{ padding: "0 0 24px" }}>
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <div style={{ fontFamily: font.displayFamily, fontSize: 23, fontWeight: 600, letterSpacing: 0.3, color: "#fff", marginBottom: 6 }}>I tuoi progressi</div>
          <div style={{ fontSize: 13, color: "#A1A1AA", lineHeight: 1.5 }}>
            Ecco cosa vedrai dopo i primi allenamenti.
          </div>
        </div>

        {/* Mockup: anteprima visiva delle card che appariranno */}
        <div style={{ opacity: 0.45, pointerEvents: "none", filter: "blur(0.5px)" }}>
          {/* Hero metrics */}
          <div style={{ ...CARD, padding: "16px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
              <div style={{ background: "#0A0A0B", borderRadius: 10, padding: "12px 8px", textAlign: "center" }}>
                <div style={{ fontSize: 20, fontWeight: 900, color: "#CFEF32", ...tabularNums, lineHeight: 1 }}>325<span style={{ fontSize: 12.5, color: "#71717A", marginLeft: 2 }}>kg</span></div>
                <div style={{ fontSize: 12.5, color: "#71717A", marginTop: 4 }}>Totale</div>
              </div>
              <div style={{ background: "#0A0A0B", borderRadius: 10, padding: "12px 8px", textAlign: "center" }}>
                <div style={{ fontSize: 20, fontWeight: 900, color: "#3FB950", ...tabularNums, lineHeight: 1 }}>+15<span style={{ fontSize: 12.5, color: "#71717A", marginLeft: 2 }}>kg</span></div>
                <div style={{ fontSize: 12.5, color: "#71717A", marginTop: 4 }}>vs 4 sett. fa</div>
              </div>
              <div style={{ background: "#0A0A0B", borderRadius: 10, padding: "12px 8px", textAlign: "center" }}>
                <div style={{ fontSize: 20, fontWeight: 900, color: "#eee", ...tabularNums, lineHeight: 1 }}>12</div>
                <div style={{ fontSize: 12.5, color: "#71717A", marginTop: 4 }}>Sessioni</div>
              </div>
            </div>
            {/* Fake sparkline */}
            <svg width="100%" height="28" viewBox="0 0 120 28" preserveAspectRatio="none" style={{ display: "block", marginTop: 12 }}>
              <path d="M0,24 L15,20 L30,22 L45,18 L60,15 L75,12 L90,8 L105,6 L120,4" fill="none" stroke="#CFEF32" strokeWidth={2} strokeLinecap="round" />
              <path d="M0,24 L15,20 L30,22 L45,18 L60,15 L75,12 L90,8 L105,6 L120,4 L120,28 L0,28 Z" fill="#CFEF32" opacity={0.1} />
            </svg>
          </div>

          {/* Fake streak + consistency */}
          <div style={{ ...CARD, padding: "14px 16px", display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ fontSize: 28, fontWeight: 900, color: "#CFEF32", ...tabularNums }}>7</div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#eee" }}>giorni di streak</div>
              <div style={{ fontSize: 12.5, color: "#71717A" }}>85% costanza nelle ultime 4 settimane</div>
            </div>
          </div>

          {/* Fake PR tiles */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 12 }}>
            {[{ nome: "Squat", kg: 120, col: "#CFEF32" }, { nome: "Panca", kg: 90, col: "#58A6FF" }, { nome: "Stacco", kg: 140, col: "#3FB950" }].map(l => (
              <div key={l.nome} style={{ background: color.surface1, borderRadius: 10, padding: "12px 8px", textAlign: "center", border: `1px solid ${color.border}` }}>
                <div style={{ fontSize: 18, fontWeight: 900, color: l.col, ...tabularNums, lineHeight: 1 }}>{l.kg}<span style={{ fontSize: 11.5, color: "#71717A", marginLeft: 2 }}>kg</span></div>
                <div style={{ fontSize: 11.5, color: "#71717A", marginTop: 4 }}>{l.nome} 1RM</div>
              </div>
            ))}
          </div>
        </div>

        {/* CTA sovrapposta al mockup */}
        <div style={{ textAlign: "center", marginTop: -20, position: "relative", zIndex: 1 }}>
          <div style={{ background: "linear-gradient(transparent, #0A0A0B 60%)", padding: "40px 16px 0" }}>
            <div style={{ fontSize: 14, color: "#A1A1AA", lineHeight: 1.5, marginBottom: 14 }}>
              Scegli un protocollo e registra i tuoi allenamenti per sbloccare grafici, record e statistiche.
            </div>
            <button onClick={() => setView("feedback")}
              style={{ background: "#CFEF32", color: "#242428", border: "none", borderRadius: 12, padding: "14px 28px", fontWeight: 800, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>
              Inizia qui
            </button>
          </div>
        </div>

        <button onClick={() => setView("calendar")}
          style={{ display: "block", margin: "16px auto 0", background: "none", border: "none", color: "#71717A", fontSize: 13, cursor: "pointer", fontFamily: "inherit", padding: "8px 0" }}>
          ← Torna al diario
        </button>
      </div>
    );
  }

  const deltaColor = hero.delta > 0 ? "#3FB950" : hero.delta < 0 ? "#F85149" : "#888";
  const deltaSign  = hero.delta > 0 ? "+" : "";

  return (
    <div style={{ padding: "0 0 24px" }}>

      {/* Intestazione come in Nutrizione: titolo grande in maiuscolo. */}
      <div style={{
        fontSize: 30, fontWeight: 800, letterSpacing: "-0.015em", lineHeight: 1,
        textTransform: "uppercase", color: ui.t1, marginBottom: spaceUi.row,
      }}>
        Progressi
      </div>

      {/* BILANCIO OPERATOR — card prioritaria, annuncio fine ciclo */}
      {bilancio && (
        <div style={{ ...CARD, border: "1px solid rgba(207,240,50,0.3)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <span style={{ fontSize: 17, fontWeight: 650, color: "#CFEF32", letterSpacing: "-0.015em" }}>Bilancio Titano 3</span>
            <span style={{ fontSize: 12, color: "#5f5e5a" }}>
              {bilancio.settimane} sett. · {(() => { const [, mm, dd] = bilancio.lastDate.split("-"); return `${Number(dd)}/${Number(mm)}`; })()}
            </span>
          </div>
          <div style={{ fontSize: 12, color: "#71717A", margin: "2px 0 10px" }}>TM di partenza → 1RM stimato a fine ciclo</div>
          {bilancio.rows.map(r => (
            <div key={r.lift} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: "1px solid #222226" }}>
              <span style={{ fontSize: 13, color: "#ddd" }}>{r.label}</span>
              <span style={{ fontSize: 13, color: "#eee", ...tabularNums }}>
                {r.tm} → <span style={{ fontWeight: 800 }}>{r.est > 0 ? r.est : "—"}</span> kg
                {r.delta != null && (
                  <span style={{ fontSize: 12.5, fontWeight: 700, marginLeft: 5, color: r.delta > 0 ? "#3FB950" : r.delta < 0 ? "#F0883E" : "#71717A" }}>
                    {r.delta > 0 ? `+${r.delta}` : r.delta < 0 ? r.delta : "="}
                  </span>
                )}
              </span>
            </div>
          ))}
          {bilancio.totale > 0 && (
            <div style={{ marginTop: 10, background: "rgba(63,185,80,0.08)", border: "1px solid rgba(63,185,80,0.25)", borderRadius: 8, padding: "8px 10px", fontSize: 11.5, lineHeight: 1.5 }}>
              <span style={{ color: "#3FB950", fontWeight: 700 }}>+{bilancio.totale} kg totali</span>
              <span style={{ color: "#71717A" }}> — il ciclo ha funzionato. Aggiorna i TM e riparti.</span>
            </div>
          )}
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <button onClick={aggiornaTMeRiparti}
              style={{ flex: 1, background: "#CFEF32", color: "#1a1a00", border: "none", borderRadius: 8, padding: "9px 0", fontWeight: 800, fontSize: 12.5, cursor: "pointer", fontFamily: "inherit" }}>
              Aggiorna TM e ricomincia
            </button>
            <button onClick={ignoraBilancio}
              style={{ background: "transparent", color: "#aaa", border: "1px solid #3A3A40", borderRadius: 8, padding: "9px 14px", fontWeight: 600, fontSize: 12.5, cursor: "pointer", fontFamily: "inherit" }}>
              Ignora
            </button>
          </div>
        </div>
      )}

      <StrisciaSettimana dati={settimana} />

      {/* ── Tab: una sezione alla volta ──
          Segmenti su traccia incassata invece di quattro pillole con bordo
          colorato. Quattro bordi accesi in cima alla schermata erano la prima
          cosa che l'occhio incontrava, e non è la cosa che conta. */}
      <div style={{ padding: `4px 0 ${spaceUi.row}px` }}>
        <div style={{ display: "flex", gap: 2, background: ui.inset, borderRadius: radiusUi.pill, padding: 3 }}>
          {[
            { id: "forza", label: "Forza" },
            { id: "ipertrofia", label: "Ipertrofia" },
            { id: "cardio", label: "Cardio" },
            { id: "corpo", label: "Corpo" },
          ].map(t => {
            const sel = dashTab === t.id;
            return (
              <button key={t.id} onClick={() => cambiaTab(t.id)}
                style={{
                  flex: 1, padding: "9px 0", borderRadius: radiusUi.pill, border: "none",
                  background: sel ? ui.card2 : "transparent",
                  color: sel ? ui.t1 : ui.t3, fontWeight: sel ? 650 : 500,
                  fontSize: 12.5, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap",
                  boxShadow: sel ? "0 1px 3px rgba(0,0,0,0.45)" : "none",
                  transition: "background 180ms ease-out, color 180ms ease-out",
                }}>
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ════════════════ FORZA ════════════════ */}
      {dashTab === "forza" && (<>

      {/* Card unificata: totale + 1RM per lift + evoluzione nel tempo */}
      <div style={CARD}>
        {/* Numero protagonista. Bianco e non lime: l'accento vale solo se è
            raro, e qui serve sul delta — cioè su ciò che è cambiato. */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ ...typeUi.hero, color: ui.t1 }}>
              {hero.total}<span style={{ fontSize: 18, color: ui.t3, marginLeft: 7, fontWeight: 450, letterSpacing: 0 }}>kg</span>
            </div>
            <div style={{ ...typeUi.label, color: ui.t3, marginTop: 12 }}>
              totale sollevato · 30 giorni
              {hero.delta !== 0 && hero.total > 0 && (
                <span style={{ color: deltaColor, fontWeight: 600, marginLeft: 8 }}>
                  {deltaSign}{hero.delta}
                </span>
              )}
            </div>
          </div>
          {hero.spark.length > 1 && (
            <div style={{ marginTop: 6, width: 96, maxWidth: "36%", flexShrink: 0 }}><Sparkline values={hero.spark} /></div>
          )}
        </div>

        {/* Massimali: elenco allineato a sinistra invece di tre colonne
            centrate. In colonna i numeri si confrontano a colpo d'occhio;
            centrati, l'occhio deve ripartire da capo tre volte. */}
        {lifts.some(l => l.val > 0) && (
          <div style={{ marginTop: spaceUi.block }}>
            {lifts.map((l, i) => {
              const recent = recentRM[l.key] || 0;
              return (
                <div key={l.key} style={{
                  display: "flex", justifyContent: "space-between", alignItems: "baseline",
                  gap: 12, padding: "14px 0",
                  borderBottom: i < lifts.length - 1 ? `1px solid ${ui.hairline}` : "none",
                }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ ...typeUi.section, color: ui.t1 }}>{l.label}</div>
                    {l.val > 0 && (
                      <div style={{ ...typeUi.meta, color: l.cls.color, marginTop: 3 }}>{l.cls.label}</div>
                    )}
                  </div>
                  <div style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                    <span style={{ ...typeUi.metricS, color: l.val > 0 ? ui.t1 : ui.t4 }}>
                      {l.val > 0 ? l.val : "—"}
                    </span>
                    <span style={{ fontSize: 12.5, color: ui.t4, marginLeft: 4 }}>kg</span>
                    {recent > 0 && (
                      <div style={{ ...typeUi.meta, color: ui.t4, marginTop: 4 }}>
                        forma <span style={{ color: LIFT_COLORS[l.key], fontWeight: 600 }}>{recent}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Evoluzione 1RM nel tempo */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginTop: spaceUi.block, marginBottom: spaceUi.row }}>
          <span style={{ ...typeUi.kicker, color: ui.t4 }}>Evoluzione <TermineTecnico termine="1RM" /></span>
          <div style={{ display: "flex", gap: 2, background: ui.inset, borderRadius: radiusUi.pill, padding: 3 }}>
            {[{ l: "30g", v: 30 }, { l: "90g", v: 90 }, { l: "1A", v: 365 }, { l: "Tutto", v: null }].map(opt => (
              <button key={opt.l} onClick={() => setPeriod(opt.v)}
                style={{ background: period === opt.v ? ui.card2 : "transparent", color: period === opt.v ? ui.t1 : ui.t3, border: "none", borderRadius: radiusUi.pill, padding: "5px 10px", fontSize: 12.5, fontWeight: period === opt.v ? 650 : 500, cursor: "pointer", fontFamily: "inherit", boxShadow: period === opt.v ? "0 1px 2px rgba(0,0,0,0.4)" : "none", transition: "background 180ms ease-out" }}>
                {opt.l}
              </button>
            ))}
          </div>
        </div>
        {timeline.length < 2
          ? <EmptyHint>Registra almeno 2 allenamenti sui fondamentali.</EmptyHint>
          : <div className="pb-animate-in"><MultiLineChart data={timeline} /></div>
        }
      </div>

      {/* Livello di forza */}
      <div style={CARD}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <span style={{ ...typeUi.section, color: ui.t1 }}>Livello</span>
          {overall?.idx > 0 && (
            <span style={{ background: `${overall.color}1F`, color: overall.color, borderRadius: radiusUi.pill, padding: "4px 11px", fontSize: 12, fontWeight: 600 }}>{overall.label}</span>
          )}
        </div>

        {lifts.every(l => l.val === 0) ? (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "#71717A" }}>Inserisci i massimali per attivare.</span>
            <button onClick={() => setView("feedback")} style={{ background: "none", border: "1px solid #CFEF32", color: "#CFEF32", borderRadius: 8, padding: "6px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Aggiungi</button>
          </div>
        ) : lifts.map(l => {
          if (l.val === 0) return null;
          const c = l.cls;
          const toNext = c.next ? c.next - l.val : 0;
          const isClose = c.next && toNext > 0 && toNext < 10;
          return (
            <div key={l.key} style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 5 }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: LIFT_COLORS[l.key] }}>{l.label}</span>
                <span style={{ fontSize: 12, color: c.color, fontWeight: 700 }}>{c.label} · {l.val} kg</span>
              </div>
              <LevelBar pct={c.pct} color={c.color} />
              {c.next ? (
                <div style={{ fontSize: 12.5, color: isClose ? "#CFEF32" : "#666", marginTop: 3, fontWeight: isClose ? 700 : 400 }}>
                  {LEVEL_LABELS[Math.min(c.idx + 1, 3)]} tra {toNext} kg{isClose ? " · ci sei quasi" : ""}
                </div>
              ) : (
                <div style={{ fontSize: 12.5, color: "#CFEF32", marginTop: 3, fontWeight: 700 }}>Livello massimo raggiunto</div>
              )}
            </div>
          );
        })}

        <details style={{ marginTop: 8 }}>
          <summary style={{ fontSize: 12, color: "#555", cursor: "pointer", listStyle: "none" }}>Modifica profilo</summary>
          <div style={{ marginTop: 10 }}>
            <label style={{ fontSize: 12, color: "#A1A1AA", display: "block", marginBottom: 4 }}>NOME</label>
            <input type="text" maxLength={30} value={profile?.name || ""} placeholder="Il tuo nome"
              onChange={e => setProfile(p => ({ ...p, name: e.target.value }))}
              style={{ width: "100%", background: "#242428", border: "1px solid #3A3A40", borderRadius: 8, color: "#fff", fontSize: 14, padding: "8px 10px", fontFamily: "inherit", boxSizing: "border-box" }} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginTop: 10 }}>
            <div>
              <label style={{ fontSize: 12, color: "#A1A1AA", display: "block", marginBottom: 4 }}>SESSO</label>
              <select value={profile?.sex || "M"} onChange={e => setProfile(p => ({ ...p, sex: e.target.value }))}
                style={{ width: "100%", background: "#242428", border: "1px solid #3A3A40", borderRadius: 8, color: "#fff", fontSize: 14, padding: "8px 10px", fontFamily: "inherit", boxSizing: "border-box" }}>
                <option value="M">M</option><option value="F">F</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, color: "#A1A1AA", display: "block", marginBottom: 4 }}>ETÀ</label>
              <input type="number" min={10} max={90} value={profile?.age || ""} onChange={e => { const v = Number(e.target.value); setProfile(p => ({ ...p, age: v > 0 ? v : p.age })); }}
                style={{ width: "100%", background: "#242428", border: "1px solid #3A3A40", borderRadius: 8, color: "#fff", fontSize: 14, padding: "8px 10px", fontFamily: "inherit", boxSizing: "border-box" }} />
            </div>
            <div>
              <label style={{ fontSize: 12, color: "#A1A1AA", display: "block", marginBottom: 4 }}>PESO</label>
              <input type="number" min={20} max={200} step={0.5} value={profile?.weight || ""} onChange={e => { const v = Number(e.target.value); setProfile(p => ({ ...p, weight: v > 0 ? v : p.weight })); }}
                style={{ width: "100%", background: "#242428", border: "1px solid #3A3A40", borderRadius: 8, color: "#fff", fontSize: 14, padding: "8px 10px", fontFamily: "inherit", boxSizing: "border-box" }} />
            </div>
          </div>
        </details>
      </div>

      {/* Solo la crescita: gli esercizi fermi sono in Ipertrofia, dove la stessa
          lista dice anche da quante settimane e con quale carico. Era lo stesso
          calcolo disegnato due volte. */}
      {trend.growing.length > 0 && (
        <div style={CARD}>
          <div style={{ fontSize: 17, fontWeight: 650, color: "#3FB950", letterSpacing: "-0.015em", marginBottom: 10, display: "flex", alignItems: "center", gap: 5 }}>
            <IconTrendUp size={12} color="#3FB950" /> In crescita
          </div>
          {trend.growing.map(g => (
            <div key={g.nome} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid #1C1C1F" }}>
              <span style={{ fontSize: 13, color: "#ddd" }}>{g.nome}</span>
              <span style={{ fontSize: 12.5, color: "#3FB950", fontWeight: 700, ...tabularNums }}>+{g.growthPct}%</span>
            </div>
          ))}
        </div>
      )}

      {/* Storico per esercizio — tappabile con mini sparkline */}
      {/* Progressione dei massimali sul periodo disponibile (fino a 90 giorni) */}
      {progForza.totale.prima > 0 && progForza.giorni >= 14 && (
        <div style={CARD}>
          <TitoloCard termine="Epley" testo="Progressione" nota={`${progForza.giorni} giorni`} />
          {[["squat", "Squat"], ["bench", "Panca"], ["dead", "Stacco"]].map(([k, label]) => {
            const a = progForza.perAlzata[k];
            if (!a.confrontabile) return null;
            return <RigaConfronto key={k} label={label} prima={a.prima} ora={a.ora} unita=" kg"
              variazione={a.variazione} />;
          })}
          {progForza.totale.alzate > 1 && (
            <RigaConfronto label="Totale" prima={progForza.totale.prima} ora={progForza.totale.ora} unita=" kg"
              variazione={progForza.totale.variazione} />
          )}
        </div>
      )}

      {/* Equilibrio fra le alzate */}
      {equilibrio.length > 0 && (
        <div style={CARD}>
          <TitoloCard termine="Equilibrio fra le alzate" testo="Equilibrio fra le alzate" />
          {equilibrio.map(r => (
            <div key={r.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 0", borderBottom: "1px solid #1C1C1F" }}>
              <span style={{ fontSize: 12.5, color: "#ddd", flex: 1 }}>{r.label}</span>
              <span style={{ fontSize: 11.5, color: "#5f5e5a", ...tabularNums }}>atteso {r.atteso.toFixed(2)}</span>
              <span style={{ fontSize: 13.5, fontWeight: 800, color: "#e8e8e8", ...tabularNums, minWidth: 38, textAlign: "right" }}>{r.valore.toFixed(2)}</span>
              <span style={{ fontSize: 12, fontWeight: 700, color: r.stato.colore, minWidth: 76, textAlign: "right" }}>{r.stato.label}</span>
            </div>
          ))}
        </div>
      )}

      </>)}

      {/* ════════════════ IPERTROFIA ════════════════ */}
      {dashTab === "ipertrofia" && (<>

      <Verdetto {...(verdetto || {})} />

      {/* Serie settimanali per gruppo: la grandezza che governa la crescita */}
      <div style={CARD}>
        <TitoloCard termine="Serie allenanti" testo="Serie allenanti" nota="4 sett · escluso riscaldamento" />
        {blocchi.serie.ora === 0 ? (
          <EmptyHint>Nessuna serie registrata nelle ultime 4 settimane.</EmptyHint>
        ) : (
          gruppiOrdinati.map(([id, g]) => (
            <BarraGruppo key={id} label={GRUPPI_LABEL[id]} gruppo={g}
              stato={statoGruppo(g.serieSettimana)} frequenza={statoFrequenza(g.frequenza)}
              caricoMedio={confrontoCarico(id)} />
          ))
        )}
      </div>

      {/* Sovraccarico progressivo: il blocco di 4 settimane contro il precedente */}
      {(blocchi.serie.ora > 0 || blocchi.serie.prima > 0) && (
        <div style={CARD}>
          <TitoloCard testo="Ultime 4 settimane" nota="contro le 4 precedenti" />
          <RigaConfronto label="Serie totali" prima={blocchi.serie.prima} ora={blocchi.serie.ora}
            unita="" variazione={blocchi.serie.variazione} />
          <RigaConfronto label="Volume sollevato"
            prima={blocchi.volume.prima >= 1000 ? `${(blocchi.volume.prima / 1000).toFixed(1)}` : blocchi.volume.prima}
            ora={blocchi.volume.ora >= 1000 ? `${(blocchi.volume.ora / 1000).toFixed(1)}` : blocchi.volume.ora}
            unita={blocchi.volume.ora >= 1000 || blocchi.volume.prima >= 1000 ? " t" : " kg"}
            variazione={blocchi.volume.variazione} />
        </div>
      )}

      {/* Dove finiscono le serie: forza, ipertrofia o resistenza */}
      {fasceReps.totale > 0 && (
        <div style={CARD}>
          <TitoloCard termine="Fasce di ripetizioni" testo="Fasce di ripetizioni" nota={`${fasceReps.totale} serie · 28 giorni`} />
          <BarraComposta totale={fasceReps.totale} parti={[
            { id: "forza", label: "1–5", valore: fasceReps.forza, colore: "#CFEF32" },
            { id: "ipertrofia", label: "6–12", valore: fasceReps.ipertrofia, colore: "#D2A8FF" },
            { id: "resistenza", label: "13+", valore: fasceReps.resistenza, colore: "#58A6FF" },
          ]} />
        </div>
      )}

      {/* Media di sedute a settimana: la costanza nel tempo lungo, che il
          riepilogo settimanale in cima non puo' mostrare. I totali di sempre
          (allenamenti registrati, volume totale) sono usciti: crescono per
          definizione e non fanno cambiare niente. */}
      {cons.totalSessions > 0 && (
        <div style={CARD}>
          <TitoloCard testo="Sedute a settimana" nota="media · solo pesi" />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
            <MetricTile value={cons.perWeek30 || 0} label="ultimi 30g" valueColor={cons.perWeek30 >= 3 ? "#3FB950" : cons.perWeek30 > 0 ? "#F0883E" : "#555"} />
            <MetricTile value={cons.perWeek365 || 0} label="ultimo anno" />
            <MetricTile value={cons.perWeekAll || 0} label="da sempre" />
          </div>
        </div>
      )}

      </>)}

      {/* ════════════════ CORPO ════════════════ */}
      {dashTab === "corpo" && (<>

      {/* Traiettoria: peso e girovita insieme sulle ultime 12 settimane.
          L'analisi calorica di questi stessi numeri vive in Nutrizione, dove
          serve a decidere quanto mangiare: qui interessa solo la direzione. */}
      {(() => {
        const conDati = corpoSerie.peso.length >= 2 || corpoSerie.vita.length >= 2;
        return (
        <div style={CARD}>
          <TitoloCard testo={conDati ? "Come sta cambiando il corpo" : "Peso e girovita"}
            nota={conDati ? `${corpoSerie.settimane || 12} settimane` : null} />

          {corpoSerie.peso.length >= 2 && (
            <RigaMisura
              etichetta="Peso"
              valore={`${corpoSerie.peso[corpoSerie.peso.length - 1].kg} kg`}
              variazione={`${corpoSerie.deltaPeso > 0 ? "+" : ""}${corpoSerie.deltaPeso} kg${corpoSerie.trendPesoSett != null ? ` · ${corpoSerie.trendPesoSett > 0 ? "+" : ""}${corpoSerie.trendPesoSett}/sett` : ""}`}
              coloreVariazione={corpoSerie.deltaPeso > 0 ? "#58A6FF" : corpoSerie.deltaPeso < 0 ? "#F0883E" : "#5f5e5a"}
              valori={corpoSerie.peso.map(p => p.kg)}
              colore="#58A6FF"
              minRange={2}
              bordo={corpoSerie.vita.length >= 2}
            />
          )}

          {corpoSerie.vita.length >= 2 ? (
            <RigaMisura
              etichetta="Girovita"
              valore={`${corpoSerie.vita[corpoSerie.vita.length - 1].cm} cm`}
              variazione={`${corpoSerie.deltaVita > 0 ? "+" : ""}${corpoSerie.deltaVita} cm`}
              coloreVariazione={corpoSerie.deltaVita > 0 ? "#F0883E" : corpoSerie.deltaVita < 0 ? "#3FB950" : "#5f5e5a"}
              valori={corpoSerie.vita.map(p => p.cm)}
              colore="#D2A8FF"
              minRange={3}
            />
          ) : (
            <div style={{ fontSize: 11.5, color: "#71717A", lineHeight: 1.5, paddingTop: 8 }}>
              {corpoSerie.peso.length >= 2
                ? "Il girovita si misura da Nutrizione: con due misure si capisce se il peso sta salendo per i motivi giusti."
                : "Registra il peso 1–2 volte a settimana: dalla seconda pesata compare l'andamento. Il girovita si misura da Nutrizione."}
            </div>
          )}

          {/* Aggiornare il peso sta qui, accanto alla misura che aggiorna. */}
          <div style={{ marginTop: 12 }}>
            <BwInput onLog={kg => logBw(today, kg)} alreadyToday={!!bwLog?.[today]} />
          </div>

          {/* La lettura che conta: le due curve insieme */}
          {letturaCorpo && (
            <div style={{ marginTop: 12, padding: "10px 12px", borderRadius: 10,
              background: letturaCorpo.esito === "buono" ? "rgba(63,185,80,0.07)" : "rgba(240,136,62,0.07)",
              border: `1px solid ${letturaCorpo.esito === "buono" ? "rgba(63,185,80,0.3)" : "rgba(240,136,62,0.3)"}` }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: letturaCorpo.esito === "buono" ? "#3FB950" : "#F0883E" }}>
                {letturaCorpo.titolo}
              </div>
              <div style={{ fontSize: 11.5, color: "#bbb", lineHeight: 1.55, marginTop: 3 }}>{letturaCorpo.testo}</div>
            </div>
          )}

          {/* Composizione stimata: nessun dato in più da inserire, solo altezza e
              girovita che ci sono già. Il margine è dichiarato accanto al numero
              perché una stima presentata come misura sarebbe una bugia. */}
          {compos?.manca && (
            <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid #1C1C1F" }}>
              <TitoloCard termine="Composizione stimata" testo="Composizione stimata" nota="da altezza e girovita" />
              <div style={{ fontSize: 11.5, color: "#71717A", lineHeight: 1.55 }}>{compos.manca}</div>
            </div>
          )}

          {compos?.ora && (
            <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid #1C1C1F" }}>
              <TitoloCard termine="Composizione stimata" testo="Composizione stimata" nota="da altezza e girovita" />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                <MetricTile value={`${Math.round(compos.ora.percentuale)}%`} label={`grasso · ±${compos.ora.margine}`} />
                <MetricTile value={compos.ora.magraKg} unit="kg" label="massa magra" />
                <MetricTile value={compos.ora.ffmi} label="indice magra" />
              </div>
              {compos.ora.livelloFfmi && (
                <div style={{ fontSize: 12.5, color: "#71717A", marginTop: 6 }}>
                  Indice di massa magra {compos.ora.ffmi}: {compos.ora.livelloFfmi.label}.
                </div>
              )}

              {compos.variazione?.lettura && compos.variazione.lettura.id !== "fermo" && (
                <div style={{ marginTop: 10, padding: "10px 12px", borderRadius: 10,
                  background: compos.variazione.lettura.esito === "buono" ? "rgba(63,185,80,0.07)" : "rgba(240,136,62,0.07)",
                  border: `1px solid ${compos.variazione.lettura.esito === "buono" ? "rgba(63,185,80,0.3)" : "rgba(240,136,62,0.3)"}` }}>
                  <div style={{ fontSize: 11.5, color: "#bbb", lineHeight: 1.55 }}>{compos.variazione.lettura.testo}</div>
                  <div style={{ fontSize: 12, color: "#5f5e5a", marginTop: 5, ...tabularNums }}>
                    peso {compos.variazione.deltaPeso > 0 ? "+" : ""}{compos.variazione.deltaPeso} kg ·
                    grasso {compos.variazione.deltaGrasso > 0 ? "+" : ""}{compos.variazione.deltaGrasso} kg ·
                    magra {compos.variazione.deltaMagra > 0 ? "+" : ""}{compos.variazione.deltaMagra} kg
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        );
      })()}

      {/* Forza relativa: quanto sollevi rispetto a quanto pesi. */}
      <div style={CARD}>
        {relStrength && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10 }}>
              <span style={{ fontSize: 17, fontWeight: 650, color: ui.t1, letterSpacing: "-0.015em" }}>Forza relativa</span>
              <span style={{ fontSize: 12, color: "#5f5e5a" }}>÷ {relStrength.bwNow} kg</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
              {relStrength.lifts.map(l => (
                <div key={l.key} style={{ background: "#0A0A0B", borderRadius: 10, padding: "10px 4px", textAlign: "center" }}>
                  <div style={{ fontSize: 18, fontWeight: 900, color: l.mult > 0 ? l.color : "#444", ...tabularNums }}>
                    {l.mult > 0 ? `${l.mult}×` : "—"}
                  </div>
                  <div style={{ fontSize: 11.5, color: "#71717A", marginTop: 3 }}>
                    {l.label}{" "}
                    {l.trend === 1 ? <span style={{ color: "#3FB950" }}>▲</span>
                      : l.trend === -1 ? <span style={{ color: "#F0883E" }}>▼</span>
                      : <span style={{ color: "#5f5e5a" }}>▬</span>}
                  </div>
                </div>
              ))}
            </div>
            {relStrength.pts && (() => {
              const series = [
                { key: "squat", label: "Squat",  color: LIFT_COLORS.squat },
                { key: "bench", label: "Panca",  color: LIFT_COLORS.bench },
                { key: "dead",  label: "Stacco", color: LIFT_COLORS.dead },
              ].filter(s => relStrength.pts.filter(p => p[s.key] > 0).length >= 2);
              if (series.length === 0) return null;
              const vals = relStrength.pts.flatMap(p => series.map(s => p[s.key]).filter(v => v > 0));
              const min = Math.min(...vals), max = Math.max(...vals);
              const range = max - min || 0.1;
              const W = 260, H = 70, padT = 6, padB = 6;
              const x = i => (i / (relStrength.pts.length - 1)) * W;
              const y = v => H - padB - ((v - min) / range) * (H - padT - padB);
              return (
                <>
                  <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block", marginTop: 12 }} preserveAspectRatio="none">
                    {series.map(s => {
                      const pts = relStrength.pts
                        .map((p, i) => (p[s.key] > 0 ? `${x(i).toFixed(1)},${y(p[s.key]).toFixed(1)}` : null))
                        .filter(Boolean).join(" ");
                      return <polyline key={s.key} points={pts} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />;
                    })}
                  </svg>
                  <div style={{ display: "flex", gap: 12, marginTop: 6, fontSize: 11.5, color: "#71717A" }}>
                    {series.map(s => <span key={s.key}><span style={{ color: s.color }}>●</span> {s.label}</span>)}
                    <span style={{ marginLeft: "auto", color: "#5f5e5a" }}>90 giorni</span>
                  </div>
                </>
              );
            })()}
          </>
        )}
      </div>

      {/* Peso corporeo vs forza relativa — grafico dual-axis */}
      {bwVsStr && bwVsStr.strengthPoints.length >= 2 && (() => {
        const { bwPoints, strengthPoints } = bwVsStr;
        const allDates = [...new Set([...bwPoints.map(p => p.date), ...strengthPoints.map(p => p.date)])].sort();
        if (allDates.length < 2) return null;
        const W = 280, H = 90, padT = 8, padB = 14, padL = 28, padR = 28;
        const chartW = W - padL - padR, chartH = H - padT - padB;
        const xOf = d => padL + ((allDates.indexOf(d)) / (allDates.length - 1)) * chartW;

        const bwVals = bwPoints.map(p => p.kg);
        const bwMin = Math.min(...bwVals) - 1, bwMax = Math.max(...bwVals) + 1;
        const bwRange = bwMax - bwMin || 1;
        const bwY = v => padT + chartH - ((v - bwMin) / bwRange) * chartH;

        const strVals = strengthPoints.map(p => p.total);
        const strMin = Math.min(...strVals) - 0.1, strMax = Math.max(...strVals) + 0.1;
        const strRange = strMax - strMin || 0.1;
        const strY = v => padT + chartH - ((v - strMin) / strRange) * chartH;

        const bwPath = bwPoints.map((p, i) => `${i === 0 ? "M" : "L"}${xOf(p.date).toFixed(1)},${bwY(p.kg).toFixed(1)}`).join(" ");
        const strPath = strengthPoints.map((p, i) => `${i === 0 ? "M" : "L"}${xOf(p.date).toFixed(1)},${strY(p.total).toFixed(1)}`).join(" ");

        return (
          <div style={CARD}>
            <div style={{ fontSize: 17, fontWeight: 650, color: ui.t1, letterSpacing: "-0.015em", marginBottom: 10 }}>
              Peso corporeo vs forza relativa
            </div>
            <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block" }} preserveAspectRatio="none">
              <text x={padL - 2} y={padT + 4} textAnchor="end" fill="#58A6FF" fontSize="7" fontWeight="700">{Math.round(bwMax)}</text>
              <text x={padL - 2} y={H - padB + 2} textAnchor="end" fill="#58A6FF" fontSize="7" fontWeight="700">{Math.round(bwMin)}</text>
              <text x={W - padR + 2} y={padT + 4} textAnchor="start" fill="#CFEF32" fontSize="7" fontWeight="700">{strMax.toFixed(1)}×</text>
              <text x={W - padR + 2} y={H - padB + 2} textAnchor="start" fill="#CFEF32" fontSize="7" fontWeight="700">{strMin.toFixed(1)}×</text>
              <path d={bwPath} fill="none" stroke="#58A6FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d={strPath} fill="none" stroke="#CFEF32" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div style={{ display: "flex", gap: 14, marginTop: 6, fontSize: 11.5, color: "#71717A" }}>
              <span><span style={{ color: "#58A6FF" }}>●</span> Peso (kg)</span>
              <span><span style={{ color: "#CFEF32" }}>●</span> Forza rel. (tot/BW)</span>
              <span style={{ marginLeft: "auto", color: "#5f5e5a" }}>6 mesi</span>
            </div>
          </div>
        );
      })()}

      </>)}

      {/* ════════════════ ATTIVITÀ ════════════════ */}
      {dashTab === "cardio" && (<>

      <Verdetto
        principale={
          cardio28.sessioni === 0
            ? "Nessuna attività aerobica nelle ultime 4 settimane."
            : cardio28.equivalentiSettimana > 0
              ? `${statoCardio.label.charAt(0).toUpperCase()}${statoCardio.label.slice(1)}: ${cardio28.equivalentiSettimana} minuti equivalenti a settimana.`
              : `${cardio28.minutiSettimana} minuti a settimana, ma nessuno conta per la soglia.`
        }
        secondaria={
          cardio28.sessioni === 0 ? null
            : cardio28.equivalentiSettimana > 0 ? mixIntensita.commento
              : "La soglia conta il lavoro moderato e intenso: segna l'intensità quando registri l'attività."
        }
      />

      {/* Volume settimanale contro le raccomandazioni OMS */}
      <div style={CARD}>
        <TitoloCard termine="Minuti equivalenti" testo="Attività aerobica a settimana" />
        <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
          <span style={{ fontFamily: font.displayFamily, fontSize: 42, fontWeight: 600, color: statoCardio.colore, ...tabularNums, lineHeight: 1 }}>
            {cardio28.equivalentiSettimana}
          </span>
          <span style={{ fontSize: 12, color: "#71717A" }}>min equivalenti · minimo {LINEE_GUIDA.moderatiMin}</span>
        </div>
        <div style={{ height: 6, background: "#1A1A1E", borderRadius: 3, overflow: "hidden", marginTop: 12 }}>
          <div style={{ width: `${statoCardio.pct}%`, height: "100%", background: statoCardio.colore, borderRadius: 3 }} />
        </div>
        <div style={{ fontSize: 11.5, color: statoCardio.colore, marginTop: 6 }}>{statoCardio.label}</div>
        {/* Numeri descrittivi: restano neutri. Verde, ambra e rosso in questa
            schermata vogliono dire soltanto "come stai andando". */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginTop: 14 }}>
          <MetricTile value={cardio28.sessioni} label={cardio28.sessioni === 1 ? "sessione" : "sessioni"} />
          <MetricTile value={cardio28.minutiSettimana} unit="min" label="tempo/sett" />
          <MetricTile value={cardio28.km} unit="km" label="distanza" />
        </div>
      </div>

      {/* Carico degli ultimi 7 giorni contro la media delle 4 settimane */}
      {(caricoCardio.rapporto != null || caricoPesi.rapporto != null) && (
        <div style={CARD}>
          <TitoloCard termine="Carico acuto/cronico" testo="Ultimi 7 giorni / media 4 settimane" />
          {[["Aerobica", caricoCardio, "min"], ["Pesi", caricoPesi, "kg"]].map(([label, c]) => (
            c.rapporto == null ? null : (
              <div key={label} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderBottom: "1px solid #1C1C1F" }}>
                <span style={{ fontSize: 13, color: "#ddd", width: 66, flexShrink: 0 }}>{label}</span>
                <span style={{ fontFamily: font.displayFamily, fontSize: 22, fontWeight: 600, color: c.stato.colore, ...tabularNums, minWidth: 44 }}>
                  {c.rapporto.toFixed(2).replace(".", ",")}
                </span>
                <span style={{ fontSize: 12.5, color: c.stato.colore, lineHeight: 1.4, flex: 1 }}>{c.stato.label}</span>
              </div>
            )
          ))}
        </div>
      )}

      {/* Come è distribuito lo sforzo */}
      {mixIntensita.totale > 0 && (
        <div style={CARD}>
          <TitoloCard testo="Distribuzione dell'intensità" nota="4 settimane" />
          <BarraComposta totale={mixIntensita.totale} parti={[
            { id: "facile", label: "Facile", valore: cardio28.perIntensita.facile, colore: "#3FB950" },
            { id: "moderata", label: "Moderata", valore: cardio28.perIntensita.moderata, colore: "#CFEF32" },
            { id: "intensa", label: "Intensa", valore: cardio28.perIntensita.intensa, colore: "#F85149" },
          ]} />
          {mixIntensita.commento && (
            <div style={{ fontSize: 11.5, color: "#A1A1AA", marginTop: 10 }}>{mixIntensita.commento}</div>
          )}
        </div>
      )}

      {/* Minuti per settimana, ultime 8 */}
      {cardioSett.some(s => s.minuti > 0) && (
        <div style={CARD}>
          <div style={{ fontSize: 17, fontWeight: 650, color: ui.t1, letterSpacing: "-0.015em", marginBottom: 12 }}>
            Minuti per settimana
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 5, height: 70 }}>
            {(() => {
              const max = Math.max(...cardioSett.map(s => s.minuti), 1);
              return cardioSett.map((s, i) => (
                <div key={s.fine} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                  <div style={{ width: "100%", height: `${Math.max(2, (s.minuti / max) * 56)}px`, background: i === cardioSett.length - 1 ? "#F0883E" : "#F0883E66", borderRadius: 3 }} />
                  <span style={{ fontSize: 11.5, color: "#5f5e5a", ...tabularNums }}>{s.minuti || ""}</span>
                </div>
              ));
            })()}
          </div>
        </div>
      )}

      {/* Per tipo di attività */}
      {Object.keys(cardio28.perTipo).length > 0 && (
        <div style={CARD}>
          <div style={{ fontSize: 17, fontWeight: 650, color: ui.t1, letterSpacing: "-0.015em", marginBottom: 10 }}>
            Per attività · ultime 4 settimane
          </div>
          {Object.entries(cardio28.perTipo).sort((a, b) => b[1].minuti - a[1].minuti).map(([id, t]) => (
            <div key={id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: "1px solid #1C1C1F" }}>
              <span style={{ fontSize: 13, color: "#ddd" }}>{t.label}</span>
              <span style={{ fontSize: 12, color: "#5f5e5a", ...tabularNums }}>
                {t.sessioni}× · {t.minuti} min{t.km > 0 ? ` · ${t.km} km` : ""}
              </span>
            </div>
          ))}
        </div>
      )}


      {/* Corsa — passo, livello, trend velocità, proiezioni (Aerobica + CBI) */}
      {running && (
        <div style={CARD}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12 }}>
            <span style={{ fontSize: 17, fontWeight: 650, color: "#58A6FF", letterSpacing: "-0.015em" }}>Corsa</span>
            <span style={{ fontSize: 12.5, fontWeight: 800, color: running.level.colore, border: `1px solid ${running.level.colore}`, borderRadius: 6, padding: "2px 8px" }}>{running.level.label}</span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 14 }}>
            <MetricTile value={running.totalKm} unit="km" label="totali" valueColor="#58A6FF" />
            <MetricTile value={fmtPace(running.bestPace)} label="miglior passo" valueColor="#58A6FF" />
            <MetricTile value={running.count} label={running.count === 1 ? "corsa" : "corse"} valueColor="#58A6FF" />
          </div>

          {running.speedSeries.length >= 2 && (
            <div style={{ marginBottom: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: ui.t3, marginBottom: 5 }}>
                <span>Trend velocità</span><span>{fmtPace(running.recentPace)} /km ultima</span>
              </div>
              <Sparkline values={running.speedSeries} color="#58A6FF" height={40} />
            </div>
          )}

          <div style={{ fontSize: 13.5, fontWeight: 600, color: "#71717A", letterSpacing: "-0.01em", marginBottom: 4 }}>
            Proiezioni di gara <span style={{ color: "#5f5e5a", fontWeight: 400, textTransform: "none", letterSpacing: 0 }}>· dalla miglior prova</span>
          </div>
          <div style={{ background: "#101418", borderRadius: 8, overflow: "hidden" }}>
            {running.projections.map((p, i) => (
              <div key={p.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 12px", borderBottom: i < running.projections.length - 1 ? "1px solid #1a2026" : "none" }}>
                <span style={{ fontSize: 12.5, color: "#ddd" }}>{p.label}</span>
                <span style={{ fontSize: 13.5, fontWeight: 800, color: "#eee", ...tabularNums }}>{fmtClock(p.sec)}</span>
              </div>
            ))}
          </div>
          <div style={{ fontSize: 12, color: "#5f5e5a", lineHeight: 1.5, marginTop: 8 }}>
            Stima teorica (formula di Riegel) sulla tua prova più veloce.
          </div>
        </div>
      )}

      {/* Condizionamento HIC / SE */}
      {(condStats.hic.sessioni > 0 || condStats.se.sessioni > 0) && (
        <div style={CARD}>
          <div style={{ fontSize: 17, fontWeight: 650, color: ui.t1, letterSpacing: "-0.015em", marginBottom: 12 }}>Condizionamento</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            {/* HIC */}
            <div style={{ background: "#0A0A0B", borderRadius: 10, padding: 12 }}>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: sectionColor.hic, letterSpacing: "-0.01em", marginBottom: 8 }}>HIC</div>
              <div style={{ fontSize: 24, fontWeight: 900, color: sectionColor.hic, ...tabularNums, lineHeight: 1 }}>{condStats.hic.sessioni}</div>
              <div style={{ fontSize: 12.5, color: "#71717A", marginTop: 3 }}>sessioni</div>
              {Object.keys(condStats.hic.perCategoria).length > 0 && (
                <div style={{ marginTop: 8, borderTop: `1px solid ${color.divider}`, paddingTop: 6 }}>
                  {Object.entries(condStats.hic.perCategoria).sort((a, b) => b[1] - a[1]).map(([cat, n]) => (
                    <div key={cat} style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, color: "#999", padding: "2px 0" }}>
                      <span>{cat}</span><span style={{ fontWeight: 700, color: "#ccc", ...tabularNums }}>{n}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {/* SE */}
            <div style={{ background: "#0A0A0B", borderRadius: 10, padding: 12 }}>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: sectionColor.se, letterSpacing: "-0.01em", marginBottom: 8 }}>SE</div>
              <div style={{ fontSize: 24, fontWeight: 900, color: sectionColor.se, ...tabularNums, lineHeight: 1 }}>{condStats.se.sessioni}</div>
              <div style={{ fontSize: 12.5, color: "#71717A", marginTop: 3 }}>sessioni</div>
              {condStats.se.circuiti > 0 && (
                <div style={{ marginTop: 8, borderTop: `1px solid ${color.divider}`, paddingTop: 6 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, color: "#999", padding: "2px 0" }}>
                    <span>Circuiti</span><span style={{ fontWeight: 700, color: "#ccc", ...tabularNums }}>{condStats.se.circuiti}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}


      </>)}

      {/* Ritorno al diario: senza la barra in alto questa è l'unica via d'uscita
          oltre al gesto indietro del telefono. Le altre viste ce l'hanno già. */}
      <button onClick={() => setView("calendar")}
        style={{ marginTop: 8, background: "none", border: "none", color: "#71717A", fontSize: 13, cursor: "pointer", fontFamily: "inherit", padding: "8px 0" }}>
        ← Torna al diario
      </button>

    </div>
  );
}
