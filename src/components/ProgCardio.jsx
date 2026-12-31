// ─── PROGRESSI · CARDIO ───────────────────────────────────────────────────────
// Ne faccio abbastanza? I minuti contro i 150 a settimana delle linee guida OMS.
import { useState, useMemo } from "react";
import { TermineTecnico } from "./Glossario.jsx";
import { Sparkline, BarreSettimane } from "./ProgressCharts.jsx";
import { GraficoLinea } from "./NutriGrafici.jsx";
import { BarreProve } from "./GraficiConfronto.jsx";
import { corseRipetute, circuitiRipetuti } from "../lib/blocco.js";
import { PaginaInterna, RigaPagina, Segmento, testo, titolo, virgola } from "./NutriBase.jsx";
import { riepilogoCardio, distribuzioneIntensita, minutiPerSettimana, kmPerSettimana, settimanaCardio, LINEE_GUIDA } from "../lib/statsCardio.js";
import { runningSummary, fmtPace, fmtClock } from "../lib/runningStats.js";
import { caricoAcutoCronico, minutiCardioPerGiorno, volumePerGiorno } from "../lib/caricoAcutoCronico.js";
import { conditioningStats } from "../lib/progressStats.js";
import { provePerBattiti } from "../lib/battiti.js";
import { PaginaBattiti } from "./Battiti.jsx";
import { Traguardi } from "./Traguardi.jsx";
import { CARDIO_INTENSITIES } from "../data/cardio.js";
import { giorniPrima, lunediDi } from "../lib/dateKeys.js";
import { ui } from "../lib/tokens.js";

const volte = n => `${n} ${n === 1 ? "volta" : "volte"}`;

function Riga({ label, centro, valore, colore }) {
  return (
    <div style={{ minHeight: 50, display: "flex", alignItems: "center", gap: 10, borderTop: `1px solid ${ui.hairline}`, fontSize: 15 }}>
      <span style={{ flex: 1, color: ui.t1 }}>{label}</span>
      {centro && <span style={{ fontSize: 15, color: ui.t2 }}>{centro}</span>}
      <span style={{ minWidth: 76, textAlign: "right", fontWeight: 600, color: colore || ui.t1, fontVariantNumeric: "tabular-nums" }}>{valore}</span>
    </div>
  );
}

const Scelta = ({ voci, valore, onChange, etichetta }) => (
  <div role="group" aria-label={etichetta} style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
    {voci.map(([id, l]) => <button key={id} onClick={() => onChange(id)} aria-pressed={id === valore} style={{ minHeight: 44, padding: "0 14px", border: "none", borderRadius: 12, background: id === valore ? "#1F2126" : "transparent", color: id === valore ? ui.t1 : ui.t2, fontSize: 15, fontWeight: id === valore ? 600 : 500, cursor: "pointer", fontFamily: "inherit" }}>{l}</button>)}
  </div>
);

// Il tempo sulla stessa distanza, una distanza alla volta
function StessaDistanza({ gruppi }) {
  const [i, setI] = useState(0);
  const g = gruppi[i] || gruppi[0], migliore = g.corse.reduce((m, c) => (c.passo < m.passo ? c : m));
  return (
    <>
      <h2 style={{ ...titolo, margin: "26px 0 6px" }}>Stessa distanza</h2>
      <p style={{ ...testo, marginBottom: 12 }}>{virgola(g.km)} km{g.intensita ? `, sempre a intensità ${g.intensita}` : ""}. Più scende la linea, più sei veloce.</p>
      {gruppi.length > 1 && <Scelta etichetta="Distanza" valore={gruppi.indexOf(g)} onChange={setI} voci={gruppi.slice(0, 4).map((x, n) => [n, `${virgola(x.km)} km${x.intensita ? `, ${x.intensita}` : ""}`])} />}
      <GraficoLinea punti={g.corse.map(c => ({ key: c.data, v: c.sec, grezzo: c.sec }))} respiro={8} formato={v => fmtClock(v)} etichetta={`${virgola(g.km)} km, da ${fmtClock(g.corse[0].sec)} a ${fmtClock(g.corse.at(-1).sec)}`} />
      <div style={{ marginTop: 10 }}><Riga label="La migliore" centro={`${fmtPace(migliore.passo)} al km`} valore={fmtClock(migliore.sec)} /><Riga label="L'ultima" centro={`${fmtPace(g.corse.at(-1).passo)} al km`} valore={fmtClock(g.corse.at(-1).sec)} /></div>
    </>
  );
}

