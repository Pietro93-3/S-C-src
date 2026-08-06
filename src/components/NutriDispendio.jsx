// ─── DISPENDIO ────────────────────────────────────────────────────────────────
// Il dispendio energetico reale, stimato da peso e calorie registrate.
//
// SCELTE GRAFICHE, e perché. La prima versione di questa scheda era un cruscotto
// tecnico: etichette da 10 px maiuscole, lime su ogni numero, bordi netti,
// quattro dati per riga. Leggibile, ma sembrava uno strumento di diagnostica.
//
//  1. Un solo numero protagonista, in bianco; tutto il resto scende di un
//     gradino. Se tre numeri gridano insieme, nessuno viene letto.
//  2. L'accento è raro. Il lime resta la firma dell'app, ma qui marca solo la
//     linea di tendenza e il target proposto — cioè le due cose su cui si
//     decide. Un accento ovunque non è un accento, è un colore di sfondo.
//  3. Card piatte senza bordo, raggio 24: le stesse del resto di Nutrizione.
//     Prima questa scheda aveva un suo stile (bordo, raggio 18, gradiente) e
//     dentro la stessa schermata convivevano due tipi di card.
//  4. Il grafico è il protagonista, non una miniatura. 180 px, riempimento
//     sfumato sotto la linea, punto finale in evidenza.
//  5. Le etichette sono in tondo, non maiuscolo. Il maiuscoletto spaziato dice
//     "pannello di controllo"; il tondo dice "prodotto".
import { useMemo, useState } from "react";
import { stimaAdattiva, suggerimentoCalorie, proiezionePeso } from "../lib/tdeeAdattivo.js";
import { fabbisognoReale, r0, r1 } from "../lib/nutrizione.js";
import { ui, radiusUi, spaceUi, typeUi } from "../lib/tokens.js";

const LIME = ui.accent, BLU = ui.blue, VERDE = ui.green, ARANCIO = ui.orange, ROSSO = ui.red;
const T1 = ui.t1, T2 = ui.t2, T3 = ui.t3;

// Stessa superficie del resto di Nutrizione: card piatta senza bordo, raggio 24.
// La versione precedente aveva bordo e raggio 18, e dentro la stessa schermata
// convivevano due stili di card — la cosa che si nota per prima.
const superficie = {
  background: ui.card,
  borderRadius: radiusUi.card,
  padding: spaceUi.card,
  marginBottom: spaceUi.gap,
};

const etichetta = { ...typeUi.section, color: T1 };
const num = { fontFamily: "var(--font-display)", fontVariantNumeric: "tabular-nums" };

const COL_REGIME = { definizione: BLU, massa: ARANCIO, mantenimento: VERDE };
const NOME_REGIME = { definizione: "Definizione", massa: "Massa", mantenimento: "Mantenimento" };

// ─── Pastiglia di variazione ──────────────────────────────────────────────────
// Il colore da solo non basta: la freccia porta il significato anche per chi non
// distingue blu e arancio.
function Pastiglia({ valore, unita }) {
  const su = valore > 0;
  const neutro = Math.abs(valore) < 0.05;
  // Freddo quando scende, caldo quando sale. Nessun giudizio di merito: un calo
  // non e' "buono" in assoluto, dipende dalla fase — che e' scritta accanto.
  const col = neutro ? T2 : (su ? ARANCIO : BLU);
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      background: `${col}1A`, color: col, borderRadius: 999,
      padding: "4px 10px", fontSize: 12.5, fontWeight: 700,
      fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap",
    }}>
      {!neutro && <span style={{ fontSize: 11.5 }}>{su ? "▲" : "▼"}</span>}
      {su ? "+" : ""}{r1(valore)} {unita}
    </span>
  );
}

