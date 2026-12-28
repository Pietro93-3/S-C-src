// ─── PROGRESSI · FORZA ────────────────────────────────────────────────────────
// Sei alzate in fila, con un numero solo ciascuna: sto salendo o no? Toccandone
// una si apre la sua storia. I conti stanno in lib/statsAlzate.js.
import { useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { Traguardi } from "./Traguardi.jsx";
import { CampoNumero } from "./CampoNumero.jsx";
import { TermineTecnico } from "./Glossario.jsx";
import { BilancioTitano } from "./BilancioTitano.jsx";
import { LevelBar } from "./ProgressCharts.jsx";
import { GraficoCarichi } from "./GraficiConfronto.jsx";
import { PaginaInterna, RigaPagina, Segmento, card, field, lbl, testo, titolo, virgola, conSegno } from "./NutriBase.jsx";
import { classifyLift, LEVEL_LABELS } from "../data/strengthStandards.js";
import { equilibrioAlzate } from "../lib/statsForza.js";
import { verdettoForza } from "../lib/statsAlzate.js";
import { nomeEn, corrisponde } from "../lib/nomiEsercizi.js";
import { giorniPrima, giorniTra } from "../lib/dateKeys.js";
import { ui } from "../lib/tokens.js";

const ARANCIO = "#E98B5B";
const dataBreve = k => new Date(k + "T00:00:00").toLocaleDateString("it-IT", { day: "numeric", month: "short" });
const settimane = n => `${n} ${n === 1 ? "settimana" : "settimane"}`;

// Trazioni e dip si leggono in zavorra: è il disco che si aggancia alla cintura
const zavorraDi = (a, v) => Math.max(0, Math.round((v - a.peso) * 2) / 2);
export function valoreTesto(a, v = a.valore) {
  if (!(v > 0)) return "—";
  if (a.metrica === "rip") return `${v} rip`;
  if (a.metrica === "sec") return `${v} s`;
  if (a.zavorra) return a.peso > 0 ? (zavorraDi(a, v) > 0 ? `+${virgola(zavorraDi(a, v))} kg` : "corpo libero") : "—";
  return `${virgola(v)} kg`;
}
const unita = a => (a.metrica === "rip" ? "rip" : a.metrica === "sec" ? "s" : "kg");

function statoTesto(a) {
  if (!(a.valore > 0)) return a.zavorra && !(a.peso > 0) && a.ultima ? "segna il tuo peso in Nutrizione" : "nessuna serie ancora";
  if (a.daProfilo) return "dal tuo profilo";
  if (a.stato === "assente") return `non la fai da ${settimane(Math.floor(a.giorniDaUltima / 7))}`;
  if (a.stato === "ferma") return `ferma da ${settimane(a.settimaneFerma)}`;
  if (a.stato === "calo") return "in calo";
  return null;
}
const daSmuovere = a => a.stato === "ferma" || a.stato === "calo";

function Andamento({ punti, colore }) {
  if (punti.length < 2) return <span aria-hidden="true" />;
  const v = punti.map(p => p.v), min = Math.min(...v), max = Math.max(...v), span = max - min || 1;
  const t0 = punti[0].data, tot = Math.max(1, giorniTra(t0, punti.at(-1).data));
  const pts = punti.map(p => `${(2 + giorniTra(t0, p.data) / tot * 68).toFixed(1)},${(max === min ? 15 : 26 - (p.v - min) / span * 21).toFixed(1)}`).join(" ");
  return <svg width="72" height="30" viewBox="0 0 72 30" aria-hidden="true"><polyline points={pts} fill="none" stroke={colore} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

// "110 kg × 5, 5, 5": le serie di una seduta, raccolte finché il carico non cambia
export function testoSeduta(serie, zavorra) {
  const gruppi = [];
  for (const s of serie) {
    const u = gruppi.at(-1), tempo = s.sec > 0, n = tempo ? s.sec : s.reps;
    if (u && u.kg === s.kg && u.tempo === tempo) u.n.push(n); else gruppi.push({ kg: s.kg, tempo, n: [n] });
  }
  return gruppi.map(g => `${g.kg > 0 ? `${zavorra ? "+" : ""}${virgola(g.kg)} kg × ` : ""}${g.n.join(", ")}${g.tempo ? " s" : g.kg > 0 ? "" : " rip"}`).join(" · ");
}

// I punti di un periodo, più quello che valeva quando il periodo comincia
function puntiDal(a, oggi, giorni) {
  if (!giorni) return a.punti;
  const dal = giorniPrima(oggi, giorni);
  return a.punti.filter(p => p.data >= dal);
}

function RigaAlzata({ a, sotto, oggi, onApri }) {
  const stato = statoTesto(a), arancio = daSmuovere(a);
  const vuota = !(a.valore > 0);
  // Senza sedute non c'è una storia da aprire: è una riga, non un tasto spento
  const apribile = a.punti.length > 0, Riga = apribile ? "button" : "div";
  return (
    <Riga {...(apribile ? { onClick: onApri } : null)}
      style={{ width: "100%", minHeight: 72, boxSizing: "border-box", display: "grid", gridTemplateColumns: "minmax(0, 1fr) 72px auto", alignItems: "center", gap: 12, border: "none", borderTop: `1px solid ${ui.hairline}`, background: "transparent", padding: "8px 0", textAlign: "left", color: ui.t1, cursor: apribile ? "pointer" : "default", fontFamily: "inherit" }}>
      <span style={{ minWidth: 0 }}>
        <span style={{ display: "block", fontSize: 15, fontWeight: 600, color: vuota ? ui.t2 : ui.t1 }}>{nomeEn(a.nome)}</span>
        {(stato || sotto) && <span style={{ display: "block", marginTop: 3, fontSize: 15, color: arancio ? ARANCIO : ui.t2 }}>{stato || sotto}</span>}
      </span>
      <Andamento punti={puntiDal(a, oggi, 90)} colore={arancio ? ARANCIO : a.stato === "assente" ? ui.t2 : ui.accent} />
      <span style={{ textAlign: "right", minWidth: 78 }}>
        <span style={{ display: "block", fontSize: a.zavorra && valoreTesto(a) === "corpo libero" ? 15 : 20, fontWeight: 700, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", color: vuota ? ui.t2 : ui.t1 }}>{valoreTesto(a)}</span>
        {a.delta != null && a.stato !== "assente" && (
          <span style={{ display: "block", marginTop: 2, fontSize: 15, color: arancio ? ARANCIO : a.delta > 0 ? ui.accent : ui.t2 }}>
            {a.delta === 0 ? "come prima" : `${conSegno(a.delta)} ${unita(a)}`}
          </span>
        )}
      </span>
    </Riga>
  );
}

const PERIODI = [[30, "1 mese"], [90, "3 mesi"], [365, "1 anno"], [0, "Tutto"]];

function Grafico({ a, punti }) {
  if (punti.length < 2) return <p style={{ ...testo, padding: "34px 0", textAlign: "center" }}>In questo periodo c'è una seduta sola: serve almeno la seconda per vedere l'andamento.</p>;
  const mostra = v => (a.zavorra ? Math.round((v - a.peso) * 2) / 2 : v);
  const v = punti.map(p => mostra(p.v));
  let min = Math.min(...v), max = Math.max(...v);
  const margine = Math.max((max - min) * 0.15, a.metrica === "kg" ? 1.5 : 1);
  min -= margine; max += margine;
  const t0 = punti[0].data, tot = Math.max(1, giorniTra(t0, punti.at(-1).data));
  const x = d => 4 + giorniTra(t0, d) / tot * 296, y = n => 16 + (max - n) / (max - min) * 108;
  const tacche = [max - margine, (max + min) / 2, min + margine].filter((n, i, t) => !i || Math.round(n) !== Math.round(t[i - 1]));
  const date = [0, 0.5, 1].map(f => giorniPrima(t0, -Math.round(tot * f)));
  return (
    <svg viewBox="0 0 350 150" width="100%" style={{ display: "block" }} role="img"
      aria-label={`Da ${valoreTesto(a, punti[0].v)} a ${valoreTesto(a, punti.at(-1).v)}`}>
      {tacche.map(n => (
        <g key={n}>
          <line x1="0" y1={y(n)} x2="306" y2={y(n)} stroke="#1F2126" />
          <text x="314" y={y(n) + 4.5} fontSize="13" fill={ui.t2}>{a.zavorra ? conSegno(n, 0) : virgola(n, 0)}</text>
        </g>
      ))}
      <polyline points={punti.map(p => `${x(p.data).toFixed(1)},${y(mostra(p.v)).toFixed(1)}`).join(" ")} fill="none" stroke={ui.accent} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={x(punti.at(-1).data)} cy={y(v.at(-1))} r="5" fill={ui.accent} />
      {date.map((d, i) => <text key={i} x={[4, 152, 300][i]} y="146" fontSize="13" fill={ui.t2} textAnchor={["start", "middle", "end"][i]}>{dataBreve(d)}</text>)}
    </svg>
  );
}

function Numero({ v, sotto }) {
  return <div><div style={{ fontSize: 20, fontWeight: 700, color: ui.t1, fontVariantNumeric: "tabular-nums" }}>{v}</div><div style={{ marginTop: 3, fontSize: 15, color: ui.t2 }}>{sotto}</div></div>;
}

function Dettaglio({ a, oggi, indietro, onIndietro, onGiorno }) {
  const [periodo, setPeriodo] = useState(90);
  const [cosa, setCosa] = useState("max");
  const zav = a.zavorra ? zavorraDi(a, a.valore) : 0;
  const g = a.giorniDaUltima;
  return (
    <PaginaInterna indietro={indietro} nome={nomeEn(a.nome)} onIndietro={onIndietro}>
      <div style={{ display: "flex", alignItems: "baseline", flexWrap: "wrap", gap: "2px 10px", marginTop: -6, marginBottom: 18 }}>
        <span style={{ fontSize: 48, lineHeight: 1.05, fontWeight: 700, letterSpacing: "-0.03em", color: ui.t1 }}>
          {a.zavorra ? `+${virgola(zav)}` : virgola(a.valore)}
        </span>
        <span style={{ fontSize: 15, color: ui.t2 }}>
          {a.metrica === "rip" ? "ripetizioni di fila" : a.metrica === "sec" ? "secondi" : a.zavorra ? `kg di zavorra, ${virgola(a.valore)} col corpo` : "kg, massimale stimato"}
        </span>
      </div>
      {a.daProfilo && <p style={{ ...testo, marginBottom: 14 }}>Questo numero viene dal tuo profilo. Con una serie da 1 a 6 ripetizioni lo calcolo da quello che fai.</p>}
      {a.metrica === "kg" && a.carichi.length > 0 && <div style={{ marginBottom: 16 }}><Segmento valore={cosa} onChange={setCosa} opzioni={[["max", "Massimale"], ["carichi", "Carichi"]]} etichetta="Cosa mostra il grafico" /></div>}
      {cosa === "carichi" ? (
        <>
          <p style={{ ...testo, marginBottom: 10 }}>La serie più pesante di ogni seduta.</p>
          <GraficoCarichi punti={a.carichi.filter(c => !periodo || c.data >= giorniPrima(oggi, periodo))} zavorra={a.zavorra} />
        </>
      ) : <Grafico a={a} punti={puntiDal(a, oggi, periodo)} />}
      <div role="group" aria-label="Periodo" style={{ marginTop: 10, display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 6 }}>
        {PERIODI.map(([v, l]) => (
          <button key={v} onClick={() => setPeriodo(v)} aria-pressed={periodo === v}
            style={{ height: 44, border: "none", borderRadius: 12, background: periodo === v ? "#1F2126" : "transparent", color: periodo === v ? ui.t1 : ui.t2, fontSize: 15, fontWeight: periodo === v ? 600 : 500, cursor: "pointer", fontFamily: "inherit" }}>{l}</button>
        ))}
      </div>
      <div style={{ marginTop: 20, display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 12 }}>
        {a.record && <Numero v={valoreTesto(a, a.record.valore)} sotto={`record, ${dataBreve(a.record.data)}`} />}
        {a.metrica === "kg" && a.peso > 0 && <Numero v={`${virgola(a.valore / a.peso, 2)}×`} sotto="il tuo peso" />}
        {g != null && <Numero v={g === 0 ? "oggi" : g === 1 ? "ieri" : `${g} giorni`} sotto={g > 1 ? "dall'ultima volta" : "ultima volta"} />}
      </div>
      {a.ultime.length > 0 && (
        <>
          <h2 style={{ ...titolo, margin: "26px 0 6px" }}>Le ultime volte</h2>
          {a.ultime.map(u => (
            <button key={u.data} onClick={() => onGiorno(u.data)} aria-label={`${dataBreve(u.data)}, apri nel diario`}
              style={{ width: "100%", minHeight: 52, boxSizing: "border-box", display: "flex", alignItems: "center", gap: 10, border: "none", borderTop: `1px solid ${ui.hairline}`, background: "transparent", padding: "8px 0", textAlign: "left", fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>
              <span style={{ width: 62, flexShrink: 0, color: ui.t2 }}>{u.data === oggi ? "oggi" : dataBreve(u.data)}</span>
              <span style={{ flex: 1, minWidth: 0, lineHeight: 1.45, fontWeight: 600, color: ui.t1, fontVariantNumeric: "tabular-nums" }}>{testoSeduta(u.serie, a.zavorra)}</span>
              <span aria-hidden="true" style={{ color: ui.t2, fontSize: 20 }}>›</span>
            </button>
          ))}
          <h2 style={{ ...titolo, margin: "26px 0 6px" }}>Quanto ci lavori</h2>
          <div style={{ minHeight: 58, display: "flex", alignItems: "center", gap: 10, borderTop: `1px solid ${ui.hairline}`, fontSize: 15 }}>
            <span style={{ flex: 1 }}><span style={{ display: "block", color: ui.t1 }}>Ultime 4 settimane</span><span style={{ color: ui.t2 }}>{a.lavoro.prima == null ? "prima non la facevi" : `${a.lavoro.prima} nelle 4 prima`}</span></span>
            <span style={{ fontWeight: 600, color: ui.t1 }}>{a.lavoro.ora} serie</span>
          </div>
          {daSmuovere(a) && a.lavoro.prima > 0 && a.lavoro.ora < a.lavoro.prima * 0.8 && <p style={{ ...testo, marginTop: 6 }}>Ne fai meno di prima: può essere anche per questo che non sale.</p>}
        </>
      )}
      {a.serie.length > 0 && (
        <>
          <h2 style={{ ...titolo, margin: "26px 0 6px" }}>Le tue serie migliori</h2>
          {a.serie.map(s => (
            <div key={s.reps} style={{ minHeight: 48, display: "flex", alignItems: "center", borderTop: `1px solid ${ui.hairline}`, fontSize: 15 }}>
              <span style={{ flex: 1, color: ui.t2 }}>{s.reps} {s.reps === 1 ? "ripetizione" : "ripetizioni"}</span>
              <span style={{ fontWeight: 600, color: ui.t1 }}>{a.zavorra ? (s.kg > 0 ? `+${virgola(s.kg)} kg` : "corpo libero") : `${virgola(s.kg)} kg`}</span>
              <span style={{ width: 78, textAlign: "right", fontSize: 15, color: ui.t2 }}>{dataBreve(s.data)}</span>
            </div>
          ))}
        </>
      )}
    </PaginaInterna>
  );
}

function Altri({ altri, oggi, onApri, onIndietro }) {
  const [cerca, setCerca] = useState("");
  const v = altri.filter(a => !cerca.trim() || corrisponde(a.nome, cerca));
  return (
    <PaginaInterna indietro="Forza" nome="Altri esercizi" onIndietro={onIndietro}>
      {altri.length > 6 && <input value={cerca} onChange={e => setCerca(e.target.value)} placeholder="Cerca un esercizio" aria-label="Cerca un esercizio" style={{ ...field, height: 48, marginBottom: 14 }} />}
      {v.map(a => <RigaAlzata key={a.chiave} a={a} oggi={oggi} onApri={() => onApri(a.chiave)} />)}
      {!v.length && <p style={testo}>{altri.length ? "Nessun esercizio con questo nome." : "Qui compaiono gli altri esercizi del diario, dopo la prima serie."}</p>}
    </PaginaInterna>
  );
}

function Livello({ alzate, peso, ctx, onIndietro }) {
  const { profile, setProfile, pesoAMano } = ctx;
  const bw = peso || 75, eta = Number(profile?.age) || 25, sesso = profile?.sex || "M";
  const v = Object.fromEntries(alzate.map(a => [a.chiave, a.valore]));
  const tre = alzate.filter(a => ["squat", "bench", "dead"].includes(a.chiave) && a.valore > 0);
  const totale = tre.reduce((t, a) => t + a.valore, 0);
  const equilibrio = equilibrioAlzate({ squat: v.squat, bench: v.bench, dead: v.dead });
  const scrivi = (k, x) => setProfile(p => ({ ...p, [k]: x > 0 ? x : p[k] }));
  return (
    <PaginaInterna indietro="Forza" nome="Livello ed equilibrio" onIndietro={onIndietro}>
      {!tre.length && <p style={testo}>Servono squat, bench press o deadlift: basta una serie da 1 a 6 ripetizioni.</p>}
      {tre.map(a => {
        const c = classifyLift(a.valore, bw, sesso, eta, a.chiave);
        const manca = c.next ? Math.round((c.next - a.valore) * 2) / 2 : 0;
        return (
          <div key={a.chiave} style={{ marginBottom: 20 }}>
            <div style={{ display: "flex", alignItems: "baseline", marginBottom: 8 }}>
              <span style={{ ...titolo, fontSize: 15, flex: 1 }}>{nomeEn(a.nome)}</span>
              <span style={{ fontSize: 15, color: ui.t1 }}>{c.label}</span>
            </div>
            <LevelBar pct={c.pct} color={ui.accent} />
            <p style={{ ...testo, marginTop: 6 }}>{virgola(a.valore)} kg{c.next ? `. A ${virgola(manca)} kg da ${LEVEL_LABELS[Math.min(c.idx + 1, 3)]}` : ". Livello massimo"}</p>
          </div>
        );
      })}
      {tre.length === 3 && <p style={{ ...testo, fontSize: 15, color: ui.t1 }}>Totale: <b>{virgola(totale)} kg</b>, {virgola(totale / bw, 2)} volte il tuo peso.</p>}
      {equilibrio.length > 0 && (
        <>
          <h2 style={{ ...titolo, margin: "26px 0 6px" }}>Equilibrio</h2>
          {equilibrio.map(r => (
            <div key={r.id} style={{ minHeight: 58, display: "flex", alignItems: "center", gap: 10, borderTop: `1px solid ${ui.hairline}` }}>
              <span style={{ flex: 1 }}><span style={{ display: "block", fontSize: 15, color: ui.t1 }}>{r.label}</span><span style={{ fontSize: 15, color: ui.t2 }}>{virgola(r.valore, 2)}, di solito {virgola(r.atteso, 2)}</span></span>
              <span style={{ fontSize: 15, color: r.stato.id === "indietro" ? ARANCIO : ui.t1 }}>{r.stato.label}</span>
            </div>
          ))}
        </>
      )}
      <h2 style={{ ...titolo, margin: "28px 0 12px" }}>Il tuo profilo</h2>
      <div style={{ ...card, padding: 16 }}>
        <label><span style={lbl}>Nome</span><input type="text" maxLength={30} value={profile?.name || ""} placeholder="Il tuo nome" onChange={e => setProfile(p => ({ ...p, name: e.target.value }))} style={field} /></label>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10, marginTop: 12 }}>
          <label><span style={lbl}>Sesso</span><select value={sesso} onChange={e => setProfile(p => ({ ...p, sex: e.target.value }))} style={field}><option value="M">M</option><option value="F">F</option></select></label>
          <label><span style={lbl}>Età</span><CampoNumero value={profile?.age || ""} onChange={e => scrivi("age", Math.round(Number(e.target.value)))} style={field} /></label>
          <label><span style={lbl}>Peso (kg)</span><CampoNumero value={profile?.weight || ""} onChange={e => scrivi("weight", Number(e.target.value))} onBlur={() => pesoAMano(profile?.weight)} style={field} /></label>
        </div>
      </div>
    </PaginaInterna>
  );
}

export function ProgForza({ alzate, oggi }) {
  const ctx = useAppContext();
  const { profile } = ctx;
  const [pagina, setPagina] = useState(null);   // "altri" | "livello" | { chiave, da }
  const { principali, altri, peso } = alzate;

  if (pagina === "livello") return <Livello alzate={principali} peso={peso} ctx={ctx} onIndietro={() => setPagina(null)} />;
  if (pagina === "altri") return <Altri altri={altri} oggi={oggi} onIndietro={() => setPagina(null)} onApri={chiave => setPagina({ chiave, da: "altri" })} />;
  if (pagina) {
    const a = [...principali, ...altri].find(x => x.chiave === pagina.chiave);
    if (a) return <Dettaglio key={a.chiave} a={a} oggi={oggi} indietro={pagina.da ? "Altri esercizi" : "Forza"} onIndietro={() => setPagina(pagina.da || null)}
      onGiorno={k => { ctx.setSelectedDay(k); ctx.setView("calendar"); }} />;
  }

  const verdetto = verdettoForza(principali, nomeEn);
  const sotto = a => {
    if (a.zavorra) return a.peso > 0 ? `${virgola(a.valore)} kg col corpo` : null;
    if (a.chiave === "military") return a.peso > 0 ? `${virgola(a.valore / a.peso, 2)} volte il tuo peso` : null;
    const c = classifyLift(a.valore, peso || 75, profile?.sex || "M", Number(profile?.age) || 25, a.chiave);
    const manca = c.next ? c.next - a.valore : 0;
    return manca > 0 && manca < 10 ? `a ${virgola(manca)} kg da ${LEVEL_LABELS[Math.min(c.idx + 1, 3)]}` : c.label === "—" ? null : c.label;
  };
  return (
    <>
      <BilancioTitano />
      <h1 style={{ margin: 0, fontSize: 26, lineHeight: 1.25, fontWeight: 700, letterSpacing: "-0.02em", color: ui.t1 }}>{verdetto?.testo || "I tuoi massimali"}</h1>
      <p style={{ ...testo, fontSize: 15, marginTop: 6 }}>
        {!verdetto ? "Dopo due sedute della stessa alzata ti dico se stai salendo."
          : verdetto.daSmuovere.length ? `Da smuovere: ${verdetto.daSmuovere.join(", ")}.` : "Continua così."}
      </p>
      <div style={{ margin: "16px 0 6px", display: "flex", justifyContent: "space-between", fontSize: 15, color: ui.t2 }}>
        <TermineTecnico termine="1RM">Massimale stimato</TermineTecnico><span>ultimi 3 mesi</span>
      </div>
      {principali.map(a => <RigaAlzata key={a.chiave} a={a} sotto={sotto(a)} oggi={oggi} onApri={() => setPagina({ chiave: a.chiave })} />)}
      <Traguardi tipo="forza" alzate={alzate} oggi={oggi} />
      <div style={{ borderTop: `1px solid ${ui.hairline}`, marginTop: 24 }}>
        <RigaPagina label="Tutti gli altri esercizi" valore={altri.length || null} onClick={() => setPagina("altri")} />
        <RigaPagina label="Fai un test dei massimali" onClick={() => ctx.setView("testmax")} />
        <RigaPagina label="Livello ed equilibrio" onClick={() => setPagina("livello")} ultima />
      </div>
    </>
  );
}
