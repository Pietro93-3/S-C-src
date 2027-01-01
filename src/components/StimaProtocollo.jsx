// Cosa allena il protocollo che si sta componendo (lib/stimaProtocollo.js). Se non c'è
// niente da contare non compare; senza percentuali o massimali manca solo l'intensità.
import { useMemo, useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { stimaProtocollo } from "../lib/stimaProtocollo.js";
import { riferimentiTutti } from "../lib/carichiRiferimento.js";
import { latestBodyweight } from "../lib/weightedLifts.js";
import { SOGLIE_SERIE, GRUPPI_LABEL } from "../lib/statsIpertrofia.js";
import { nomeEn, testoEn } from "../lib/nomiEsercizi.js";
import { card } from "../lib/stiliSetup.js";
import { ui, tabularNums } from "../lib/tokens.js";
import { it } from "./ProtocolloPezzi.jsx";

const SCALA = 24;
const { minimo, massimo } = SOGLIE_SERIE;
const pos = n => `${Math.min(100, (n / SCALA) * 100)}%`;
const tra = (a, b, u = "") => (a === b ? `${it(a)}${u}` : `${it(a)} → ${it(b)}${u}`);

const NOMI = { forza: "forza", massa: "massa", resistenza: "resistenza" };
const inParole = v => (v.length === 1 ? NOMI[v[0]] : v.length === 2 ? `${NOMI[v[0]]} e ${NOMI[v[1]]}` : "forza, massa e resistenza");
const testo = { fontSize: 13, color: ui.t2, lineHeight: 1.5 };
const titolo = { fontSize: 15, fontWeight: 650, color: ui.t1 };
const righetta = { display: "flex", justifyContent: "space-between", gap: 12, fontSize: 15, color: ui.t1, lineHeight: 1.9 };
// Lo stesso lime più o meno pieno, così segue il colore scelto nelle impostazioni
const TINTE = { forza: 1, massa: 0.6, resistenza: 0.28 };

// A cosa è rivolto: forza, massa, resistenza o misto
function Fini({ f, cardio }) {
  const misto = f.verso.length > 1, cambia = f.da && f.a && f.da.join() !== f.a.join();
  return (
    <>
      <div style={titolo}>{misto ? `Misto: ${inParole(f.verso)}` : `Rivolto alla ${NOMI[f.verso[0]]}`}{cardio?.equivalenti >= 150 ? ", con tanto cardio" : ""}</div>
      <div style={{ ...testo, marginTop: 2 }}>Da ripetizioni e percentuali.{cambia ? ` La prima metà è più ${inParole(f.da)}, la seconda più ${inParole(f.a)}.` : ""}</div>
      <div aria-hidden="true" style={{ display: "flex", gap: 2, height: 12, borderRadius: 6, overflow: "hidden", margin: "12px 0 8px" }}>
        {Object.entries(f.quote).filter(([, n]) => n > 0).map(([k, n]) => <span key={k} style={{ flex: n, background: ui.accent, opacity: TINTE[k] }} />)}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "2px 16px", fontSize: 13, color: ui.t2 }}>
        {Object.entries(f.quote).filter(([, n]) => n > 0).map(([k, n]) => <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span style={{ width: 9, height: 9, borderRadius: 3, background: ui.accent, opacity: TINTE[k] }} />{NOMI[k][0].toUpperCase() + NOMI[k].slice(1)} <b style={{ color: ui.t1, fontWeight: 650, ...tabularNums }}>{n}%</b></span>)}
      </div>
    </>
  );
}

