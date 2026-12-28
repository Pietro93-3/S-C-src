// ─── LE TUE SETTIMANE ─────────────────────────────────────────────────────────
// Un periodo in una pagina, da guardare e da mandare come immagine.
import { useMemo, useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { raccontaBlocco } from "../lib/blocco.js";
import { sessionsToArray } from "../lib/progressStats.js";
import { mandaImmagine } from "../lib/mandaImmagine.js";
import { nomeEn } from "../lib/nomiEsercizi.js";
import { fmtClock } from "../lib/runningStats.js";
import { testoValore } from "../lib/recordCardio.js";
import { PaginaInterna, Segmento, card, primario, testo, titolo, virgola, conSegno } from "../components/NutriBase.jsx";
import { GraficoCarichi, CorsaPrimaEPoi, BarreProve, giornoMese, etichettaCarico, daScrivere, differenzaPasso } from "../components/GraficiConfronto.jsx";
import { BarreSettimane } from "../components/ProgressCharts.jsx";
import { valoreTesto } from "../components/ProgForza.jsx";
import { ui } from "../lib/tokens.js";

const LIME = "#CFEF32", SPENTO = "#4E5A17", GRIGIO = "#A3A9B1", BIANCO = "#F2F3F5";
const giorno = k => new Date(k + "T12:00:00").toLocaleDateString("it-IT", { day: "numeric", month: "short" });
const cambio = a => (a.delta === 0 ? "come prima" : `${conSegno(a.delta)} ${a.metrica === "rip" ? "rip" : a.metrica === "sec" ? "s" : "kg"}`);
const riquadri = r => [...r.forza.map(a => [nomeEn(a.nome), valoreTesto(a), cambio(a), a.delta > 0]),
  ["Allenamenti", String(r.giorni), `${virgola(r.giorni / r.settimane)} a settimana`, false]];
const periodoDi = r => `Dal ${giorno(r.da)} al ${giorno(r.a)}`;

// L'immagine: larga 1080, alta quanto serve
export function disegnaBlocco(r, scelto, crea = () => document.createElement("canvas")) {
  const box = riquadri(r), fileBox = Math.ceil(box.length / 2);
  const alto = 230 + fileBox * 200 + (scelto ? 480 : 0) + (r.corse.length ? 130 + r.corse.length * 130 : 0) + (r.circuiti.length ? 130 + r.circuiti.length * 190 : 0) + (r.km ? 400 : 0) + 90;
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
      scrivi(giornoMese(c1.prima.data), 230, y + 40, 28, GRIGIO, { peso: 500 }); scrivi(`${giornoMese(c1.poi.data)}, ${differenzaPasso(c1)}`, 1010, y + 40, 28, GRIGIO, { allinea: "right", peso: 500 });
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
  const { sessions, cardioLog, timerWodLog, bwLog, profile, setView, todayKeyNow } = useAppContext();
  const oggi = todayKeyNow();
  const [settimane, setSettimane] = useState(6);
  const [chiave, setChiave] = useState(null);
  const [esito, setEsito] = useState(null);
  const sessArr = useMemo(() => sessionsToArray(sessions), [sessions]);
  const r = useMemo(() => raccontaBlocco({ settimane, sessArr, sessions, cardioLog, timerWodLog, bwLog, profile, oggi }), [settimane, sessArr, sessions, cardioLog, timerWodLog, bwLog, profile, oggi]);
  const scelto = r.carichi?.find(a => a.chiave === chiave) || r.carichi?.[0];
  const manda = async () => { try { setEsito(await mandaImmagine(disegnaBlocco(r, scelto), `Le mie ${settimane} settimane`)); } catch { setEsito("errore"); } };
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
            {r.corse.length > 0 && <Riquadro nome="Corsa, stessa distanza" sotto="La prima volta e la migliore dopo">{r.corse.map(c => <CorsaPrimaEPoi key={c.km} c={c} />)}</Riquadro>}
            {r.circuiti.length > 0 && (
              <Riquadro nome="Circuiti, prima e adesso" sotto="Barra più lunga, risultato migliore">
                {r.circuiti.map((c, i) => <div key={i} style={{ marginTop: i ? 16 : 0 }}><div style={{ fontSize: 15, fontWeight: 600, color: ui.t1 }}>{c.nome}</div><BarreProve prove={[c.prima, c.poi]} /></div>)}
              </Riquadro>
            )}
            {r.km && <Riquadro nome="Chilometri a settimana" sotto={r.km.label}><BarreSettimane dati={r.km.sett} /></Riquadro>}
            <button onClick={manda} style={{ ...primario, marginTop: 20 }}>Condividi l'immagine</button>
            {esito === "scaricata" && <p role="status" style={{ ...testo, marginTop: 12 }}>Salvata nei Download.</p>}
            {esito === "errore" && <p role="status" style={{ ...testo, marginTop: 12, color: ui.orange }}>Non sono riuscito a creare l'immagine.</p>}
          </>
        )}
      </PaginaInterna>
    </div>
  );
}