// ─── Barra di confidenza ──────────────────────────────────────────────────────
function Confidenza({ valore }) {
  const col = valore >= 65 ? VERDE : valore >= 40 ? ARANCIO : ROSSO;
  const testo = valore >= 65 ? "buona" : valore >= 40 ? "discreta" : "bassa";
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 7 }}>
        <span style={{ fontSize: 12.5, color: T3 }}>Confidenza della stima</span>
        <span style={{ fontSize: 12.5, color: col, fontWeight: 600 }}>{valore}% · {testo}</span>
      </div>
      {/* traccia incassata: l'ombra interna la fa sembrare scavata, non disegnata */}
      <div style={{ height: 6, background: ui.inset, borderRadius: 999, overflow: "hidden", boxShadow: "inset 0 1px 2px rgba(0,0,0,0.6)" }}>
        <div style={{
          width: `${valore}%`, height: "100%", borderRadius: 999,
          background: `linear-gradient(90deg, ${col}99, ${col})`,
          transition: "width .5s cubic-bezier(.2,0,0,1)",
        }} />
      </div>
    </div>
  );
}

// ─── Selettore di periodo ─────────────────────────────────────────────────────
export function Periodo({ valore, onChange, opzioni }) {
  return (
    <div style={{ display: "flex", gap: 2, background: ui.inset, borderRadius: 999, padding: 3 }}>
      {opzioni.map(([v, label]) => {
        const sel = valore === v;
        return (
          <button key={v} onClick={() => onChange(v)}
            style={{
              border: "none", cursor: "pointer", fontFamily: "inherit",
              background: sel ? ui.card2 : "transparent",
              color: sel ? T1 : T3, fontWeight: sel ? 700 : 500,
              fontSize: 11.5, padding: "5px 11px", borderRadius: 999,
              boxShadow: sel ? "0 1px 2px rgba(0,0,0,0.4)" : "none",
              transition: "background 160ms ease-out, color 160ms ease-out",
            }}>
            {label}
          </button>
        );
      })}
    </div>
  );
}