const SIGLE = { cbi: "CBI", cai: "CAI", wc: "Work Capacity", power: "Power", finisher: "Finisher" };
function Cardio({ c }) {
  const { facile, moderata, intensa } = c.intensita, tot = facile + moderata + intensa;
  const varia = new Set(c.settimane).size > 1, circuiti = Object.entries(c.circuiti);
  const consiglio = c.volte < 2 || !tot ? "" : intensa / tot > 0.5 ? "Più di metà è intenso: attento al recupero, soprattutto delle gambe." : facile / tot >= 0.7 ? "Quasi tutto facile: buono per la base, pesa poco sul recupero." : "";
  return (
    <>
      <div style={{ ...titolo, display: "flex", justifyContent: "space-between", alignItems: "baseline" }}><span>{c.minuti ? "Cardio a settimana" : "Condizionamento"}</span>{c.minuti > 0 && <span style={tabularNums}>{c.minuti} min</span>}</div>
      {c.minuti > 0 && <>
        <div style={testo}>{c.equivalenti >= 150 ? "Bastano per i 150 minuti dell'OMS" : `Per l'OMS ne contano ${c.equivalenti} su 150`}{intensa ? ", con quelli intensi che valgono doppio" : ""}.</div>
        <div style={{ marginTop: 6 }}>{[["Facile", facile], ["Moderato", moderata], ["Intenso", intensa]].filter(x => x[1] > 0).map(([n, m]) => <div key={n} style={righetta}><span>{n}</span><span style={tabularNums}>{m} min</span></div>)}</div>
      </>}
      {circuiti.map(([k, n]) => <div key={k} style={righetta}><span>{SIGLE[k] || k}</span><span style={{ whiteSpace: "nowrap", ...tabularNums }}>{it(n)} {n === 1 ? "volta" : "volte"} a settimana</span></div>)}
      {consiglio && <div style={{ ...testo, marginTop: 6 }}>{consiglio}</div>}
      {varia && c.minuti > 0 && <div style={{ ...testo, marginTop: 6, ...tabularNums }}>Minuti, settimana per settimana: {c.settimane.join(" · ")}</div>}
      {c.senza.length > 0 && <div style={{ ...testo, marginTop: 6 }}>Senza una durata scritta, fuori dai minuti: {c.senza.map(n => testoEn(n)).join(", ")}.</div>}
    </>
  );
}

