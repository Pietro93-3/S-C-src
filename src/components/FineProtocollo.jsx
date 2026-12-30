// ─── FINE DEL PROTOCOLLO ──────────────────────────────────────────────────────
// La riga nel diario di oggi e la pagina con com'è andata (lib/fineProtocollo.js)
import { useMemo, useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { Riga } from "./AvvisoCopia.jsx";
import { Indietro, Conferma, secondario, it } from "./ProtocolloPezzi.jsx";
import { protocolloFinito, raccontaProtocollo, protocolliFatti, confrontaProtocolli, comeStato } from "../lib/fineProtocollo.js";
import { getProtocollo } from "../data/protocols.js";
import { nomeEn } from "../lib/nomiEsercizi.js";
import { oggiChiave } from "../lib/dateKeys.js";
import { card, btnPrimary, titoloPasso, sottotitoloPasso, sectionLabel } from "../lib/stiliSetup.js";
import { ui, tabularNums } from "../lib/tokens.js";

const CHIAVE = "sc_fine_vista";
const segno = st => `${st.protocolloId}|${st.inizio || st.startDate}`;
const vista = st => { try { return localStorage.getItem(CHIAVE) === segno(st); } catch { return false; } };

export function AvvisoFine() {
  const { sessions, protocolState: st, setView, setPaginaProtocolli } = useAppContext();
  const [zitta, setZitta] = useState(false);
  const finito = useMemo(() => protocolloFinito(sessions, st, oggiChiave()), [sessions, st]);
  if (!finito || zitta || vista(st)) return null;
  const via = () => { try { localStorage.setItem(CHIAVE, segno(st)); } catch { /* si rivede domani */ } setZitta(true); };
  return <Riga testo={<span style={{ color: ui.t1 }}>Hai finito «{getProtocollo(st.protocolloId)?.nome || "il protocollo"}»</span>} azione="Com'è andato" chiudi="Chiudi"
    onAzione={() => { via(); setPaginaProtocolli({ id: "fine" }); setView("feedback"); }} onChiudi={via} />;
}

const serie = x => (x.tipo === "kg" ? `${it(x.kg)} kg × ${x.reps}` : x.tipo === "sec" ? `${x.sec} s` : `${x.reps} rip.`);
const quanto = e => (!e.meglio ? "" : e.kg > 0 ? `+${it(e.kg)} kg` : e.reps > 0 ? `+${e.reps} rip.` : e.sec > 0 ? `+${e.sec} s` : "");

const data = k => new Date(k + "T12:00:00").toLocaleDateString("it-IT", { day: "numeric", month: "short", year: "numeric" });
export const nomeProtocollo = id => getProtocollo(id)?.nome || "Protocollo eliminato";
export const periodo = r => `${data(r.da)} – ${data(r.a)}`;

function Righe({ lista, destra, quante = 8 }) {
  const [tutti, setTutti] = useState(false);
  const mostra = tutti ? lista : lista.slice(0, quante);
  return (
    <div style={{ ...card, padding: "4px 18px" }}>
      {mostra.map((e, i) => (
        <div key={e.nome} style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 58, padding: "6px 0", boxSizing: "border-box", borderTop: i ? `1px solid ${ui.hairline}` : "none" }}>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontSize: 15, color: ui.t1 }}>{nomeEn(e.nome)}</span>
            <span style={{ display: "block", fontSize: 13, color: ui.t2, marginTop: 1, ...tabularNums }}>{serie(e.prima)} → {serie(e.poi)}</span>
          </span>
          {destra(e)}
        </div>
      ))}
      {lista.length > mostra.length && <button onClick={() => setTutti(true)} style={{ ...secondario, width: "100%", background: "transparent", color: ui.t2, borderTop: `1px solid ${ui.hairline}`, borderRadius: 0 }}>Mostra gli altri {lista.length - mostra.length}</button>}
    </div>
  );
}
const valore = { fontSize: 15, fontWeight: 650, color: ui.accent, whiteSpace: "nowrap", ...tabularNums };