export function ProgCardio({ sessArr, sessions, cardioLog, timerWodLog, oggi }) {
  const [unita, setUnita] = useState("min");
  const [tipoKm, setTipoKm] = useState(null);
  const km = useMemo(() => kmPerSettimana(cardioLog, { settimane: 8, todayKey: oggi, sessions }), [cardioLog, sessions, oggi]);
  const ripetute = useMemo(() => corseRipetute(cardioLog, sessions, { a: oggi }), [cardioLog, sessions, oggi]);
  const circuiti = useMemo(() => circuitiRipetuti(timerWodLog, { a: oggi }), [timerWodLog, oggi]);
  const battiti = useMemo(() => provePerBattiti(cardioLog, sessions, oggi), [cardioLog, sessions, oggi]);
  const [pagina, setPagina] = useState(null);
  // Le stesse ultime quattro colonne del grafico: questa settimana e le tre prima
  const r = useMemo(() => riepilogoCardio(cardioLog, { giorni: 28, dal: giorniPrima(lunediDi(oggi), 21), todayKey: oggi, sessions }), [cardioLog, sessions, oggi]);
  const ora = useMemo(() => settimanaCardio(cardioLog, { todayKey: oggi, sessions }), [cardioLog, sessions, oggi]);
  const sett = useMemo(() => minutiPerSettimana(cardioLog, { settimane: 8, todayKey: oggi, sessions }), [cardioLog, sessions, oggi]);
  const corsa = useMemo(() => runningSummary(cardioLog, sessions), [cardioLog, sessions]);
  const indietro = () => setPagina(null);

  if (pagina === "corsa" && corsa) return (
    <PaginaInterna indietro="Cardio" nome="Corsa" onIndietro={indietro}>
      <Riga label="Miglior passo" valore={`${fmtPace(corsa.bestPace)} al km`} />
      <Riga label="Ultima corsa" valore={`${fmtPace(corsa.recentPace)} al km`} />
      <Riga label="Chilometri" centro={volte(corsa.count)} valore={`${virgola(corsa.totalKm)} km`} />
      <Riga label="Livello" valore={corsa.level.label} />
      {ripetute.length > 0 ? <StessaDistanza gruppi={ripetute} /> : corsa.speedSeries.length > 1 && <><h2 style={{ ...titolo, margin: "26px 0 10px" }}>Velocità nel tempo</h2><Sparkline values={corsa.speedSeries} color={ui.accent} height={56} /><p style={{ ...testo, marginTop: 10 }}>Quando rifai una distanza con la stessa intensità, qui vedi i tempi a confronto.</p></>}
      <h2 style={{ ...titolo, margin: "26px 0 6px" }}>Tempi che puoi fare</h2>
      {corsa.projections.map(p => <Riga key={p.label} label={p.label} valore={fmtClock(p.sec)} />)}
      <p style={{ ...testo, marginTop: 10 }}>Stima dalla tua corsa migliore, se la gara la corri al massimo.</p>
    </PaginaInterna>
  );
  if (pagina === "battiti" && battiti.length > 0) return (
    <PaginaInterna indietro="Cardio" nome="Battiti" onIndietro={indietro}><PaginaBattiti gruppi={battiti} /></PaginaInterna>
  );
  if (pagina === "circuiti") return (
    <PaginaInterna indietro="Cardio" nome="Circuiti" onIndietro={indietro}>
      <p style={testo}>Quelli rifatti uguali. Barra più lunga, risultato migliore.</p>
      {circuiti.map((c, i) => <div key={i} style={{ marginTop: 24 }}><h2 style={{ ...titolo, marginBottom: 4 }}>{c.nome}</h2><BarreProve prove={c.prove.slice(-6)} /></div>)}
    </PaginaInterna>
  );
  if (pagina === "carico") {
    const mix = distribuzioneIntensita(r.perIntensita), cond = conditioningStats(sessions, oggi);
    const carichi = [["Cardio", caricoAcutoCronico(minutiCardioPerGiorno(cardioLog, sessions), { todayKey: oggi })], ["Pesi", caricoAcutoCronico(volumePerGiorno(sessArr), { todayKey: oggi })]].filter(([, c]) => c.rapporto != null);
    return (
      <PaginaInterna indietro="Cardio" nome="Intensità e carico" onIndietro={indietro}>
        <h2 style={{ ...titolo, marginBottom: 6 }}>Quanto spingi, 4 settimane</h2>
        {CARDIO_INTENSITIES.map(i => <Riga key={i.id} label={i.label} centro={mix.totale > 0 ? `${Math.round(r.perIntensita[i.id] / mix.totale * 100)}%` : null} valore={`${r.perIntensita[i.id]} min`} />)}
        {r.minutiSenzaIntensita > 0 && <Riga label="Senza intensità" valore={`${r.minutiSenzaIntensita} min`} />}
        {mix.commento && <p style={{ ...testo, marginTop: 10 }}>{mix.commento[0].toUpperCase() + mix.commento.slice(1)}.</p>}
        {carichi.length > 0 && (
          <>
            <h2 style={{ ...titolo, margin: "26px 0 6px" }}><TermineTecnico termine="Carico acuto/cronico">Ultimi 7 giorni e il tuo solito</TermineTecnico></h2>
            {carichi.map(([l, c]) => <div key={l}><Riga label={l} valore={`${virgola(c.rapporto, 2)}×`} /><p style={{ ...testo, marginBottom: 10 }}>{c.stato.label[0].toUpperCase() + c.stato.label.slice(1)}.</p></div>)}
          </>
        )}
        {(cond.hic.sessioni > 0 || cond.se.sessioni > 0) && (
          <>
            <h2 style={{ ...titolo, margin: "26px 0 6px" }}>Circuiti</h2>
            {cond.hic.sessioni > 0 && <Riga label="HIC" valore={volte(cond.hic.sessioni)} />}
            {Object.entries(cond.hic.perCategoria).sort((a, b) => b[1] - a[1]).map(([c, n]) => <Riga key={c} label={c} valore={n} />)}
            {cond.se.sessioni > 0 && <Riga label="Forza-resistenza" centro={cond.se.circuiti ? `${cond.se.circuiti} circuiti` : null} valore={volte(cond.se.sessioni)} />}
          </>
        )}
      </PaginaInterna>
    );
  }

  const fatti = ora.fatti, niente = !r.sessioni, minimo = LINEE_GUIDA.moderatiMin;
  const kmOra = km.find(t => t.tipo === tipoKm) || km[0];
  const attivita = Object.entries(r.perTipo).sort((a, b) => b[1].minuti - a[1].minuti);
  return (
    <>
      <h1 style={{ margin: 0, fontSize: 17, lineHeight: 1.25, fontWeight: 700, letterSpacing: "-0.02em", color: ui.t1 }}>
        {niente ? "Nessun cardio nelle ultime 4 settimane" : fatti >= minimo ? "Il cardio di questa settimana è fatto" : `Ti mancano ${minimo - fatti} minuti questa settimana`}
      </h1>
      <p style={{ ...testo, fontSize: 13, marginTop: 4 }}>
        {niente ? `L'obiettivo è ${minimo} minuti a settimana.` : `Da lunedì ne hai fatti ${fatti} su ${minimo}.`} Il cardio intenso vale doppio, le camminate facili non contano.
      </p>
      <div role="img" aria-label={`${fatti} minuti su ${minimo}`} style={{ marginTop: 12, height: 10, borderRadius: 5, background: "#1F2126", overflow: "hidden" }}><div style={{ width: `${Math.min(100, fatti / minimo * 100)}%`, height: 12, borderRadius: 6, background: ui.accent }} /></div>
      {ora.minuti > 0 && fatti === 0 && <p style={{ ...testo, fontSize: 13, marginTop: 8 }}>Hai fatto {ora.minuti} minuti, ma di camminata facile o senza intensità segnata.</p>}
      {!niente && <p style={{ ...testo, fontSize: 13, marginTop: 8 }}>Nelle 4 settimane prima: {ora.media} minuti in media.</p>}

      {sett.some(s => s.minuti > 0) && (
        <>
          <h2 style={{ ...titolo, margin: "22px 0 12px" }}>{unita === "km" && kmOra ? "Chilometri per settimana" : "Minuti per settimana, tutti"}</h2>
          {kmOra && <div style={{ marginBottom: 14 }}><Segmento valore={unita} onChange={setUnita} opzioni={[["min", "Minuti"], ["km", "Chilometri"]]} etichetta="Unità" /></div>}
          {unita === "km" && km.length > 1 && <Scelta etichetta="Tipo di cardio" valore={kmOra.tipo} onChange={setTipoKm} voci={km.slice(0, 4).map(t => [t.tipo, t.label])} />}
          <BarreSettimane dati={unita === "km" && kmOra ? kmOra.sett : sett.map(s => ({ inizio: s.inizio, v: s.minuti }))} />
        </>
      )}
      {attivita.length > 0 && (
        <>
          <h2 style={{ ...titolo, margin: "22px 0 6px" }}>Cosa hai fatto, ultime 4 settimane</h2>
          {attivita.map(([id, t]) => <Riga key={id} label={t.label} centro={[volte(t.sessioni), t.km > 0 && `${virgola(t.km)} km`, t.dislivello > 0 && `+${t.dislivello.toLocaleString("it-IT")} m`].filter(Boolean).join(", ")} valore={`${t.minuti} min`} />)}
        </>
      )}
      <Traguardi tipo="corsa" oggi={oggi} />
      <div style={{ borderTop: `1px solid ${ui.hairline}`, marginTop: 24 }}>
        {corsa && <RigaPagina label="Passo e tempi di corsa" valore={`${fmtPace(corsa.bestPace)} al km`} onClick={() => setPagina("corsa")} />}
        {battiti.length > 0 && <RigaPagina label="Battiti a confronto" valore={battiti[0].prove.at(-1).bpm} onClick={() => setPagina("battiti")} />}
        {circuiti.length > 0 && <RigaPagina label="Circuiti a confronto" valore={circuiti.length} onClick={() => setPagina("circuiti")} />}
        <RigaPagina label="Intensità e carico" onClick={() => setPagina("carico")} ultima />
      </div>
    </>
  );
}
