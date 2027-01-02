// ─── IL TUO ANNO ──────────────────────────────────────────────────────────────
// Una schermata sola: il bilanciere dei dodici mesi e i numeri dell'anno. I dettagli si
// aprono toccando un riquadro; in fondo la stessa cosa diventa un'immagine da mandare.
import { useMemo, useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { raccontaAnno, annoDaRaccontare } from "../lib/anno.js";
import { dischiAnno, riquadriAnno, LARGO, ALTO, META } from "../lib/bilanciereAnno.js";
import { sessionsToArray } from "../lib/progressStats.js";
import { mandaImmagine } from "../lib/mandaImmagine.js";
import { nomeEn } from "../lib/nomiEsercizi.js";
import { virgola, primario, testo } from "../components/NutriBase.jsx";
import { Foglio } from "../components/Foglio.jsx";
import { IconClose } from "../components/icons.jsx";
import { ui, tabularNums } from "../lib/tokens.js";

const LIME = "#CFEF32";
const volte = n => `${n} ${n === 1 ? "volta" : "volte"}`;
const cifra = (fontSize, color) => ({ fontFamily: "var(--font-display)", fontSize, lineHeight: 1.05, fontWeight: 700, color, whiteSpace: "nowrap", ...tabularNums });

function Bilanciere({ perMese }) {
  return (
    <svg viewBox={`0 0 ${LARGO} ${ALTO}`} role="img" aria-label="Giorni di allenamento, mese per mese" style={{ width: "100%", display: "block", marginTop: 10 }}>
      <rect x="0" y={META - 5} width={LARGO} height="10" rx="5" fill="#6B7178" />
      {[6, LARGO - 18].map(x => <rect key={x} x={x} y={META - 14} width="12" height="28" rx="4" fill="#8B9199" />)}
      {dischiAnno(perMese).map((d, i) => (
        <g key={i}>
          <rect x={d.x} y={d.y} width={d.w} height={d.h} rx="7" fill={d.colore} />
          {d.n > 0 && <text x={d.x + d.w / 2} y={META + 4.5} textAnchor="middle" fontSize="13" fontWeight="700" fill="#0E0F10" letterSpacing="-0.5">{d.n}</text>}
          <text x={d.x + d.w / 2} y={ALTO - 5} textAnchor="middle" fontSize="13" fontWeight="600" fill={d.meglio ? LIME : "#A3A9B1"}>{d.lettera}</text>
        </g>
      ))}
    </svg>
  );
}

const Righe = ({ voci }) => (
  <div style={{ marginTop: 10 }}>
    {voci.filter(Boolean).map(([a, b, sotto], i) => (
      <div key={a} style={{ display: "flex", gap: 14, alignItems: "baseline", padding: "12px 0", borderTop: i ? `1px solid ${ui.hairline}` : "none", fontSize: 15 }}>
        <span style={{ flex: 1, minWidth: 0, color: ui.t1 }}>{a}{sotto && <span style={{ display: "block", fontSize: 13, color: ui.t2, marginTop: 2 }}>{sotto}</span>}</span>
        <span style={{ color: ui.t1, fontWeight: 650, textAlign: "right", ...tabularNums }}>{b}</span>
      </div>
    ))}
  </div>
);

// Cosa c'è dietro ogni numero: [titolo, righe]
function dettaglio(id, r) {
  const ore = m => (m >= 60 ? `${Math.round(m / 60)} ${Math.round(m / 60) === 1 ? "ora" : "ore"}` : `${Math.round(m)} min`);
  if (id === "pesi") return ["Coi pesi", [["Allenamenti", r.pesi], ["Serie", virgola(r.serie, 0)], ["Chili sollevati", virgola(r.kg, 0)], r.preferito && ["Il più fatto", nomeEn(r.preferito.nome), volte(r.preferito.n)]]];
  if (id === "forza") return ["Quanto sei salito", r.forza.length ? r.forza.map(f => [nomeEn(f.nome), `+${virgola(f.piu)} kg`, `massimale da ${virgola(f.meglio - f.piu)} a ${virgola(f.meglio)} kg`]) : [["Volte meglio di sempre", r.record]]];
  if (id === "cardio") return ["Cardio", [...r.cardio.tipi.map(t => [t.label, ore(t.minuti), volte(t.sessioni)]), r.cardio.km >= 1 && ["Chilometri in tutto", virgola(r.cardio.km, 0)]]];
  return ["In salita", [...r.salita.tipi.map(t => [t.label, `${virgola(t.dislivello, 0)} m`, volte(t.sessioni)]), ["Uscita con più salita", `${virgola(r.salita.top.metri, 0)} m`, r.salita.top.luogo], r.salita.paragone && ["In tutto", r.salita.paragone]]];
}

function Riquadro({ v, onTap }) {
  const stile = { display: "flex", flexDirection: "column", justifyContent: "flex-start", width: "100%", minWidth: 0, minHeight: 68, boxSizing: "border-box", padding: "10px 14px", border: "none", borderRadius: 18, background: `linear-gradient(160deg, ${v.colore}2B, ${v.colore}0C)`, textAlign: "left", fontFamily: "inherit", position: "relative" };
  const dentro = (
    <>
      <span style={{ display: "block", ...cifra(v.n.length > 8 ? 26 : 34, v.colore) }}>{v.n}</span>
      <span style={{ display: "block", fontSize: 13, color: ui.t2, lineHeight: 1.3, marginTop: 1 }}>{v.t}</span>
      {onTap && <span aria-hidden="true" style={{ position: "absolute", top: 10, right: 12, fontSize: 17, color: ui.t3 }}>›</span>}
    </>
  );
  return onTap ? <button onClick={onTap} style={{ ...stile, cursor: "pointer" }}>{dentro}</button> : <div style={stile}>{dentro}</div>;
}

// L'immagine: lo stesso bilanciere su un canvas, 1080 × 1350
function disegnaAnno(r, crea = () => document.createElement("canvas")) {
  const c = crea(); c.width = 1080; c.height = 1350;
  const x = c.getContext("2d"), F = getComputedStyle(document.body).fontFamily || "sans-serif", O = "Oswald, sans-serif";
  const scrivi = (t, px, py, dim, colore, { peso = 700, f = F, allinea = "left", max = 920 } = {}) => {
    x.fillStyle = colore; x.textAlign = allinea; x.font = `${peso} ${dim}px ${f}`; x.fillText(t, px, py, max);
  };
  const tondo = (px, py, w, h, q, colore) => { x.fillStyle = colore; x.beginPath(); if (x.roundRect) x.roundRect(px, py, w, h, q); else x.rect(px, py, w, h); x.fill(); };
  x.fillStyle = "#0B0C0D"; x.fillRect(0, 0, 1080, 1350);
  scrivi(`Il mio ${r.anno}`, 80, 130, 52, "#F2F3F5");
  scrivi(String(r.giorni), 74, 345, 210, LIME, { f: O });
  const largo = x.measureText(String(r.giorni))?.width || 300;
  scrivi(r.giorni === 1 ? "giorno di allenamento" : "giorni di allenamento", 74 + largo + 34, 345, 42, "#F2F3F5", { peso: 600, max: 900 - largo });
  const S = 920 / LARGO, X = v => 80 + v * S, Y = v => 372 + v * S;
  tondo(X(0), Y(META - 5), 920, 10 * S, 5 * S, "#6B7178");
  for (const v of [6, LARGO - 18]) tondo(X(v), Y(META - 14), 12 * S, 28 * S, 4 * S, "#8B9199");
  for (const d of dischiAnno(r.perMese)) {
    tondo(X(d.x), Y(d.y), d.w * S, d.h * S, 7 * S, d.colore);
    if (d.n) scrivi(String(d.n), X(d.x + d.w / 2), Y(META + 4.5), 34, "#0E0F10", { allinea: "center" });
    scrivi(d.lettera, X(d.x + d.w / 2), Y(ALTO - 5), 34, d.meglio ? LIME : "#A3A9B1", { allinea: "center", peso: 600 });
  }
  riquadriAnno(r, { virgola }).slice(0, 4).forEach((v, i) => {
    const px = 80 + (i % 2) * 468, py = 1112 + Math.floor(i / 2) * 128;
    scrivi(v.n, px, py + 20, 66, v.colore, { f: O, max: 440 });
    scrivi(v.t, px, py + 60, 30, "#A3A9B1", { peso: 500, max: 440 });
  });
  scrivi("S&C", 1000, 130, 34, "#8B9199", { allinea: "right" });
  return c;
}

async function manda(r) {
  try { await document.fonts?.load?.("700 100px Oswald"); } catch { /* resta il carattere di sistema */ }
  return mandaImmagine(disegnaAnno(r), `Il mio ${r.anno}`);
}

export function AnnoView() {
  const { sessions, cardioLog, bwLog, profile, setView, todayKeyNow } = useAppContext();
  const oggi = todayKeyNow(), questo = Number(oggi.slice(0, 4));
  const [anno, setAnno] = useState(annoDaRaccontare(oggi) || questo);
  const [esito, setEsito] = useState(null);
  const [su, setSu] = useState(null); // il riquadro aperto
  const sessArr = useMemo(() => sessionsToArray(sessions), [sessions]);
  const r = useMemo(() => raccontaAnno({ anno, sessArr, sessions, cardioLog, bwLog, profile, oggi }), [anno, sessArr, sessions, cardioLog, bwLog, profile, oggi]);
  const primo = Math.min(questo, ...[...Object.keys(sessions), ...Object.keys(cardioLog || {})].map(k => Number(k.slice(0, 4))).filter(n => n > 2000));
  const freccia = (d, on) => <button onClick={() => { setAnno(anno + d); setEsito(null); }} disabled={!on} aria-label={d < 0 ? "Anno prima" : "Anno dopo"} style={{ width: 44, height: 44, padding: 0, border: "none", background: "transparent", color: ui.t2, fontSize: 26, fontFamily: "inherit", cursor: "pointer", opacity: on ? 1 : 0.25 }}>{d < 0 ? "‹" : "›"}</button>;
  const aperto = su && r && dettaglio(su, r);

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 400, background: "#08090A", maxWidth: 480, margin: "0 auto", overflowY: "auto", boxSizing: "border-box", padding: "calc(6px + env(safe-area-inset-top, 0px)) 16px calc(20px + env(safe-area-inset-bottom, 0px))" }}>
      <div style={{ display: "flex", alignItems: "center" }}>
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: "-0.02em", color: ui.t1, ...tabularNums }}>Il tuo {anno}</h1>
        {primo < questo && <span style={{ marginLeft: 4, whiteSpace: "nowrap" }}>{freccia(-1, anno > primo)}{freccia(1, anno < questo)}</span>}
        <button onClick={() => setView("dashboard")} aria-label="Chiudi" style={{ marginLeft: "auto", marginRight: -10, width: 44, height: 44, padding: 0, display: "grid", placeItems: "center", border: "none", background: "transparent", color: ui.t2, cursor: "pointer" }}><IconClose size={22} /></button>
      </div>
      {!r ? <p style={{ ...testo, padding: "30vh 0", textAlign: "center" }}>Nessun allenamento segnato nel {anno}.</p> : (
        <>
          <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
            <span style={cifra(84, LIME)}>{r.giorni}</span>
            <span style={{ fontSize: 17, fontWeight: 600, color: ui.t1, lineHeight: 1.25 }}>{r.giorni === 1 ? "giorno" : "giorni"} di allenamento{r.inCorso ? " finora" : ""}</span>
          </div>
          <Bilanciere perMese={r.perMese} />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8, marginTop: 12 }}>
            {riquadriAnno(r, { virgola }).map(v => <Riquadro key={v.t} v={v} onTap={v.id ? () => setSu(v.id) : null} />)}
          </div>
          <button onClick={async () => setEsito(await manda(r))} style={{ ...primario, minHeight: 48, fontSize: 15, marginTop: 14 }}>Condividi l'immagine</button>
          {esito === "scaricata" && <p role="status" style={{ ...testo, fontSize: 13, marginTop: 10, textAlign: "center" }}>Salvata nei Download.</p>}
          {esito === "errore" && <p role="status" style={{ ...testo, fontSize: 13, marginTop: 10, textAlign: "center", color: "#F0883E" }}>Non sono riuscito a creare l'immagine.</p>}
        </>
      )}
      {aperto && <Foglio titolo={aperto[0]} onClose={() => setSu(null)}><Righe voci={aperto[1]} /></Foglio>}
    </div>
  );
}
