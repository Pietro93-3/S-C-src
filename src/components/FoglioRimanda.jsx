// "Rimanda da qui in poi": quello che resta del protocollo slitta in avanti (lib/rimanda.js)
import { useMemo } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { Foglio } from "./Foglio.jsx";
import { rimandi } from "../lib/rimanda.js";
import { oggiChiave } from "../lib/dateKeys.js";
import { ui } from "../lib/tokens.js";

const data = k => new Date(k + "T12:00:00").toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "short" });

export function FoglioRimanda({ dkey, onClose }) {
  const { sessions, protocolState, rimanda } = useAppContext();
  const r = useMemo(() => rimandi(sessions, protocolState?.protocolloId, dkey, oggiChiave()), [sessions, protocolState, dkey]);
  if (!r) return null;
  return (
    <Foglio titolo="Rimanda da qui in poi" sotto={r.quante === 1 ? "Si sposta solo questo: è l'ultimo che resta" : `Si spostano ${r.quante} allenamenti, nello stesso ordine. Quelli fatti restano dove sono`} onClose={onClose}>
      <div style={{ display: "grid", gap: 8, marginTop: 16 }}>
        {r.scelte.map(s => (
          <button key={s.id} disabled={s.occupati > 0} onClick={() => { rimanda(s.mappa); onClose(); }}
            style={{ width: "100%", minHeight: 64, padding: "10px 16px", borderRadius: 14, border: "none", background: ui.inset, textAlign: "left", cursor: s.occupati ? "default" : "pointer", fontFamily: "inherit", opacity: s.occupati ? 0.6 : 1 }}>
            <span style={{ display: "block", fontSize: 15, fontWeight: 600, color: ui.t1 }}>{s.nome}</span>
            <span style={{ display: "block", fontSize: 13, color: ui.t2, marginTop: 2 }}>
              {s.occupati ? `Non si può: ${s.occupati === 1 ? "un giorno ha" : `${s.occupati} giorni hanno`} già altro` : r.quante === 1 ? `Va a ${data(s.riparte)}` : `Riparte ${data(s.riparte)}, finisce ${data(s.finisce)}`}
            </span>
          </button>
        ))}
      </div>
      <button onClick={onClose} style={{ width: "100%", minHeight: 48, marginTop: 8, background: "transparent", border: "none", color: ui.t2, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>Annulla</button>
    </Foglio>
  );
}