export function StimaProtocollo({ p, giorni, ordine, nota }) {
  const { sessions, profile, bwLog } = useAppContext();
  const rif = useMemo(() => riferimentiTutti(sessions, profile, { bwLog }), [sessions, profile, bwLog]);
  const s = useMemo(() => stimaProtocollo(p, { giorni, ordine, rif, bw: latestBodyweight(bwLog, profile) }), [p, giorni, ordine, rif, bwLog, profile]);
  const [aperta, setAperta] = useState(false);
  if (!s) return null;
  const righe = Object.entries(s.gruppi).filter(([, g]) => g.a > 0).sort((x, y) => y[1].a - x[1].a);
  const fuori = Object.entries(s.gruppi).filter(([, g]) => !g.a).map(([id]) => GRUPPI_LABEL[id]);
  const varia = s.pct && new Set(s.pct.settimane).size > 1;
  const riga = { borderTop: `1px solid ${ui.hairline}`, marginTop: 14, paddingTop: 14 };
  const nomi = f => Object.entries(s.gruppi).filter(([, g]) => f(g)).map(([id]) => GRUPPI_LABEL[id].toLowerCase());
  const poche = nomi(g => g.a < minimo), tante = nomi(g => g.da > massimo);
  const inBreve = [s.fini && (s.fini.verso.length > 1 ? "Misto" : NOMI[s.fini.verso[0]].replace(/^./, c => c.toUpperCase())), s.pct && `${s.pct.media}%`, s.cardio && (s.cardio.minuti ? `${s.cardio.minuti} min di cardio` : "condizionamento")].filter(Boolean).join(" · ");
  const seguito = !righe.length ? "" : poche.length === 6 ? "Poche serie per tutti i muscoli"
    : [poche.length && `Poche serie per ${poche.join(", ")}`, tante.length && `${poche.length ? "tante" : "Tante serie"} per ${tante.join(", ")}`].filter(Boolean).join("; ") || "Serie giuste per tutti i muscoli";
  return (
    <div style={{ ...card, padding: "2px 16px" }}>
      <button onClick={() => setAperta(!aperta)} aria-expanded={aperta} style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", minHeight: 52, padding: "6px 0", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", ...titolo }}>{inBreve || "Serie a settimana"}</span>
          <span style={{ display: "block", ...testo, marginTop: 1 }}>{seguito || "Vedi i dettagli"}</span>
        </span>
        <span style={{ color: ui.t2, fontSize: 17, transform: aperta ? "rotate(90deg)" : "none" }}>›</span>
      </button>
      {aperta && <div style={{ borderTop: `1px solid ${ui.hairline}`, padding: "14px 0 12px" }}>
      {s.fini && <Fini f={s.fini} cardio={s.cardio} />}
      {righe.length > 0 && <div style={s.fini ? riga : null}>
        <div style={titolo}>Serie a settimana</div>
        <div style={{ ...testo, margin: "2px 0 10px" }}>Stima{nota ? `, ${nota}` : ""}. Per crescere ne servono da {minimo} a {massimo} per muscolo.</div>
        {righe.map(([id, g]) => {
          const bene = g.a >= minimo && g.da <= massimo;
          return (
            <div key={id} aria-label={`${GRUPPI_LABEL[id]}: ${it(g.da)}${g.a > g.da ? ` a ${it(g.a)}` : ""} serie a settimana`} style={{ display: "flex", alignItems: "center", height: 34, fontSize: 15, color: ui.t1 }}>
              <span style={{ width: 66, flexShrink: 0 }}>{GRUPPI_LABEL[id]}</span>
              <span style={{ position: "relative", flex: 1, height: 12, borderRadius: 6, background: ui.inset, overflow: "hidden" }}>
                <span style={{ position: "absolute", top: 0, bottom: 0, left: pos(minimo), width: pos(massimo - minimo), background: ui.accent, opacity: 0.13 }} />
                {g.a > g.da && <span style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: pos(g.a), borderRadius: 6, background: bene ? ui.accent : ui.orange, opacity: 0.4 }} />}
                <span style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: pos(g.da), borderRadius: 6, background: bene ? ui.accent : ui.orange }} />
              </span>
              <span style={{ width: 52, flexShrink: 0, textAlign: "right", whiteSpace: "nowrap", fontWeight: 650, ...tabularNums }}>{g.a > g.da ? `${Math.round(g.da)}-${Math.round(g.a)}` : it(g.da)}</span>
            </div>
          );
        })}
        {fuori.length > 0 && <div style={{ ...testo, marginTop: 6 }}>Nessuna serie per {fuori.join(", ").toLowerCase()}.</div>}
      </div>}
      {s.pct && (
        <div style={righe.length || s.fini ? riga : null}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: 17, fontWeight: 650, color: ui.t1 }}><span>Intensità media</span><span style={tabularNums}>{s.pct.media}%</span></div>
          <div style={testo}>Del massimale{s.pct.esercizi.length === 1 ? `, su ${nomeEn(s.pct.esercizi[0].nome)}` : ", dalla prima all'ultima settimana"}.</div>
          {s.pct.esercizi.length > 1 && <div style={{ marginTop: 6 }}>{s.pct.esercizi.map(e => (
            <div key={e.nome} style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 15, color: ui.t1, lineHeight: 1.9 }}><span>{nomeEn(e.nome)}</span><span style={{ whiteSpace: "nowrap", ...tabularNums }}>{e.picco ? `${it(e.da)} → ${it(e.picco)} → ${it(e.a)}%` : tra(e.da, e.a, "%")}</span></div>
          ))}</div>}
          {varia && <div style={{ ...testo, marginTop: 6, ...tabularNums }}>Settimana per settimana: {s.pct.settimane.map(x => (x == null ? "–" : `${x}%`)).join(" · ")}</div>}
        </div>
      )}
      {s.cardio && <div style={righe.length || s.pct || s.fini ? riga : null}><Cardio c={s.cardio} /></div>}
      </div>}
    </div>
  );
}
