// ─── FINE DEL PROTOCOLLO ──────────────────────────────────────────────────────
// La riga nel diario di oggi e la pagina con com'è andata (lib/fineProtocollo.js)
import { useMemo, useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { Riga } from "./AvvisoCopia.jsx";
import { Indietro, Conferma, secondario, it } from "./ProtocolloPezzi.jsx";
import { protocolloFinito, raccontaProtocollo } from "../lib/fineProtocollo.js";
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

export function PaginaFine({ indietro, rifai }) {
  const { sessions, protocolState: st, cancellaProtocollo } = useAppContext();
  const [tutti, setTutti] = useState(false);
  const r = useMemo(() => (st ? raccontaProtocollo(sessions, st) : null), [sessions, st]);
  if (!r) return null;
  const mostra = tutti ? r.esercizi : r.esercizi.slice(0, 8);
  return (
    <>
      <Indietro onClick={indietro} />
      <div style={{ ...titoloPasso, marginTop: 6 }}>{getProtocollo(st.protocolloId)?.nome || "Protocollo"}</div>
      <div style={sottotitoloPasso}>Finito. Ecco com'è andato.</div>
      <div style={{ ...card, display: "flex", gap: 12 }}>
        {[[r.fatte, `${r.fatte === 1 ? "allenamento" : "allenamenti"} su ${r.pianificate}`], ...(r.minuti ? [[r.minuti, "minuti di cardio"]] : [])].map(([n, t]) => (
          <div key={t} style={{ flex: 1 }}>
            <div style={{ fontSize: 34, fontWeight: 700, color: ui.t1, letterSpacing: "-0.03em", ...tabularNums }}>{n}</div>
            <div style={{ fontSize: 13, color: ui.t2 }}>{t}</div>
          </div>
        ))}
      </div>
      {mostra.length > 0 && <>
        <div style={{ ...sectionLabel, marginTop: 20 }}>Prima settimana → la migliore dopo</div>
        <div style={{ ...card, padding: "4px 18px" }}>
          {mostra.map((e, i) => (
            <div key={e.nome} style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 58, padding: "6px 0", boxSizing: "border-box", borderTop: i ? `1px solid ${ui.hairline}` : "none" }}>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontSize: 15, color: ui.t1 }}>{nomeEn(e.nome)}</span>
                <span style={{ display: "block", fontSize: 13, color: ui.t2, marginTop: 1, ...tabularNums }}>{serie(e.prima)} → {serie(e.poi)}</span>
              </span>
              <span style={{ fontSize: 15, fontWeight: 650, color: ui.accent, whiteSpace: "nowrap", ...tabularNums }}>{quanto(e)}</span>
            </div>
          ))}
          {r.esercizi.length > mostra.length && <button onClick={() => setTutti(true)} style={{ ...secondario, width: "100%", background: "transparent", color: ui.t2, borderTop: `1px solid ${ui.hairline}`, borderRadius: 0 }}>Mostra gli altri {r.esercizi.length - mostra.length}</button>}
        </div>
      </>}
      {rifai && <button onClick={rifai} style={btnPrimary}>Rifallo con qualcosa in più</button>}
      <Conferma conferma="Lo chiudo?" onConferma={() => { indietro(); cancellaProtocollo(); }} stile={{ width: "100%", marginTop: 8, color: ui.t1 }}>Chiudi il protocollo</Conferma>
      <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5, marginTop: 10 }}>Chiudendolo resta fra i tuoi protocolli, e gli allenamenti fatti restano nel diario.</div>
    </>
  );
}
