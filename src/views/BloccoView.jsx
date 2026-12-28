// ─── LE TUE SETTIMANE ─────────────────────────────────────────────────────────
// Un periodo in una pagina, da guardare e da mandare come immagine.
import { useMemo, useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { raccontaBlocco, confrontaPrima } from "../lib/blocco.js";
import { sessionsToArray } from "../lib/progressStats.js";
import { mandaImmagine } from "../lib/mandaImmagine.js";
import { nomeEn } from "../lib/nomiEsercizi.js";
import { fmtClock } from "../lib/runningStats.js";
import { testoValore } from "../lib/recordCardio.js";
import { PaginaInterna, Segmento, card, primario, testo, titolo, virgola, conSegno } from "../components/NutriBase.jsx";
import { GraficoCarichi, CorsaPrimaEPoi, BarreProve, giornoMese, etichettaCarico, daScrivere, differenzaPasso } from "../components/GraficiConfronto.jsx";
import { GraficoLinea, Dato } from "../components/NutriGrafici.jsx";
import { Interruttore } from "../components/Recupero.jsx";
import { BarreSettimane } from "../components/ProgressCharts.jsx";
import { valoreTesto } from "../components/ProgForza.jsx";
import { ui } from "../lib/tokens.js";

const LIME = "#CFEF32", SPENTO = "#4E5A17", GRIGIO = "#A3A9B1", BIANCO = "#F2F3F5";
const giorno = k => new Date(k + "T12:00:00").toLocaleDateString("it-IT", { day: "numeric", month: "short" });
const cambio = a => (a.delta === 0 ? "come prima" : `${conSegno(a.delta)} ${a.metrica === "rip" ? "rip" : a.metrica === "sec" ? "s" : "kg"}`);
const riquadri = r => [...r.forza.map(a => [nomeEn(a.nome), valoreTesto(a), cambio(a), a.delta > 0]),
  ["Allenamenti", String(r.giorni), `${virgola(r.giorni / r.settimane)} a settimana`, false]];
const periodoDi = r => `Dal ${giorno(r.da)} al ${giorno(r.a)}`;

// Prima colonna queste settimane, seconda quelle prima. Le righe vuote da tutte e due le parti spariscono
export function righeConfronto({ ora, prima }, forza) {
  const kg = v => (v == null ? "—" : v === 0 ? "ferma" : `${conSegno(v)}`);
  return [
    ["Allenamenti", ora.giorni, prima.giorni],
    ["Serie coi pesi", ora.serie, prima.serie],
    ["Minuti di cardio", ora.minuti, prima.minuti],
    ["Chilometri di corsa", ora.km, prima.km],
  ].filter(([, a, b]) => a || b).map(([n, a, b]) => [n, virgola(a), virgola(b), a > b])
    .concat(forza.filter(a => a.metrica === "kg").map(a => { const x = ora.forza[a.chiave], y = prima.forza[a.chiave]; return [`${nomeEn(a.nome)}, kg in più`, kg(x), kg(y), x > (y ?? 0)]; }));
}
const frasePeso = (r) => {
  const a = r.forza.find(x => x.metrica === "kg" && x.delta > 0), d = r.corpo.peso.delta;
  const come = Math.abs(d) < 0.3 ? "col peso fermo" : `con ${virgola(Math.abs(d))} kg di peso in ${d < 0 ? "meno" : "più"}`;
  return a ? `${nomeEn(a.nome)} ${conSegno(a.delta)} kg, ${come}.` : null;
};

// L'immagine: larga 1080, alta quanto serve
export function disegnaBlocco(r, scelto, { confronto = null, peso = false } = {}, crea = () => document.createElement("canvas")) {
  const box = riquadri(r), fileBox = Math.ceil(box.length / 2);
  const righe = confronto ? righeConfronto(confronto, r.forza) : [], p = peso ? r.corpo?.peso : null;
  const alto = 230 + fileBox * 200 + (righe.length ? 220 + righe.length * 60 : 0) + (p ? 180 : 0) + (scelto ? 480 : 0) + (r.corse.length ? 130 + r.corse.length * 130 : 0) + (r.circuiti.length ? 130 + r.circuiti.length * 190 : 0) + (r.km ? 400 : 0) + 90;
  const c = crea(); c.width = 1080; c.height = alto;
  const x = c.getContext("2d"), F = getComputedStyle(document.body).fontFamily || "sans-serif";
  const scrivi = (t, px, py, dim, colore, { peso = 700, allinea = "left", max = 940 } = {}) => { x.fillStyle = colore; x.textAlign = allinea; x.font = `${peso} ${dim}px ${F}`; x.fillText(t, px, py, max); };
  const pieno = (colore, px, py, w, h) => { x.fillStyle = colore; x.fillRect(px, py, w, h); };
  pieno("#0B0C0D", 0, 0, 1080, alto); pieno(LIME, 70, 70, 72, 12);
  scrivi(`Le mie ${r.settimane} settimane`, 70, 150, 60, BIANCO);
  scrivi(`${periodoDi(r)}${r.forza.some(a => a.metrica === "kg") ? ", massimali stimati" : ""}`, 70, 198, 32, GRIGIO, { peso: 500 });
  let y = 230;
  box.forEach(([nome, v, sotto, su], i) => {
    const px = 70 + (i % 2) * 480, py = y + Math.floor(i / 2) * 200;
    pieno("#17191C", px, py, 460, 180);
    scrivi(nome, px + 28, py + 48, 30, GRIGIO, { peso: 500, max: 404 }); scrivi(v, px + 28, py + 112, 56, BIANCO, { max: 404 }); scrivi(sotto, px + 28, py + 156, 30, su ? LIME : GRIGIO, { peso: 600, max: 404 });
  });
  y += fileBox * 200;
  const sezione = t => { y += 60; scrivi(t, 70, y, 38, BIANCO); };
  if (righe.length) {
    sezione(`Queste ${r.settimane} settimane e le ${r.settimane} prima`); y += 60;
    scrivi("queste", 800, y, 28, GRIGIO, { allinea: "right", peso: 500 }); scrivi("prima", 1010, y, 28, GRIGIO, { allinea: "right", peso: 500 });
    for (const [n, a, b, su] of righe) { y += 60; scrivi(n, 70, y, 32, BIANCO, { peso: 500, max: 560 }); scrivi(a, 800, y, 34, su ? LIME : BIANCO, { allinea: "right" }); scrivi(b, 1010, y, 34, GRIGIO, { allinea: "right", peso: 600 }); }
    y += 40;
  }
  if (p) { sezione("Peso"); y += 70; scrivi(`Da ${virgola(p.prima)} a ${virgola(p.poi)} kg`, 70, y, 48, BIANCO); scrivi(`${conSegno(p.delta)} kg`, 1010, y, 40, GRIGIO, { allinea: "right" }); y += 50; }
  if (scelto) {
    const inizio = y; sezione(`${nomeEn(scelto.nome)}, seduta per seduta`);
    const v = scelto.punti.map(p => p.kg), min = Math.min(...v), salto = Math.max(...v) - min || 1, n = v.length;
    const px = i => 110 + i / (n - 1) * 860, py = k => y + 290 - (k - min) / salto * 200;
    x.strokeStyle = LIME; x.lineWidth = 6; x.lineJoin = "round"; x.beginPath();
    v.forEach((k, i) => (i ? x.lineTo(px(i), py(k)) : x.moveTo(px(i), py(k)))); x.stroke();
    for (const i of daScrivere(scelto.punti)) {
      x.fillStyle = LIME; x.beginPath(); x.arc(px(i), py(v[i]), 11, 0, 7); x.fill();
      scrivi(etichettaCarico(scelto.punti[i], scelto.zavorra), px(i), py(v[i]) - 28, 30, BIANCO, { allinea: "center", peso: 600 });
      scrivi(giornoMese(scelto.punti[i].data), px(i), y + 350, 28, GRIGIO, { allinea: "center", peso: 500 });
    }
    y = inizio + 480;
  }
  if (r.corse.length) {
    sezione("Corsa, stessa distanza"); y += 70;
    for (const c1 of r.corse) {
      scrivi(`${virgola(c1.km)} km`, 70, y, 34, GRIGIO, { peso: 500 }); scrivi(fmtClock(c1.prima.sec), 230, y, 48, BIANCO); pieno(SPENTO, 420, y - 18, 390, 4);
      scrivi(fmtClock(c1.poi.sec), 1010, y, 48, c1.poi.passo < c1.prima.passo ? LIME : BIANCO, { allinea: "right" });
      scrivi(giornoMese(c1.prima.data), 230, y + 40, 28, GRIGIO, { peso: 500 }); scrivi(c1.intensita, 70, y + 40, 28, GRIGIO, { peso: 500, max: 150 }); scrivi(`${giornoMese(c1.poi.data)}, ${differenzaPasso(c1)}`, 1010, y + 40, 28, GRIGIO, { allinea: "right", peso: 500 });
      y += 130;
    }
  }
  if (r.circuiti.length) {
    sezione("Circuiti, prima e adesso"); y += 70;
    for (const q of r.circuiti) {
      scrivi(q.nome, 70, y, 32, BIANCO, { peso: 600 });
      const top = Math.max(q.prima.forza, q.poi.forza);
      [q.prima, q.poi].forEach((p, i) => {
        const py = y + 48 + i * 50, bene = p.forza === top;
        scrivi(giornoMese(p.data), 70, py, 28, GRIGIO, { peso: 500 }); pieno("#1F2126", 180, py - 18, 560, 16); pieno(bene ? LIME : SPENTO, 180, py - 18, 560 * p.forza, 16);
        scrivi(testoValore(p.v), 1010, py, 30, bene ? LIME : BIANCO, { allinea: "right", max: 250 });
      });
      y += 190;
    }
  }
  if (r.km) {
    sezione(`${r.km.label}, chilometri a settimana`);
    const s = r.km.sett, max = Math.max(...s.map(w => w.v), 1), passo = 940 / s.length;
    s.forEach((w, i) => { const h = Math.max(6, w.v / max * 190); pieno(i === s.length - 1 ? LIME : SPENTO, 70 + i * passo, y + 290 - h, passo - 16, h); scrivi(virgola(w.v), 62 + (i + 0.5) * passo, y + 275 - h, 28, BIANCO, { allinea: "center", peso: 600 }); });
  }
  scrivi("S&C", 1010, alto - 40, 32, "#8B9199", { allinea: "right" });
  return c;
}

const Riquadro = ({ nome, sotto, children }) => (
  <section style={{ ...card, padding: "16px 18px", marginTop: 12 }}>
    <h2 style={titolo}>{nome}</h2>
    {sotto && <p style={{ ...testo, fontSize: 13, marginTop: 2 }}>{sotto}</p>}
    <div style={{ marginTop: 10 }}>{children}</div>
  </section>
);

export function BloccoView() {
  const { sessions, cardioLog, timerWodLog, bwLog, foodLog, profile, setView, todayKeyNow } = useAppContext();
  const oggi = todayKeyNow();
  const [settimane, setSettimane] = useState(6);
  const [chiave, setChiave] = useState(null);
  const [esito, setEsito] = useState(null);
  const [conPrima, setConPrima] = useState(false);
  const [pesoFuori, setPesoFuori] = useState(false);   // il peso va nell'immagine solo se lo si chiede
  const sessArr = useMemo(() => sessionsToArray(sessions), [sessions]);
  const r = useMemo(() => raccontaBlocco({ settimane, sessArr, sessions, cardioLog, timerWodLog, bwLog, foodLog, profile, oggi }), [settimane, sessArr, sessions, cardioLog, timerWodLog, bwLog, foodLog, profile, oggi]);
  const confronto = useMemo(() => (conPrima ? confrontaPrima({ settimane, sessArr, sessions, cardioLog, bwLog, profile, oggi }) : null), [conPrima, settimane, sessArr, sessions, cardioLog, bwLog, profile, oggi]);
  const corpo = r.corpo;
  const scelto = r.carichi?.find(a => a.chiave === chiave) || r.carichi?.[0];
  const manda = async () => { try { setEsito(await mandaImmagine(disegnaBlocco(r, scelto, { confronto, peso: pesoFuori }), `Le mie ${settimane} settimane`)); } catch { setEsito("errore"); } };
  return (
    <div style={{ padding: "10px 0 28px" }}>
      <PaginaInterna indietro="Progressi" nome="Le tue settimane" onIndietro={() => setView("dashboard")}>
        <Segmento valore={settimane} onChange={n => { setSettimane(n); setEsito(null); }} opzioni={[4, 6, 12].map(n => [n, `${n} settimane`])} etichetta="Periodo" />
        <p style={{ ...testo, margin: "12px 0" }}>{periodoDi(r)}, questa settimana compresa.{r.forza?.some(a => a.metrica === "kg") ? " I chili qui sotto sono massimali stimati." : ""}</p>
        {!r.giorni ? <p style={testo}>In questo periodo non hai segnato allenamenti.</p> : (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 }}>
              {riquadri(r).map(([nome, v, sotto, su]) => (
                <div key={nome} style={{ ...card, padding: "14px 16px" }}>
                  <div style={{ fontSize: 13, color: ui.t2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{nome}</div>
                  <div style={{ margin: "3px 0", fontSize: 20, fontWeight: 700, color: ui.t1, fontVariantNumeric: "tabular-nums" }}>{v}</div>
                  <div style={{ fontSize: 13, color: su ? ui.accent : ui.t2 }}>{sotto}</div>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 12 }}><Interruttore nome="Confronta con quelle prima" sotto={`Le ${settimane} settimane precedenti, fino allo stesso giorno`} on={conPrima} onClick={() => setConPrima(!conPrima)} /></div>
            {conPrima && (confronto ? (
              <Riquadro nome="Queste e quelle prima" sotto={`Prima: dal ${giorno(confronto.prima.da)} al ${giorno(confronto.prima.a)}`}>
                <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto auto", columnGap: 18, fontSize: 15, fontVariantNumeric: "tabular-nums" }}>
                  <span /><span style={{ fontSize: 13, color: ui.t2, textAlign: "right" }}>queste</span><span style={{ fontSize: 13, color: ui.t2, textAlign: "right" }}>prima</span>
                  {righeConfronto(confronto, r.forza).map(([n, a, b, su]) => [
                    <span key={n} style={{ padding: "9px 0", color: ui.t1 }}>{n}</span>,
                    <span key={`${n}a`} style={{ padding: "9px 0", textAlign: "right", fontWeight: 600, color: su ? ui.accent : ui.t1 }}>{a}</span>,
                    <span key={`${n}b`} style={{ padding: "9px 0", textAlign: "right", color: ui.t2 }}>{b}</span>,
                  ])}
                </div>
              </Riquadro>
            ) : <p style={{ ...testo, margin: "4px 0 12px" }}>Nelle {settimane} settimane prima non hai segnato allenamenti.</p>)}
            {corpo && (
              <Riquadro nome="Peso e calorie" sotto={corpo.peso ? frasePeso(r) : null}>
                {corpo.peso && <GraficoLinea punti={corpo.peso.punti} formato={v => virgola(v)} etichetta={`Peso da ${virgola(corpo.peso.prima)} a ${virgola(corpo.peso.poi)} chili`} />}
                <div style={{ marginTop: corpo.peso ? 10 : 0 }}>
                  {corpo.peso ? <Dato nome="Peso" sotto={`Da ${virgola(corpo.peso.prima)} a ${virgola(corpo.peso.poi)}, medie di una settimana`} valore={`${conSegno(corpo.peso.delta)} kg`} ultima={!corpo.cibo} />
                    : <p style={{ ...testo, marginBottom: 6 }}>Per il peso servono almeno quattro pesate in dieci giorni.</p>}
                  {corpo.cibo && <Dato nome="Calorie al giorno" sotto={corpo.cibo.giorni === 1 ? "Un giorno segnato" : `Media di ${corpo.cibo.giorni} giorni segnati`} valore={virgola(corpo.cibo.kcal)} ultima />}
                </div>
              </Riquadro>
            )}
            {scelto && (
              <Riquadro nome="Carichi di lavoro" sotto={`${nomeEn(scelto.nome)}: la serie più pesante di ogni seduta`}>
                <GraficoCarichi punti={scelto.punti} zavorra={scelto.zavorra} />
                {r.carichi.length > 1 && (
                  <div role="group" aria-label="Esercizio" style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
                    {r.carichi.map(a => <button key={a.chiave} onClick={() => setChiave(a.chiave)} aria-pressed={a === scelto} style={{ minHeight: 44, padding: "0 12px", border: "none", borderRadius: 12, background: a === scelto ? "#2A2D32" : "transparent", color: a === scelto ? ui.t1 : ui.t2, fontSize: 15, fontWeight: a === scelto ? 600 : 500, cursor: "pointer", fontFamily: "inherit" }}>{nomeEn(a.nome)}</button>)}
                  </div>
                )}
              </Riquadro>
            )}
            {r.corse.length > 0 && <Riquadro nome="Corsa, stessa distanza" sotto="La prima volta e la migliore dopo, a parità di intensità">{r.corse.map(c => <CorsaPrimaEPoi key={`${c.km}${c.intensita}`} c={c} />)}</Riquadro>}
            {r.circuiti.length > 0 && (
              <Riquadro nome="Circuiti, prima e adesso" sotto="Barra più lunga, risultato migliore">
                {r.circuiti.map((c, i) => <div key={i} style={{ marginTop: i ? 16 : 0 }}><div style={{ fontSize: 15, fontWeight: 600, color: ui.t1 }}>{c.nome}</div><BarreProve prove={[c.prima, c.poi]} /></div>)}
              </Riquadro>
            )}
            {r.km && <Riquadro nome="Chilometri a settimana" sotto={r.km.label}><BarreSettimane dati={r.km.sett} /></Riquadro>}
            {corpo?.peso && <div style={{ marginTop: 14 }}><Interruttore nome="Metti il peso nell'immagine" on={pesoFuori} onClick={() => setPesoFuori(!pesoFuori)} /></div>}
            <button onClick={manda} style={{ ...primario, marginTop: 20 }}>Condividi l'immagine</button>
            {esito === "scaricata" && <p role="status" style={{ ...testo, marginTop: 12 }}>Salvata nei Download.</p>}
            {esito === "errore" && <p role="status" style={{ ...testo, marginTop: 12, color: ui.orange }}>Non sono riuscito a creare l'immagine.</p>}
          </>
        )}
      </PaginaInterna>
    </div>
  );
}