// Contro un protocollo di prima: i massimali che valgono le serie migliori, non i kg sul
// bilanciere, perché due protocolli diversi hanno ripetizioni diverse.
function Confronto({ run, prima }) {
  const { sessions, profile, bwLog, cardioLog } = useAppContext();
  const [scelto, setScelto] = useState(0);
  const lista = useMemo(() => prima.map(r => ({ r, c: confrontaProtocolli(sessions, r, run, { profile, bwLog, cardioLog }) })).filter(x => x.c).slice(0, 4), [prima, run, sessions, profile, bwLog, cardioLog]);
  if (!lista.length) return null;
  const { r, c } = lista[Math.min(scelto, lista.length - 1)], n = c.esercizi.length;
  const u = { kg: " kg", reps: " rip.", sec: " s" };
  const altre = [["Allenamenti a settimana", c.prima.allenamenti, c.poi.allenamenti, ""], ...(c.prima.minuti || c.poi.minuti ? [["Cardio a settimana", c.prima.minuti, c.poi.minuti, " min"]] : []), ...(c.peso ? [["Peso", ...c.peso, " kg"]] : [])];
  return (
    <>
      <div style={{ fontSize: 20, fontWeight: 700, color: ui.t1, letterSpacing: "-0.02em", marginTop: 28 }}>Rispetto a «{nomeProtocollo(r.id)}»</div>
      <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5, margin: "2px 0 12px" }}>{periodo(r)}</div>
      {lista.length > 1 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 12 }}>
          {lista.map((x, i) => <button key={x.r.da} aria-pressed={x.r === r} aria-label={`Confronta con ${nomeProtocollo(x.r.id)}, ${periodo(x.r)}`} onClick={() => setScelto(i)} style={{ minHeight: 44, padding: "0 14px", borderRadius: 999, border: "none", background: x.r === r ? ui.accent : ui.card2, color: x.r === r ? "#1a1a00" : ui.t1, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>{nomeProtocollo(x.r.id)}</button>)}
        </div>
      )}
      <div style={{ ...card, fontSize: 17, fontWeight: 650, color: ui.t1, lineHeight: 1.4 }}>
        {c.meglio ? `Migliorato in ${c.meglio} ${c.meglio === 1 ? "esercizio" : "esercizi"} su ${n}` : "Nessun esercizio migliorato"}
        {(c.pari > 0 || c.peggio > 0) && <div style={{ fontSize: 13, fontWeight: 400, color: ui.t2, marginTop: 2 }}>{[c.pari && `${c.pari} ${c.pari === 1 ? "uguale" : "uguali"}`, c.peggio && `${c.peggio} in calo`].filter(Boolean).join(", ")}</div>}
      </div>
      <div style={{ ...sectionLabel, marginTop: 18 }}>La serie migliore, e quanto vale di massimale</div>
      <Righe lista={c.esercizi} destra={e => <span style={{ ...valore, color: e.delta > 0 ? ui.accent : ui.t2 }}>{e.delta === 0 ? "uguale" : `${e.delta > 0 ? "+" : "−"}${it(Math.abs(e.delta))}${u[e.tipo]}`}</span>} />
      <div style={{ ...card, padding: "4px 18px" }}>
        {altre.map(([t, a, b, m], i) => (
          <div key={t} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, minHeight: 46, fontSize: 15, color: ui.t2, borderTop: i ? `1px solid ${ui.hairline}` : "none" }}><span>{t}</span><span style={{ color: ui.t1, whiteSpace: "nowrap", ...tabularNums }}>{it(a)} → {it(b)}{m}</span></div>
        ))}
      </div>
    </>
  );
}

// `run`: uno di quelli fatti (protocolliFatti). Senza, è quello appena finito.
export function PaginaFine({ run, indietro, rifai }) {
  const { sessions, protocolState, cancellaProtocollo } = useAppContext();
  const fatti = useMemo(() => protocolliFatti(sessions), [sessions]);
  const st = useMemo(() => (run ? comeStato(run) : protocolState), [run, protocolState]);
  const r = useMemo(() => (st ? raccontaProtocollo(sessions, st) : null), [sessions, st]);
  const questo = run ? fatti.find(x => x.id === run.id && x.inizio === run.inizio) : fatti.filter(x => x.id === st?.protocolloId).at(-1);
  const prima = useMemo(() => (questo ? fatti.filter(x => x.a < questo.da).reverse() : []), [fatti, questo]);
  if (!r) return null;
  return (
    <>
      <Indietro onClick={indietro} />
      <div style={{ ...titoloPasso, marginTop: 6 }}>{nomeProtocollo(st.protocolloId)}</div>
      <div style={sottotitoloPasso}>{run ? periodo(run) : "Finito. Ecco com'è andato."}</div>
      <div style={{ ...card, display: "flex", gap: 12 }}>
        {[[r.fatte, `${r.fatte === 1 ? "allenamento" : "allenamenti"} su ${r.pianificate}`], ...(r.minuti ? [[r.minuti, "minuti di cardio"]] : [])].map(([n, t]) => (
          <div key={t} style={{ flex: 1 }}>
            <div style={{ fontSize: 34, fontWeight: 700, color: ui.t1, letterSpacing: "-0.03em", ...tabularNums }}>{n}</div>
            <div style={{ fontSize: 13, color: ui.t2 }}>{t}</div>
          </div>
        ))}
      </div>
      {r.esercizi.length > 0 && <>
        <div style={{ ...sectionLabel, marginTop: 20 }}>Prima settimana → la migliore dopo</div>
        <Righe lista={r.esercizi} destra={e => <span style={valore}>{quanto(e)}</span>} />
      </>}
      {questo && <Confronto run={questo} prima={prima} />}
      {!run && <>
        {rifai && <button onClick={rifai} style={{ ...btnPrimary, marginTop: 10 }}>Rifallo con qualcosa in più</button>}
        <Conferma conferma="Lo chiudo?" onConferma={() => { indietro(); cancellaProtocollo(); }} stile={{ width: "100%", marginTop: 8, color: ui.t1 }}>Chiudi il protocollo</Conferma>
        <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5, marginTop: 10 }}>Chiudendolo resta fra i tuoi protocolli, gli allenamenti fatti restano nel diario e questa pagina la ritrovi in «Protocolli fatti».</div>
      </>}
    </>
  );
}
