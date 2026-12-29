// ─── IL TUO ANNO, DA SFOGLIARE ────────────────────────────────────────────────
// Una pagina per schermo, si scorre in su. L'ultima è un'immagine da mandare.
import { useMemo, useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { raccontaAnno, annoDaRaccontare } from "../lib/anno.js";
import { sessionsToArray } from "../lib/progressStats.js";
import { mandaImmagine } from "../lib/mandaImmagine.js";
import { nomeEn } from "../lib/nomiEsercizi.js";
import { virgola, primario, testo } from "../components/NutriBase.jsx";
import { IconClose } from "../components/icons.jsx";
import { ui, tabularNums } from "../lib/tokens.js";

const LIME = "#CFEF32";
const volte = n => `${n} ${n === 1 ? "volta" : "volte"}`;
const tonnellate = kg => (kg >= 10000 ? virgola(kg / 1000, 0) : virgola(kg / 1000, 1));

function Pagina({ sopra, grande, sotto, children }) {
  return (
    <section style={{ height: "100%", scrollSnapAlign: "start", scrollSnapStop: "always", boxSizing: "border-box", padding: "72px 28px 56px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
      <div style={{ fontSize: 20, fontWeight: 600, color: ui.t2, letterSpacing: "-0.01em" }}>{sopra}</div>
      <div style={{ fontFamily: "var(--font-display)", fontSize: "min(30vw, 128px)", lineHeight: 1.05, fontWeight: 700, color: LIME, overflowWrap: "anywhere", ...tabularNums }}>{grande}</div>
      <div style={{ fontSize: 20, fontWeight: 600, lineHeight: 1.4, color: ui.t1 }}>{sotto}</div>
      {children}
    </section>
  );
}
const Righe = ({ voci }) => (
  <div style={{ marginTop: 28 }}>
    {voci.filter(Boolean).map(([a, b]) => (
      <div key={a} style={{ display: "flex", gap: 14, alignItems: "baseline", padding: "13px 0", borderTop: `1px solid ${ui.hairline}`, fontSize: 17 }}>
        <span style={{ flex: 1, minWidth: 0, color: ui.t2 }}>{a}</span><span style={{ color: ui.t1, fontWeight: 650, textAlign: "right", ...tabularNums }}>{b}</span>
      </div>
    ))}
  </div>
);
function Mesi({ perMese }) {
  const max = Math.max(...perMese, 1);
  return (
    <div role="img" aria-label="Allenamenti mese per mese" style={{ display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: 5, alignItems: "end", marginTop: 32, textAlign: "center", fontSize: 13, color: ui.t2 }}>
      {perMese.map((n, i) => <div key={i}><div style={{ height: Math.max(3, n / max * 120), borderRadius: 5, background: n === max ? LIME : "#4E5A17", marginBottom: 6 }} />{"GFMAMGLASOND"[i]}</div>)}
    </div>
  );
}

// L'immagine: disegnata a mano su un canvas, 1080 × 1350
function disegnaAnno(r, crea = () => document.createElement("canvas")) {
  const c = crea(); c.width = 1080; c.height = 1350;
  const x = c.getContext("2d"), F = getComputedStyle(document.body).fontFamily || "sans-serif";
  const scrivi = (t, px, py, dim, colore, { peso = 700, f = F, allinea = "left", max = 920 } = {}) => {
    x.fillStyle = colore; x.textAlign = allinea; x.font = `${peso} ${dim}px ${f}`; x.fillText(t, px, py, max);
  };
  x.fillStyle = "#0B0C0D"; x.fillRect(0, 0, 1080, 1350);
  x.fillStyle = LIME; x.fillRect(80, 92, 72, 12);
  scrivi(`Il mio ${r.anno}`, 80, 190, 64, "#F2F3F5");
  scrivi(String(r.giorni), 74, 460, 270, LIME, { f: "Oswald, sans-serif" });
  scrivi("giorni di allenamento", 80, 530, 44, "#F2F3F5", { peso: 600 });
  const max = Math.max(...r.perMese, 1);
  r.perMese.forEach((n, i) => { const h = Math.max(6, n / max * 130); x.fillStyle = n === max ? LIME : "#4E5A17"; x.fillRect(80 + i * 78, 710 - h, 62, h); });
  const voci = [
    r.kg > 0 && [`${tonnellate(r.kg)} t`, "sollevate"],
    r.cardio && (r.cardio.km >= 1 ? [`${virgola(r.cardio.km, 0)} km`, "di cardio"] : [`${r.cardio.ore} h`, "di cardio"]),
    r.record > 0 && [String(r.record), r.record === 1 ? "record" : "record battuti"],
    r.fila > 1 && [String(r.fila), "settimane di fila"],
  ].filter(Boolean).slice(0, 4);
  voci.forEach(([v, n], i) => {
    const px = 80 + (i % 2) * 470, py = 870 + Math.floor(i / 2) * 175;
    scrivi(v, px, py, 92, "#F2F3F5", { f: "Oswald, sans-serif", peso: 600, max: 430 });
    scrivi(n, px, py + 48, 36, "#A3A9B1", { peso: 500, max: 430 });
  });
  if (r.preferito) scrivi(`Il più fatto: ${nomeEn(r.preferito.nome)}`, 80, 1235, 38, "#F2F3F5", { peso: 600 });
  scrivi("S&C", 1000, 1290, 34, "#8B9199", { allinea: "right" });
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
  const sessArr = useMemo(() => sessionsToArray(sessions), [sessions]);
  const r = useMemo(() => raccontaAnno({ anno, sessArr, sessions, cardioLog, bwLog, profile, oggi }), [anno, sessArr, sessions, cardioLog, bwLog, profile, oggi]);
  const primo = Math.min(questo, ...[...Object.keys(sessions), ...Object.keys(cardioLog || {})].map(k => Number(k.slice(0, 4))).filter(n => n > 2000));
  const freccia = (d, on) => <button onClick={() => { setAnno(anno + d); setEsito(null); }} disabled={!on} aria-label={d < 0 ? "Anno prima" : "Anno dopo"} style={{ width: 44, height: 44, border: "none", background: "transparent", color: ui.t1, fontSize: 26, fontFamily: "inherit", cursor: "pointer", opacity: on ? 1 : 0.2 }}>{d < 0 ? "‹" : "›"}</button>;

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 400, background: "#08090A", maxWidth: 480, margin: "0 auto" }}>
      <div style={{ position: "absolute", top: "calc(8px + env(safe-area-inset-top, 0px))", left: 12, right: 12, zIndex: 1, display: "flex", alignItems: "center" }}>
        {primo < questo ? <>{freccia(-1, anno > primo)}<span style={{ fontSize: 17, fontWeight: 700, color: ui.t1, ...tabularNums }}>{anno}</span>{freccia(1, anno < questo)}</> : <span style={{ paddingLeft: 16, fontSize: 17, fontWeight: 700, color: ui.t1 }}>{anno}</span>}
        <button onClick={() => setView("dashboard")} aria-label="Chiudi" style={{ marginLeft: "auto", width: 44, height: 44, border: "none", background: "transparent", color: ui.t2, cursor: "pointer" }}><IconClose size={22} /></button>
      </div>
      <div key={anno} style={{ height: "100%", overflowY: "auto", scrollSnapType: "y mandatory", overscrollBehavior: "contain" }}>
        {!r ? <Pagina sopra={`Nel ${anno}`} grande="0" sotto="Nessun allenamento segnato in quest'anno." /> : (
          <>
            <Pagina sopra={`Nel ${anno} ti sei allenato`} grande={r.giorni} sotto={r.giorni === 1 ? "giorno" : "giorni"}>
              <Mesi perMese={r.perMese} />
              <p style={{ ...testo, marginTop: 26, textAlign: "center" }}>Scorri verso l'alto</p>
            </Pagina>
            {r.kg > 0 && (
              <Pagina sopra="Hai sollevato" grande={tonnellate(r.kg)} sotto={<>tonnellate{r.paragone ? `, il peso di ${r.paragone}` : ""}</>}>
                <Righe voci={[["Allenamenti coi pesi", r.pesi], ["Serie", virgola(r.serie, 0)]]} />
              </Pagina>
            )}
            {(r.forza.length > 0 || r.record > 0) && (
              <Pagina sopra="Record battuti" grande={r.record} sotto={r.forza.length ? "Quanto sei salito, dalla prima volta dell'anno:" : "volte meglio di quanto avessi mai fatto"}>
                {r.forza.length > 0 && <Righe voci={r.forza.map(f => [nomeEn(f.nome), `+${virgola(f.piu)} kg`])} />}
              </Pagina>
            )}
            {r.cardio && (
              <Pagina sopra="Cardio" grande={r.cardio.km >= 1 ? virgola(r.cardio.km, 0) : r.cardio.ore || "<1"} sotto={r.cardio.km >= 1 ? "chilometri" : "ore"}>
                <Righe voci={[["Volte", r.cardio.sessioni], r.cardio.km >= 1 && ["Ore", r.cardio.ore || "meno di una"], ...r.cardio.tipi.map(t => [t.label, volte(t.sessioni)])]} />
              </Pagina>
            )}
            {r.salita && (
              <Pagina sopra="In salita hai fatto" grande={r.salita.metri.toLocaleString("it-IT")} sotto={<>metri di dislivello{r.salita.paragone ? `, ${r.salita.paragone}` : ""}</>}>
                <Righe voci={[...r.salita.tipi.map(t => [t.label, `${volte(t.sessioni)}, ${t.dislivello.toLocaleString("it-IT")} m`]), [r.salita.top.luogo ? `Uscita con più salita: ${r.salita.top.luogo}` : "Uscita con più salita", `${r.salita.top.metri.toLocaleString("it-IT")} m`]]} />
              </Pagina>
            )}
            <Pagina sopra="Il mese migliore" grande={r.mese.n} sotto={`${r.mese.n === 1 ? "giorno" : "giorni"} di allenamento a ${r.mese.nome}`}>
              <Righe voci={[r.preferito && ["Esercizio più fatto", nomeEn(r.preferito.nome)], r.preferito && ["Quante volte", r.preferito.n], ["Il tuo giorno", r.giorno.nome], r.fila > 1 && ["Settimane di fila", r.fila]]} />
            </Pagina>
            <Pagina sopra={r.inCorso ? "E l'anno non è finito" : "Bel lavoro"} grande={anno} sotto="Mandalo a chi vuoi: è un'immagine coi numeri principali.">
              <button onClick={async () => setEsito(await manda(r))} style={{ ...primario, marginTop: 28 }}>Condividi l'immagine</button>
              {esito === "scaricata" && <p role="status" style={{ ...testo, marginTop: 12 }}>Salvata nei Download.</p>}
              {esito === "errore" && <p role="status" style={{ ...testo, marginTop: 12, color: "#F0883E" }}>Non sono riuscito a creare l'immagine.</p>}
              <button onClick={() => setView("dashboard")} style={{ ...primario, marginTop: 8, background: "#26282D", color: ui.t1, fontSize: 15, fontWeight: 600 }}>Torna a Progressi</button>
            </Pagina>
          </>
        )}
      </div>
    </div>
  );
}