// ─── Grafico ──────────────────────────────────────────────────────────────────
// Punti grezzi tenui, linea di tendenza piena, riempimento sfumato sotto.
// I punti non si nascondono mai: mostrarli è ciò che rende credibile la linea.
function Grafico({ serie }) {
  if (serie.length < 3) return null;

  const W = 320, H = 180, padT = 14, padB = 22, padR = 34;
  const grezzi = serie.filter(p => p.pesoGrezzo != null);

  // Le pesate rifiutate non entrano nella scala: un errore da +9 kg dilaterebbe
  // l'asse e schiaccerebbe i dati veri in una riga. Restano disegnate al bordo.
  const valori = [
    ...grezzi.filter(p => !p.rifiutata).map(p => p.pesoGrezzo),
    ...serie.map(p => p.pesoTrend),
  ];
  const min = Math.min(...valori), max = Math.max(...valori);
  const span = Math.max(0.8, max - min);
  const lo = min - span * 0.18, hi = max + span * 0.18;

  const x = i => (i / Math.max(1, serie.length - 1)) * (W - padR);
  const yRaw = kg => padT + (1 - (kg - lo) / (hi - lo)) * (H - padT - padB);
  const y = kg => Math.max(padT, Math.min(H - padB, yRaw(kg)));

  const dTrend = serie.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${yRaw(p.pesoTrend).toFixed(1)}`).join(" ");
  const dArea = `${dTrend} L${x(serie.length - 1).toFixed(1)},${H - padB} L0,${H - padB} Z`;

  const ultimo = serie[serie.length - 1];
  const primo = serie[0];
  const tickKg = [hi - span * 0.18, (lo + hi) / 2, lo + span * 0.18];

  return (
    <div style={{ marginTop: 14 }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} style={{ display: "block", overflow: "visible" }}
        role="img" aria-label={`Peso da ${r1(primo.pesoTrend)} a ${r1(ultimo.pesoTrend)} chili in ${serie.length} giorni`}>
        <defs>
          <linearGradient id="areaPeso" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={LIME} stopOpacity="0.22" />
            <stop offset="100%" stopColor={LIME} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* griglia continua e quasi invisibile: una tacca sopra il fondo */}
        {tickKg.map((kg, i) => (
          <g key={i}>
            <line x1="0" y1={yRaw(kg)} x2={W - padR} y2={yRaw(kg)} stroke="#232327" strokeWidth="1" />
            <text x={W - padR + 6} y={yRaw(kg) + 3.5} fontSize="10" fill={T3} style={{ fontVariantNumeric: "tabular-nums" }}>
              {r1(kg)}
            </text>
          </g>
        ))}

        <path d={dArea} fill="url(#areaPeso)" />

        {grezzi.map(p => {
          const i = serie.indexOf(p);
          return <circle key={p.key} cx={x(i)} cy={y(p.pesoGrezzo)} r={p.rifiutata ? 2.6 : 1.9}
            fill={p.rifiutata ? ROSSO : "#FFFFFF"} opacity={p.rifiutata ? 0.85 : 0.2} />;
        })}

        <path d={dTrend} fill="none" stroke={LIME} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />

        {/* punto finale: alone tenue + anello del colore della card, così stacca */}
        <circle cx={x(serie.length - 1)} cy={yRaw(ultimo.pesoTrend)} r="9" fill={LIME} opacity="0.16" />
        <circle cx={x(serie.length - 1)} cy={yRaw(ultimo.pesoTrend)} r="4.2" fill={LIME} stroke="#151517" strokeWidth="2.5" />
      </svg>

      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: T3, marginTop: 8, paddingRight: 34 }}>
        <span>{serie.length} giorni fa</span>
        <span>oggi</span>
      </div>
    </div>
  );
}

// ─── Dato secondario ──────────────────────────────────────────────────────────
function Dato({ label, valore, unita, colore = T1, nota }) {
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 12, color: T3, marginBottom: 5 }}>{label}</div>
      <div style={{ ...num, fontSize: 22, color: colore, lineHeight: 1.1 }}>
        {valore}
        {unita && <span style={{ fontSize: 11.5, color: T3, marginLeft: 3, fontFamily: "inherit" }}>{unita}</span>}
      </div>
      {nota && <div style={{ fontSize: 11, color: T3, marginTop: 4, lineHeight: 1.4 }}>{nota}</div>}
    </div>
  );
}

// ─── Grafico del dispendio ────────────────────────────────────────────────────
// Banda del margine come rettangolo pieno, linea con marcatori quadrati, scala
// a destra. La banda non è decorativa: il dispendio è una stima, e disegnarlo
// come una linea sola farebbe credere a una precisione che non c'è.
function GraficoDispendio({ serie, sd }) {
  if (!serie.length) return null;
  const W = 320, H = 168, padT = 10, padB = 22, padR = 42;

  const valori = serie.map(p => p.tdee);
  const minV = Math.min(...valori), maxV = Math.max(...valori);
  const margine = Math.max(sd * 0.9, 20);
  const lo = minV - margine, hi = maxV + margine;
  const span = Math.max(1, hi - lo);

  const x = i => (i / Math.max(1, serie.length - 1)) * (W - padR);
  const y = v => padT + (1 - (v - lo) / span) * (H - padT - padB);

  const d = serie.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.tdee).toFixed(1)}`).join(" ");
  const tick = [hi, (hi + lo) / 2, lo];
  const passo = Math.max(1, Math.floor(serie.length / 7));
  const giornoIt = k => new Date(k + "T00:00:00").toLocaleDateString("it-IT", { weekday: "short" });

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} style={{ display: "block", overflow: "visible" }}
      role="img" aria-label={`Dispendio da ${r0(valori[0])} a ${r0(valori[valori.length - 1])} kcal`}>
      {tick.map((v, i) => (
        <g key={i}>
          <line x1="0" y1={y(v)} x2={W - padR} y2={y(v)} stroke="#232327" strokeWidth="1"
            strokeDasharray={i === 1 ? "3 3" : undefined} />
          <text x={W - padR + 7} y={y(v) + 3.5} fontSize="10.5" fill={T3} style={{ fontVariantNumeric: "tabular-nums" }}>
            {r0(v)}
          </text>
        </g>
      ))}

      {/* banda del margine: dove la stima può stare */}
      <rect x={x(0)} y={y(maxV + margine * 0.55)} width={Math.max(1, x(serie.length - 1) - x(0))}
        height={Math.max(2, y(minV - margine * 0.55) - y(maxV + margine * 0.55))}
        fill={LIME} opacity="0.10" rx="4" />

      <path d={d} fill="none" stroke={LIME} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

      {serie.filter((_, i) => i % passo === 0 || i === serie.length - 1).map(p => {
        const i = serie.indexOf(p);
        return <rect key={p.key} x={x(i) - 2.6} y={y(p.tdee) - 2.6} width="5.2" height="5.2" rx="1"
          fill={LIME} stroke="#101114" strokeWidth="1.4" />;
      })}

      {serie.filter((_, i) => i % passo === 0).slice(0, 7).map(p => {
        const i = serie.indexOf(p);
        return (
          <text key={p.key} x={x(i)} y={H - 4} fontSize="10" fill={T3} textAnchor="middle">
            {giornoIt(p.key)}
          </text>
        );
      })}
    </svg>
  );
}

