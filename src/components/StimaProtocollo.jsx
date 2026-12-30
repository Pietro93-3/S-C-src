// Cosa allena il protocollo che si sta componendo (lib/stimaProtocollo.js). Se non c'è
// niente da contare non compare; senza percentuali o massimali manca solo l'intensità.
import { useMemo } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { stimaProtocollo } from "../lib/stimaProtocollo.js";
import { riferimentiTutti } from "../lib/carichiRiferimento.js";
import { latestBodyweight } from "../lib/weightedLifts.js";
import { SOGLIE_SERIE, GRUPPI_LABEL } from "../lib/statsIpertrofia.js";
import { nomeEn } from "../lib/nomiEsercizi.js";
import { card } from "../lib/stiliSetup.js";
import { ui, tabularNums } from "../lib/tokens.js";
import { it } from "./ProtocolloPezzi.jsx";

const SCALA = 24;
const { minimo, massimo } = SOGLIE_SERIE;
const pos = n => `${Math.min(100, (n / SCALA) * 100)}%`;
const tra = (a, b, u = "") => (a === b ? `${it(a)}${u}` : `${it(a)} → ${it(b)}${u}`);

export function StimaProtocollo({ p, giorni, ordine, nota }) {
  const { sessions, profile, bwLog } = useAppContext();
  const rif = useMemo(() => riferimentiTutti(sessions, profile, { bwLog }), [sessions, profile, bwLog]);
  const s = useMemo(() => stimaProtocollo(p, { giorni, ordine, rif, bw: latestBodyweight(bwLog, profile) }), [p, giorni, ordine, rif, bwLog, profile]);
  if (!s) return null;
  const righe = Object.entries(s.gruppi).filter(([, g]) => g.a > 0).sort((x, y) => y[1].a - x[1].a);
  const fuori = Object.entries(s.gruppi).filter(([, g]) => !g.a).map(([id]) => GRUPPI_LABEL[id]);
  const testo = { fontSize: 13, color: ui.t2, lineHeight: 1.5 };
  const varia = s.pct && new Set(s.pct.settimane).size > 1;
  return (
    <div style={{ ...card, padding: "16px 18px" }}>
      {righe.length > 0 && <>
        <div style={{ fontSize: 17, fontWeight: 650, color: ui.t1 }}>Serie a settimana</div>
        <div style={{ ...testo, margin: "2px 0 10px" }}>Stima{nota ? `, ${nota}` : ""}. Per crescere ne servono da {minimo} a {massimo} per muscolo.</div>
        {righe.map(([id, g]) => {
          const bene = g.a >= minimo && g.da <= massimo;
          return (
            <div key={id} aria-label={`${GRUPPI_LABEL[id]}: ${it(g.da)}${g.a > g.da ? ` a ${it(g.a)}` : ""} serie a settimana`} style={{ display: "flex", alignItems: "center", height: 34, fontSize: 15, color: ui.t1 }}>
              <span style={{ width: 66, flexShrink: 0 }}>{GRUPPI_LABEL[id]}</span>
              <span style={{ position: "relative", flex: 1, height: 12, borderRadius: 6, background: ui.inset, overflow: "hidden" }}>
                <span style={{ position: "absolute", top: 0, bottom: 0, left: pos(minimo), width: pos(massimo - minimo), background: "#23290F" }} />
                {g.a > g.da && <span style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: pos(g.a), borderRadius: 6, background: bene ? ui.accent : ui.orange, opacity: 0.4 }} />}
                <span style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: pos(g.da), borderRadius: 6, background: bene ? ui.accent : ui.orange }} />
              </span>
              <span style={{ width: 52, flexShrink: 0, textAlign: "right", whiteSpace: "nowrap", fontWeight: 650, ...tabularNums }}>{g.a > g.da ? `${Math.round(g.da)}-${Math.round(g.a)}` : it(g.da)}</span>
            </div>
          );
        })}
        {fuori.length > 0 && <div style={{ ...testo, marginTop: 6 }}>Nessuna serie per {fuori.join(", ").toLowerCase()}.</div>}
      </>}
      {s.pct && (
        <div style={righe.length ? { borderTop: `1px solid ${ui.hairline}`, marginTop: 12, paddingTop: 12 } : null}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: 17, fontWeight: 650, color: ui.t1 }}><span>Intensità media</span><span style={tabularNums}>{s.pct.media}%</span></div>
          <div style={testo}>Del massimale{s.pct.esercizi.length === 1 ? `, su ${nomeEn(s.pct.esercizi[0].nome)}` : ", dalla prima all'ultima settimana"}.</div>
          {s.pct.esercizi.length > 1 && <div style={{ marginTop: 6 }}>{s.pct.esercizi.map(e => (
            <div key={e.nome} style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 15, color: ui.t1, lineHeight: 1.9 }}><span>{nomeEn(e.nome)}</span><span style={{ whiteSpace: "nowrap", ...tabularNums }}>{tra(e.da, e.a, "%")}</span></div>
          ))}</div>}
          {varia && <div style={{ ...testo, marginTop: 6, ...tabularNums }}>Settimana per settimana: {s.pct.settimane.map(x => (x == null ? "–" : `${x}%`)).join(" · ")}</div>}
        </div>
      )}
    </div>
  );
}
