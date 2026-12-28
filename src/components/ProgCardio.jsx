// ─── PROGRESSI · CARDIO ───────────────────────────────────────────────────────
// Ne faccio abbastanza? I minuti contro i 150 a settimana delle linee guida OMS.
import { useState, useMemo } from "react";
import { TermineTecnico } from "./Glossario.jsx";
import { Sparkline } from "./ProgressCharts.jsx";
import { PaginaInterna, RigaPagina, testo, titolo, virgola } from "./NutriBase.jsx";
import { riepilogoCardio, distribuzioneIntensita, minutiPerSettimana, settimanaCardio, LINEE_GUIDA } from "../lib/statsCardio.js";
import { runningSummary, fmtPace, fmtClock } from "../lib/runningStats.js";
import { caricoAcutoCronico, minutiCardioPerGiorno, volumePerGiorno } from "../lib/caricoAcutoCronico.js";
import { conditioningStats } from "../lib/progressStats.js";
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

export function ProgCardio({ sessArr, sessions, cardioLog, oggi }) {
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
      {corsa.speedSeries.length > 1 && <><h2 style={{ ...titolo, margin: "26px 0 10px" }}>Velocità nel tempo</h2><Sparkline values={corsa.speedSeries} color={ui.accent} height={56} /></>}
      <h2 style={{ ...titolo, margin: "26px 0 6px" }}>Tempi che puoi fare</h2>
      {corsa.projections.map(p => <Riga key={p.label} label={p.label} valore={fmtClock(p.sec)} />)}
      <p style={{ ...testo, marginTop: 10 }}>Stima dalla tua corsa migliore, se la gara la corri al massimo.</p>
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
  const max = Math.max(...sett.map(s => s.minuti), 1);
  const attivita = Object.entries(r.perTipo).sort((a, b) => b[1].minuti - a[1].minuti);
  return (
    <>
      <h1 style={{ margin: 0, fontSize: 26, lineHeight: 1.25, fontWeight: 700, letterSpacing: "-0.02em", color: ui.t1 }}>
        {niente ? "Nessun cardio nelle ultime 4 settimane" : fatti >= minimo ? "Il cardio di questa settimana è fatto" : `Ti mancano ${minimo - fatti} minuti questa settimana`}
      </h1>
      <p style={{ ...testo, fontSize: 15, marginTop: 6 }}>
        {niente ? `L'obiettivo è ${minimo} minuti a settimana.` : `Da lunedì ne hai fatti ${fatti} su ${minimo}.`} Il cardio intenso vale doppio, quello facile non conta.
      </p>
      <div role="img" aria-label={`${fatti} minuti su ${minimo}`} style={{ marginTop: 16, height: 12, borderRadius: 6, background: "#1F2126", overflow: "hidden" }}><div style={{ width: `${Math.min(100, fatti / minimo * 100)}%`, height: 12, borderRadius: 6, background: ui.accent }} /></div>
      {ora.minuti > 0 && fatti === 0 && <p style={{ ...testo, marginTop: 10 }}>Hai fatto {ora.minuti} minuti, ma facili o senza intensità segnata.</p>}
      {!niente && <p style={{ ...testo, marginTop: 10 }}>Nelle 4 settimane prima: {ora.media} minuti in media.</p>}

      {sett.some(s => s.minuti > 0) && (
        <>
          <h2 style={{ ...titolo, margin: "28px 0 14px" }}>Minuti per settimana, tutti</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(8, minmax(0, 1fr))", gap: 8, alignItems: "end", textAlign: "center", fontSize: 15 }}>
            {sett.map((s, i) => {
              const attuale = i === sett.length - 1;
              return <div key={s.inizio} style={{ color: attuale ? ui.t1 : ui.t2, fontWeight: attuale ? 700 : 400 }}>{s.minuti}<div style={{ marginTop: 6, height: Math.max(3, s.minuti / max * 104), borderRadius: 6, background: attuale ? ui.accent : "#4E5A17" }} /></div>;
            })}
          </div>
          <div style={{ marginTop: 8, display: "flex", justifyContent: "space-between", fontSize: 15, color: ui.t2 }}><span>dal {new Date(sett[0].inizio + "T12:00:00").toLocaleDateString("it-IT", { day: "numeric", month: "short" })}</span><span>questa</span></div>
        </>
      )}
      {attivita.length > 0 && (
        <>
          <h2 style={{ ...titolo, margin: "28px 0 6px" }}>Cosa hai fatto, ultime 4 settimane</h2>
          {attivita.map(([id, t]) => <Riga key={id} label={t.label} centro={[volte(t.sessioni), t.km > 0 && `${virgola(t.km)} km`].filter(Boolean).join(", ")} valore={`${t.minuti} min`} />)}
        </>
      )}
      <Traguardi tipo="corsa" oggi={oggi} />
      <div style={{ borderTop: `1px solid ${ui.hairline}`, marginTop: 24 }}>
        {corsa && <RigaPagina label="Passo e tempi di corsa" valore={`${fmtPace(corsa.bestPace)} al km`} onClick={() => setPagina("corsa")} />}
        <RigaPagina label="Intensità e carico" onClick={() => setPagina("carico")} ultima />
      </div>
    </>
  );
}