// ─── Vista ────────────────────────────────────────────────────────────────────

export function DispendioTab({ foodLog, bwLog, profile, todayKeyNow, obiettivoKcal, ritmoPctSett = 0, waistLog = {} }) {
  const oggiKey = todayKeyNow();
  const [periodo, setPeriodo] = useState(90);

  // La percentuale di grasso dà solo un punto di partenza a ρ: se non c'è la
  // circonferenza vita si parte da una stima per sesso, e il filtro la corregge
  // giorno per giorno.
  const percentualeGrasso = useMemo(() => {
    const chiavi = Object.keys(waistLog).filter(k => Number(waistLog[k]?.cm) > 0).sort();
    if (!chiavi.length || !profile?.heightCm) return null;
    const vita = Number(waistLog[chiavi[chiavi.length - 1]].cm);
    const costante = profile?.sex === "F" ? 76 : 64;
    const pct = costante - 20 * (Number(profile.heightCm) / vita);
    return pct > 3 && pct < 60 ? pct : null;
  }, [waistLog, profile]);

  const stima = useMemo(
    () => stimaAdattiva({ foodLog, bwLog, profile, oggiKey, percentualeGrasso }),
    [foodLog, bwLog, profile, oggiKey, percentualeGrasso]
  );

  const finestra = useMemo(
    () => fabbisognoReale({ foodLog, bwLog, oggiKey, finestra: 21 }),
    [foodLog, bwLog, oggiKey]
  );

  const suggerimento = useMemo(
    () => suggerimentoCalorie({ stima, targetAttuale: obiettivoKcal || 0, ritmoPctSett, profile }),
    [stima, obiettivoKcal, ritmoPctSett, profile]
  );

  const proiezione = useMemo(
    () => proiezionePeso({ stima, kcalTarget: obiettivoKcal || stima.tdee, giorni: 30 }),
    [stima, obiettivoKcal]
  );

  // Il periodo taglia solo la vista: la stima usa sempre tutta la storia.
  const serieVista = useMemo(() => {
    if (!stima.pronto) return [];
    return periodo === 0 ? stima.serie : stima.serie.slice(-periodo);
  }, [stima, periodo]);

  // ── Non pronto ──────────────────────────────────────────────────────────────
  if (!stima.pronto) {
    return (
      <div style={superficie}>
        <div style={{ ...etichetta, marginBottom: 10 }}>Dispendio reale</div>
        <div style={{ fontSize: 15, color: T1, lineHeight: 1.5, marginBottom: 12, fontWeight: 500 }}>
          {stima.motivo ? stima.motivo[0].toUpperCase() + stima.motivo.slice(1) + "." : "Dati insufficienti."}
        </div>
        <div style={{ fontSize: 13, color: T2, lineHeight: 1.6 }}>
          Servono il peso e i pasti registrati per qualche settimana. Fino ad
          allora vale la stima da formula
          {stima.prior ? <> — <b style={{ color: T1 }}>{stima.prior} kcal</b>, con un margine ampio</> : null}.
        </div>
        {(stima.giorni > 0 || stima.pesate > 0) && (
          <div style={{ display: "flex", gap: 16, marginTop: 18, paddingTop: 16, borderTop: "1px solid rgba(255,255,255,0.06)" }}>
            <Dato label="Storia" valore={stima.giorni} unita="gg" />
            <Dato label="Pesate" valore={stima.pesate} />
            <Dato label="Col diario" valore={stima.giorniKcal} unita="gg" />
          </div>
        )}
      </div>
    );
  }

  const scarto = finestra.pronto ? stima.tdee - finestra.kcalStimate : null;
  const opzioniPeriodo = [[30, "30g"], [90, "90g"], [0, "Tutto"]].filter(
    ([v]) => v === 0 || v <= stima.giorni + 15
  );


  // ── Periodo, media, differenza ──────────────────────────────────────────────
  const PERIODI = [[7, "1S"], [30, "1M"], [90, "3M"], [180, "6M"], [365, "1A"], [0, "Tutto"]];
  const periodiUtili = PERIODI.filter(([v]) => v === 0 || v <= stima.giorni + 30);
  const serie = serieVista.length ? serieVista : stima.serie;
  const media = Math.round(serie.reduce((s, p) => s + p.tdee, 0) / serie.length);
  const differenza = serie.length > 1 ? Math.round(serie[serie.length - 1].tdee - serie[0].tdee) : 0;
  const dataIt = k => new Date(k + "T00:00:00").toLocaleDateString("it-IT", { day: "numeric", month: "short" });

  // Variazioni su più orizzonti. "In attesa" quando la storia non basta: un
  // numero calcolato su tre giorni di dati non è una variazione, è rumore.
  const variazioni = [3, 7, 14, 30, 90].map(n => {
    if (stima.serie.length <= n) return { n, pronto: false };
    const a = stima.serie[stima.serie.length - 1 - n].tdee;
    const b = stima.serie[stima.serie.length - 1].tdee;
    return { n, pronto: true, delta: Math.round(b - a) };
  });

  // Lo stato dice se la stima si sta aggiornando o è ferma per mancanza di dati.
  const inAttesa = stima.confidenza < 35;
  const stato = inAttesa ? "In attesa" : stima.ultimoCambio ? "Riallineata" : "Attiva";
  const statoTesto = inAttesa
    ? "Servono almeno tre giorni di diario e una pesata a settimana perché la stima si aggiorni. Sotto quella soglia resta ferma invece di inseguire il rumore."
    : stima.ultimoCambio
      ? `Il ${stima.ultimoCambio} qualcosa è cambiato nell'andamento e la stima si è riallineata più in fretta del solito.`
      : "La stima si aggiorna ogni giorno con le pesate e il diario.";

  return (
    <>
      {/* ── Intestazione: media, differenza, intervallo ───────────────────── */}
      <div style={{ display: "flex", gap: 28, marginBottom: 6 }}>
        <div>
          <div style={{ ...typeUi.meta, color: T3 }}>Media</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 5, marginTop: 3 }}>
            <span style={{ fontSize: 30, fontWeight: 650, color: T1, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums" }}>{r0(media)}</span>
            <span style={{ ...typeUi.meta, color: T3 }}>kcal</span>
          </div>
        </div>
        <div>
          <div style={{ ...typeUi.meta, color: T3 }}>Differenza</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 5, marginTop: 3 }}>
            <span style={{ fontSize: 30, fontWeight: 650, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums",
              color: differenza === 0 ? T1 : differenza > 0 ? ARANCIO : BLU }}>
              {differenza > 0 ? "+" : ""}{differenza}
            </span>
            <span style={{ ...typeUi.meta, color: T3 }}>kcal</span>
          </div>
        </div>
      </div>
      <div style={{ ...typeUi.meta, color: T3, marginBottom: 18 }}>
        {dataIt(serie[0].key)} – {dataIt(serie[serie.length - 1].key)}
      </div>

      {/* ── Grafico del dispendio ─────────────────────────────────────────── */}
      <GraficoDispendio serie={serie} sd={stima.sd} />

      {/* ── Periodo ───────────────────────────────────────────────────────── */}
      <div style={{ display: "flex", justifyContent: "center", marginTop: 18, marginBottom: 14 }}>
        <Periodo valore={periodo} onChange={setPeriodo} opzioni={periodiUtili} />
      </div>

      {/* ── Legenda ───────────────────────────────────────────────────────── */}
      <div style={{ display: "flex", justifyContent: "center", gap: 18, flexWrap: "wrap",
        background: ui.card, borderRadius: radiusUi.tight, padding: "12px 14px", marginBottom: spaceUi.block }}>
        <span style={{ ...typeUi.meta, color: T2, display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 12, height: 8, borderRadius: 2, background: `${LIME}33` }} /> Margine
        </span>
        <span style={{ ...typeUi.meta, color: T2, display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 12, height: 2, background: LIME }} /> Dispendio
        </span>
        <span style={{ ...typeUi.meta, color: T2, display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 8, height: 8, borderRadius: 2, border: `1.5px solid ${T3}` }} /> {stato}
        </span>
      </div>

      {/* ── Dati e analisi ────────────────────────────────────────────────── */}
      <div style={{ fontSize: 19, fontWeight: 650, color: T1, letterSpacing: "-0.02em", marginBottom: 14 }}>
        Dati e analisi
      </div>

      <div style={{ background: ui.card, borderRadius: radiusUi.card, padding: spaceUi.card, marginBottom: spaceUi.gap }}>
        <div style={{ ...typeUi.section, color: T1, marginBottom: 14 }}>Variazioni del dispendio</div>
        {variazioni.map((v, i) => (
          <div key={v.n} style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 0",
            borderTop: i > 0 ? `1px solid ${ui.hairline}` : "none" }}>
            <span style={{ ...typeUi.meta, color: T3, width: 54, flexShrink: 0 }}>{v.n} giorni</span>
            <span style={{ flex: 1, height: 2, background: v.pronto ? LIME : "rgba(255,255,255,.10)", borderRadius: 999 }} />
            <span style={{ fontSize: 13.5, fontWeight: 550, color: v.pronto ? T1 : T3,
              fontVariantNumeric: "tabular-nums", width: 66, textAlign: "right" }}>
              {v.pronto ? `${v.delta > 0 ? "+" : ""}${v.delta} kcal` : "—"}
            </span>
            <span style={{ ...typeUi.meta, color: v.pronto ? (Math.abs(v.delta) < 30 ? T3 : v.delta > 0 ? ARANCIO : BLU) : T3,
              width: 74, textAlign: "right", flexShrink: 0 }}>
              {!v.pronto ? "in attesa" : Math.abs(v.delta) < 30 ? "stabile" : v.delta > 0 ? "in salita" : "in calo"}
            </span>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: spaceUi.gap }}>
        <div style={{ background: ui.card, borderRadius: radiusUi.card, padding: 18 }}>
          <div style={{ fontSize: 24, fontWeight: 650, color: T1, letterSpacing: "-0.025em", fontVariantNumeric: "tabular-nums" }}>
            {r0(stima.tdee)}
          </div>
          <div style={{ ...typeUi.meta, color: T3, marginTop: 2 }}>kcal</div>
          <div style={{ ...typeUi.section, color: T1, marginTop: 14, fontSize: 14.5 }}>Dispendio attuale</div>
          <div style={{ ...typeUi.meta, color: T3, marginTop: 6, lineHeight: 1.55 }}>
            La stima di oggi, con un margine di ± {stima.sd} kcal. Viene dal peso tendenziale e dalle calorie registrate.
          </div>
        </div>
        <div style={{ background: ui.card, borderRadius: radiusUi.card, padding: 18 }}>
          <div style={{ fontSize: 18, fontWeight: 650, color: inAttesa ? ARANCIO : VERDE, letterSpacing: "-0.02em" }}>
            {stato}
          </div>
          <div style={{ ...typeUi.meta, color: T3, marginTop: 2 }}>confidenza {stima.confidenza}%</div>
          <div style={{ ...typeUi.section, color: T1, marginTop: 14, fontSize: 14.5 }}>Stato della stima</div>
          <div style={{ ...typeUi.meta, color: T3, marginTop: 6, lineHeight: 1.55 }}>{statoTesto}</div>
        </div>
      </div>

      {/* ── Controprova ───────────────────────────────────────────────────── */}
      <div style={{ background: ui.card, borderRadius: radiusUi.card, padding: spaceUi.card, marginBottom: spaceUi.gap }}>
        <div style={{ ...typeUi.section, color: T1, marginBottom: 14 }}>Controprova</div>
        {finestra.pronto ? (
          <>
            <div style={{ display: "flex", gap: 20 }}>
              <Dato label="Metodo a finestra" valore={r0(finestra.kcalStimate)} unita="kcal" />
              <Dato label="Scarto" valore={(scarto > 0 ? "+" : "") + r0(scarto)} unita="kcal"
                colore={Math.abs(scarto) < 150 ? VERDE : ARANCIO} />
            </div>
            <div style={{ ...typeUi.meta, color: T2, lineHeight: 1.6, marginTop: 14 }}>
              {Math.abs(scarto) < 150
                ? "Due metodi diversi arrivano vicini: è un buon segno."
                : "I due metodi divergono. Di solito significa che il peso si è mosso per acqua, oppure che qualcosa è cambiato di recente e la media su 21 giorni deve ancora accorgersene."}
            </div>
          </>
        ) : (
          <div style={{ ...typeUi.meta, color: T2, lineHeight: 1.6 }}>{finestra.motivo || "Non ancora disponibile"}.</div>
        )}
      </div>

      {/* ── Storico giorno per giorno ─────────────────────────────────────── */}
      <div style={{ fontSize: 19, fontWeight: 650, color: T1, letterSpacing: "-0.02em", marginBottom: 14 }}>
        Giorno per giorno
      </div>
      <div style={{ background: ui.card, borderRadius: radiusUi.card, overflow: "hidden", marginBottom: spaceUi.gap }}>
        {[...serie].reverse().slice(0, 10).map((p, i) => (
          <div key={p.key} style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 18px",
            borderTop: i > 0 ? `1px solid ${ui.hairline}` : "none" }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 15, fontWeight: 550, color: T1, fontVariantNumeric: "tabular-nums" }}>
                {r0(p.tdee)} <span style={{ ...typeUi.meta, color: T3, fontWeight: 400 }}>kcal</span>
              </div>
              <div style={{ ...typeUi.meta, color: T3, marginTop: 2 }}>{dataIt(p.key)}</div>
            </div>
            <span style={{ ...typeUi.meta, color: p.rifiutata ? ROSSO : p.cambio ? ARANCIO : T3 }}>
              {p.rifiutata ? "pesata scartata" : p.cambio ? "riallineata" : `± ${p.sd}`}
            </span>
          </div>
        ))}
      </div>

      <div style={{ fontSize: 11, color: "#55555a", lineHeight: 1.65, padding: "4px 4px 12px" }}>
        La stima si basa su quanto registri. Se il diario è incompleto il numero
        è più basso del dispendio reale — ma resta utile per impostare
        l'obiettivo, perché anche l'obiettivo è nella stessa scala.
      </div>
    </>
  );
}
