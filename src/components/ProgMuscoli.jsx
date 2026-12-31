// ─── PROGRESSI · MUSCOLI ──────────────────────────────────────────────────────
// Ogni muscolo lavora abbastanza? Le serie a settimana contro la fascia in cui si
// cresce. Il dettaglio di un gruppo si apre toccandolo.
import { useState, useMemo } from "react";
import { TermineTecnico } from "./Glossario.jsx";
import { BarreSettimane } from "./ProgressCharts.jsx";
import { PaginaInterna, RigaPagina, Segmento, testo, titolo, virgola } from "./NutriBase.jsx";
import { serieSettimanaliPerGruppo, statoGruppo, distribuzioneRipetizioni, confrontoBlocchi, settimaneMuscoli, SOGLIE_SERIE, GRUPPI_LABEL } from "../lib/statsIpertrofia.js";
import { eserciziFinisher, fmtDurata } from "../lib/finisher.js";
import { consistency } from "../lib/progressStats.js";
import { nomeEn, testoEn } from "../lib/nomiEsercizi.js";
import { giorniTra } from "../lib/dateKeys.js";
import { ui } from "../lib/tokens.js";

const ARANCIO = "#E98B5B", SCALA = 24;
const elenco = v => (v.length === 1 ? v[0] : `${v.slice(0, -1).join(", ")} e ${v.at(-1)}`);
const segno = n => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n)}%`;

export function verdettoMuscoli(gruppi) {
  const v = Object.entries(gruppi);
  if (!v.some(([, g]) => g.serie > 0)) return null;
  const nomi = f => v.filter(f).map(([id]) => GRUPPI_LABEL[id]);
  const pochi = nomi(([, g]) => g.serieSettimana < SOGLIE_SERIE.minimo), troppi = nomi(([, g]) => g.serieSettimana > SOGLIE_SERIE.massimo);
  if (pochi.length === v.length) return "Nessun muscolo fa ancora abbastanza serie";
  if (pochi.length > 3) return `${pochi.length} muscoli su ${v.length} hanno bisogno di più serie`;
  const frase = (nomiV, coda) => { const t = elenco(nomiV).toLowerCase(); const plurale = nomiV.length > 1 || /^(Gambe|Spalle|Braccia)$/.test(nomiV[0]); return `${t[0].toUpperCase()}${t.slice(1)} ${plurale ? "hanno" : "ha"} ${coda}`; };
  if (pochi.length) return frase(pochi, "bisogno di più serie");
  if (troppi.length) return frase(troppi, "più serie del necessario");
  return "Tutti i muscoli lavorano abbastanza";
}

function Riga({ label, sotto, valore, colore }) {
  return (
    <div style={{ minHeight: 52, display: "flex", alignItems: "center", gap: 12, borderTop: `1px solid ${ui.hairline}`, padding: "6px 0" }}>
      <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", fontSize: 15, color: ui.t1 }}>{label}</span>{sotto && <span style={{ fontSize: 15, color: ui.t2 }}>{sotto}</span>}</span>
      <span style={{ fontSize: 15, fontWeight: 600, color: colore || ui.t1, textAlign: "right" }}>{valore}</span>
    </div>
  );
}

// Da lunedì a oggi: quanto manca a ogni muscolo per arrivare al minimo che fa crescere
function QuestaSettimana({ s, oggi, onApri }) {
  const min = SOGLIE_SERIE.minimo, righe = Object.entries(s.gruppi).sort((a, b) => b[1].serie - a[1].serie);
  const fatti = righe.filter(([, g]) => g.serie >= min).length, giorni = 6 - giorniTra(s.inizio, oggi);
  return (
    <>
      <h1 style={{ margin: 0, fontSize: 17, lineHeight: 1.25, fontWeight: 700, letterSpacing: "-0.02em", color: ui.t1 }}>
        {fatti === righe.length ? "Questa settimana è completa" : fatti ? `${fatti} ${fatti === 1 ? "muscolo" : "muscoli"} su ${righe.length} a posto` : righe[0][1].serie ? "Nessun muscolo è ancora a posto" : "La settimana è appena da iniziare"}
      </h1>
      <p style={{ ...testo, fontSize: 13, marginTop: 4 }}>Servono almeno {min} serie per muscolo. {giorni ? `${giorni === 1 ? "Resta" : "Restano"} ${giorni} ${giorni === 1 ? "giorno" : "giorni"} dopo oggi.` : "Oggi è l'ultimo giorno."}</p>
      <div style={{ marginTop: 14 }}>
        {righe.map(([id, g]) => {
          const manca = Math.ceil(min - g.serie);
          return (
            <button key={id} onClick={() => onApri(id)} style={{ width: "100%", minHeight: 54, border: "none", borderTop: `1px solid ${ui.hairline}`, background: "transparent", padding: "8px 0", textAlign: "left", fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>
              <span style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                <span style={{ fontWeight: 600, color: ui.t1 }}>{GRUPPI_LABEL[id]}</span>
                <span style={{ color: ui.t2 }}><b style={{ fontWeight: 600, color: ui.t1 }}>{virgola(g.serie)} serie</b>{manca > 0 ? `, ${manca === 1 ? "ne manca" : "ne mancano"} ${manca}` : ", a posto"}</span>
              </span>
              <span aria-hidden="true" style={{ display: "block", height: 8, borderRadius: 4, background: "#1F2126", marginTop: 9, overflow: "hidden" }}><span style={{ display: "block", width: `${Math.min(100, g.serie / min * 100)}%`, height: 8, borderRadius: 4, background: ui.accent }} /></span>
            </button>
          );
        })}
      </div>
      <p style={{ ...testo, fontSize: 13, marginTop: 10 }}>Se lavora di sponda, una serie vale mezza: la panca conta anche per le braccia.</p>
    </>
  );
}

export function ProgMuscoli({ sessArr, oggi, settimana }) {
  const [pagina, setPagina] = useState(null);
  const [vista, setVista] = useState("media");
  const storia = useMemo(() => settimaneMuscoli(sessArr, { settimane: 8, todayKey: oggi }), [sessArr, oggi]);
  const gruppi = useMemo(() => serieSettimanaliPerGruppo(sessArr, { settimane: 4, todayKey: oggi }), [sessArr, oggi]);
  const blocchi = useMemo(() => confrontoBlocchi(sessArr, { settimane: 4, todayKey: oggi }), [sessArr, oggi]);
  const finisher = useMemo(() => eserciziFinisher(sessArr, { giorni: 28, todayKey: oggi }), [sessArr, oggi]);
  const fasce = useMemo(() => distribuzioneRipetizioni(sessArr, { giorni: 28, todayKey: oggi }), [sessArr, oggi]);
  const cons = useMemo(() => consistency(sessArr, oggi), [sessArr, oggi]);
  const indietro = () => setPagina(null);

  if (pagina === "finisher") return (
    <PaginaInterna indietro="Muscoli" nome="Finisher" onIndietro={indietro}>
      <p style={{ ...testo, marginBottom: 12 }}>Quello che hai fatto nelle ultime 4 settimane.</p>
      {finisher.map(m => <Riga key={m.nome} label={testoEn(m.nome)} sotto={`${m.serie} serie`} valore={[m.reps && `${m.reps} reps`, m.sec && fmtDurata(m.sec), m.metri && `${m.metri} m`].filter(Boolean).join(" · ") || "—"} />)}
      {!finisher.length && <p style={testo}>Nessun finisher in questo periodo.</p>}
    </PaginaInterna>
  );
  if (pagina === "volume") {
    const t = n => (Math.max(blocchi.volume.ora, blocchi.volume.prima) >= 1000 ? `${virgola(n / 1000)} t` : `${virgola(n, 0)} kg`);
    const q = settimana.questa;
    return (
      <PaginaInterna indietro="Muscoli" nome="Volume e ripetizioni" onIndietro={indietro}>
        <h2 style={{ ...titolo, marginBottom: 6 }}>Ultimi 7 giorni</h2>
        <Riga label="Sedute di pesi" valore={q.sedutePesi} />
        <Riga label="Serie vicine al cedimento" valore={q.serieDure} />
        <Riga label="Giorni di riposo" valore={q.giorniRiposo} />
        <h2 style={{ ...titolo, margin: "26px 0 6px" }}>Ultime 4 settimane</h2>
        <Riga label="Serie" sotto={`${blocchi.serie.prima} nelle 4 prima`} valore={`${blocchi.serie.ora} (${segno(blocchi.serie.variazione)})`} />
        <Riga label="Chili sollevati" sotto={`${t(blocchi.volume.prima)} nelle 4 prima`} valore={`${t(blocchi.volume.ora)} (${segno(blocchi.volume.variazione)})`} />
        {fasce.totale > 0 && (
          <>
            <h2 style={{ ...titolo, margin: "26px 0 6px" }}><TermineTecnico termine="Fasce di ripetizioni">Ripetizioni per serie</TermineTecnico></h2>
            {[["Da 1 a 5", "forza", "forza"], ["Da 6 a 12", "massa", "ipertrofia"], ["13 o più", "resistenza", "resistenza"]].map(([l, s, k]) => <Riga key={k} label={l} sotto={s} valore={`${Math.round(fasce[k] / fasce.totale * 100)}%`} />)}
          </>
        )}
        {cons.totalSessions > 0 && (
          <>
            <h2 style={{ ...titolo, margin: "26px 0 6px" }}>Sedute a settimana, in media</h2>
            <Riga label="Ultimo mese" valore={virgola(cons.perWeek30 || 0)} /><Riga label="Ultimo anno" valore={virgola(cons.perWeek365 || 0)} /><Riga label="Da sempre" valore={virgola(cons.perWeekAll || 0)} />
          </>
        )}
      </PaginaInterna>
    );
  }
  if (pagina) {
    const g = gruppi[pagina], prima = blocchi.precedente?.[pagina]?.caricoMedio || 0;
    const diff = g.caricoMedio && prima ? Math.round((g.caricoMedio - prima) / prima * 100) : null;
    return (
      <PaginaInterna indietro="Muscoli" nome={GRUPPI_LABEL[pagina]} onIndietro={indietro}>
        <p style={{ ...testo, marginBottom: 14 }}>{virgola(g.serieSettimana)} serie a settimana: {statoGruppo(g.serieSettimana).label}.</p>
        {storia.some(s => s.gruppi[pagina].serie > 0) && (
          <div style={{ marginBottom: 26 }}>
            <h2 style={{ ...titolo, marginBottom: 14 }}>Serie, settimana per settimana</h2>
            <BarreSettimane dati={storia.map(s => ({ inizio: s.inizio, v: s.gruppi[pagina].serie }))} />
          </div>
        )}
        <h2 style={{ ...titolo, marginBottom: 6 }}>Media di 4 settimane</h2>
        <Riga label="Volte a settimana" valore={virgola(g.frequenza)} />
        <Riga label="Serie dirette" sotto="il muscolo è il bersaglio" valore={virgola(g.diretteSettimana)} />
        <Riga label={<TermineTecnico termine="Volume indiretto">Serie indirette</TermineTecnico>} sotto="lavora di sponda, vale metà" valore={virgola(g.indiretteSettimana)} />
        {g.finisherSettimana > 0 && <Riga label="Dai finisher" valore={virgola(g.finisherSettimana)} />}
        <Riga label="Vicine al cedimento" sotto="RIR 0-2 o sforzo Difficile" valore={virgola(g.serieDureSettimana)} />
        {g.caricoMedio > 0 && <Riga label="Carico medio per serie" sotto={diff == null ? null : `${diff === 0 ? "come" : `${segno(diff)} rispetto a`} le 4 settimane prima`.replace("a le", "alle")} valore={`${virgola(g.caricoMedio, 0)} kg`} />}
        {g.esercizi?.length > 0 && <p style={{ ...testo, marginTop: 16 }}>Esercizi: {[...new Set(g.esercizi.map(e => testoEn(nomeEn(e))))].join(", ")}.</p>}
      </PaginaInterna>
    );
  }

  const verdetto = verdettoMuscoli(gruppi);
  const righe = Object.entries(gruppi).sort((a, b) => b[1].serieSettimana - a[1].serieSettimana);
  const serieFin = finisher.reduce((t, m) => t + m.serie, 0);
  const da = SOGLIE_SERIE.minimo / SCALA * 100, larga = (SOGLIE_SERIE.massimo - SOGLIE_SERIE.minimo) / SCALA * 100;
  const scelta = <div style={{ marginBottom: 16 }}><Segmento valore={vista} onChange={setVista} opzioni={[["media", "Ultime 4 settimane"], ["ora", "Questa settimana"]]} etichetta="Periodo" /></div>;
  if (vista === "ora") return <>{scelta}<QuestaSettimana s={storia.at(-1)} oggi={oggi} onApri={setPagina} /></>;
  return (
    <>
      {scelta}
      <h1 style={{ margin: 0, fontSize: 17, lineHeight: 1.25, fontWeight: 700, letterSpacing: "-0.02em", color: ui.t1 }}>{verdetto || "Nessuna serie nelle ultime 4 settimane"}</h1>
      <p style={{ ...testo, fontSize: 13, marginTop: 4 }}>Per crescere servono da {SOGLIE_SERIE.minimo} a {SOGLIE_SERIE.massimo} serie a settimana.</p>
      <div style={{ margin: "12px 0 8px", display: "flex", justifyContent: "space-between", fontSize: 13, color: ui.t2 }}>
        <TermineTecnico termine="Serie allenanti">Serie a settimana</TermineTecnico><span>media di 4 settimane</span>
      </div>
      <div style={{ position: "relative" }}>
        <div aria-hidden="true" style={{ position: "absolute", top: 0, bottom: 0, left: 88, right: 34 }}>
          <div style={{ position: "absolute", top: 0, bottom: 0, left: `${da}%`, width: `${larga}%`, borderRadius: 10, background: "#171B0D" }} />
        </div>
        {righe.map(([id, g]) => {
          const n = g.serieSettimana, bene = n >= SOGLIE_SERIE.minimo && n <= SOGLIE_SERIE.massimo;
          return (
            <button key={id} onClick={() => setPagina(id)} aria-label={`${GRUPPI_LABEL[id]}, ${virgola(n)} serie a settimana`}
              style={{ position: "relative", width: "100%", height: 44, display: "flex", alignItems: "center", border: "none", background: "transparent", padding: 0, color: ui.t1, fontSize: 15, textAlign: "left", cursor: "pointer", fontFamily: "inherit" }}>
              <span style={{ width: 88, flexShrink: 0 }}>{GRUPPI_LABEL[id]}</span>
              <span style={{ flex: 1, marginRight: 34, display: "flex", alignItems: "center" }}>
                <span style={{ width: `${Math.min(100, n / SCALA * 100)}%`, height: 12, borderRadius: 6, background: bene ? ui.accent : ARANCIO, flexShrink: 0 }} />
                <span style={{ marginLeft: 10, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{virgola(n)}</span>
              </span>
            </button>
          );
        })}
      </div>
      <div aria-hidden="true" style={{ position: "relative", height: 20, margin: "6px 34px 0 88px", fontSize: 13, color: ui.t2 }}>
        <div style={{ position: "absolute", left: `${da}%`, width: `${larga}%`, display: "flex", justifyContent: "space-between" }}><span>{SOGLIE_SERIE.minimo}</span><span>crescita</span><span>{SOGLIE_SERIE.massimo}</span></div>
      </div>
      <div style={{ marginTop: 18, borderTop: `1px solid ${ui.hairline}` }}>
        <RigaPagina label="Finisher" valore={serieFin ? `${serieFin} serie in 4 settimane` : "nessuno"} onClick={() => setPagina("finisher")} />
        <RigaPagina label="Volume e ripetizioni" valore={blocchi.volume.prima > 0 ? `${segno(blocchi.volume.variazione)} sul mese prima` : null} onClick={() => setPagina("volume")} ultima />
      </div>
    </>
  );
}
