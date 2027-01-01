// Il protocollo in corso: a che punto è e quale seduta viene dopo (si tocca e si apre).
import { useAppContext } from "../store/AppContext.jsx";
import { ui, tabularNums } from "../lib/tokens.js";
import { card } from "../lib/stiliSetup.js";
import { getProtocollo } from "../data/protocols.js";
import { groupLabel, GROUP_COLORS } from "../data/exercises.jsx";
import { progressoProtocollo, statoProtocollo, settimanaCorrente, sedutaFatta } from "../lib/progressoProtocollo.js";
import { inAttesa } from "../lib/carichiInAttesa.js";
import { protocolloFinito } from "../lib/fineProtocollo.js";
import { oggiChiave, giorniTra } from "../lib/dateKeys.js";
import { BarraConferma } from "./ConfermaModifiche.jsx";
import { Conferma, dataIt, pastiglia } from "./ProtocolloPezzi.jsx";

function Anello({ pct, colore }) {
  const R = 30, C = 2 * Math.PI * R;
  return <svg width="72" height="72" viewBox="0 0 72 72" aria-hidden="true" style={{ flexShrink: 0 }}>
    <circle cx="36" cy="36" r={R} fill="none" stroke={ui.card2} strokeWidth="7" /><circle cx="36" cy="36" r={R} fill="none" stroke={colore} strokeWidth="7" strokeLinecap="round" strokeDasharray={`${C * pct / 100} ${C}`} transform="rotate(-90 36 36)" />
    <text x="36" y="42" textAnchor="middle" fontSize="17" fontWeight="700" fill={ui.t1}>{pct}%</text></svg>;
}

export function ProtocolloInCorso({ vai }) {
  const { protocolState: st, sessions, mieiProtocolli, sospendiProtocollo, riprendiProtocollo, cancellaProtocollo, setView, setSelectedDay } = useAppContext();
  const p = getProtocollo(st.protocolloId), mio = mieiProtocolli.find(x => x.id === st.protocolloId);
  const settimane = p.settimane * (st.giri || 1), dal = st.inizio || st.startDate || "", oggi = oggiChiave();
  const giorni = Object.keys(sessions).filter(k => k >= dal && sessions[k]?.protocolloId === st.protocolloId).sort();
  const av = progressoProtocollo(sessions, { appartiene: (s, k) => s?.protocolloId === st.protocolloId && k >= dal, startDate: st.startDate, tot: settimane });
  const finito = protocolloFinito(sessions, st, oggi);
  const stato = finito ? { id: "completo", label: "Finito", colore: ui.green } : statoProtocollo({ sospeso: st.sospeso, ultima: av.ultima, pct: av.pct });
  const prossima = !finito && !st.sospeso ? giorni.find(k => k >= oggi && !sedutaFatta(sessions[k])) : null, s = prossima && sessions[prossima];
  const quando = prossima && (prossima === oggi ? "Oggi" : giorniTra(oggi, prossima) === 1 ? "Domani" : dataIt(prossima).replace(/^./, c => c.toUpperCase()));
  return (
    <div style={{ ...card, padding: "16px 16px 14px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <Anello pct={av.pct} colore={stato.id === "fermo" ? ui.t3 : ui.green} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: stato.id === "fermo" ? ui.t2 : stato.colore }}>{stato.label}</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: ui.t1, letterSpacing: "-0.02em", overflowWrap: "anywhere" }}>{p.nome}</div>
          <div style={{ fontSize: 13, color: ui.t2, marginTop: 2, ...tabularNums }}>
            <span style={{ whiteSpace: "nowrap" }}>Settimana {Math.min(settimanaCorrente(sessions, st), settimane)} di {settimane}</span>
            {av.fonte === "sedute" && <> · <span style={{ whiteSpace: "nowrap" }}>{av.fatte} {av.fatte === 1 ? "seduta" : "sedute"} su {av.pianificate}</span></>}
          </div>
        </div>
      </div>
      {s && (
        <button onClick={() => { setSelectedDay(prossima); setView("calendar"); }}
          style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", minHeight: 48, marginTop: 12, padding: "8px 12px", border: "none", borderRadius: 12, background: ui.card2, textAlign: "left", cursor: "pointer", fontFamily: "inherit" }}>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontSize: 15, fontWeight: 600, color: ui.t1 }}>{quando}{s.giornoNome ? <span style={{ fontWeight: 400, color: ui.t2 }}> · {s.giornoNome}</span> : null}</span>
            <span style={{ display: "flex", flexWrap: "wrap", gap: "0 9px", fontSize: 13, fontWeight: 500, marginTop: 1 }}>{(s.groups || []).map(g => <span key={g} style={{ color: GROUP_COLORS[g] || ui.t2 }}>{groupLabel(g)}</span>)}</span>
          </span>
          <span aria-hidden="true" style={{ color: ui.t2, fontSize: 17 }}>›</span>
        </button>
      )}
      {prossima > oggi && st.carichi && inAttesa(sessions, st) && <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5, marginTop: 8 }}>Se prima di cominciare i massimali salgono, i kg si alzano da soli.</div>}
      <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
        {finito ? <button className="tocco" onClick={() => vai({ id: "fine" })} style={{ ...pastiglia, color: ui.accent }}>Com'è andato</button>
          : st.sospeso ? p.giorni.length > 0 && <button className="tocco" onClick={riprendiProtocollo} style={{ ...pastiglia, color: ui.accent }}>Riprendi</button> : null}
        {mio && <button className="tocco" onClick={() => vai({ id: "modifica", pid: mio.id })} style={pastiglia}>Modifica</button>}
        {!finito && !st.sospeso && <button className="tocco" aria-label="Metti in pausa" onClick={sospendiProtocollo} style={pastiglia}>Pausa</button>}
        <Conferma conferma="Tolgo le sedute future?" onConferma={cancellaProtocollo} stile={{ ...pastiglia, color: ui.red }}>Termina</Conferma>
      </div>
      <BarraConferma />
    </div>
  );
}
