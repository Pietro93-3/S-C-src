// ─── AVVISO: COPIA FUORI DAL TELEFONO ─────────────────────────────────────────
// Una riga sopra la scheda di oggi, solo quando l'ultima copia è vecchia.
import { useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { copiaDaFare, rimandaCopia, mandaFuori, ESITI } from "../lib/salvataggio.js";
import { copiaFallita } from "../lib/storage.js";
import { ui, TAP_MIN } from "../lib/tokens.js";

export function AvvisoCopia() {
  const { sessions } = useAppContext();
  const [giorni, setGiorni] = useState(() => copiaDaFare(sessions));
  const [esito, setEsito] = useState(null);
  if (!giorni) return null;

  const salva = async () => {
    const r = await mandaFuori();
    if (r !== "annullato") setEsito(ESITI[r]);
  };
  const chiudi = () => { if (esito?.type !== "ok") rimandaCopia(); setGiorni(null); };

  return (
    <div role="status" style={{ display: "flex", alignItems: "center", gap: 4, background: ui.card, borderRadius: 12, padding: "4px 0 4px 14px", margin: "10px 0 0" }}>
      <span style={{ flex: 1, minWidth: 0, padding: "6px 0", fontSize: 13, lineHeight: 1.4, color: ui.t2 }}>
        {esito ? <span style={{ color: esito.type === "ok" ? ui.green : ui.red }}>{esito.text}</span>
          : copiaFallita() ? "Le copie automatiche non hanno più spazio: salvane una fuori dal telefono"
          : giorni === Infinity ? "I tuoi dati sono solo su questo telefono"
          : `Ultima copia fuori dal telefono: ${giorni} giorni fa`}
      </span>
      {esito?.type !== "ok" && (
        <button onClick={salva}
          style={{ minHeight: TAP_MIN, padding: "0 10px", background: "transparent", border: "none", color: ui.accent, fontSize: 15, fontWeight: 650, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}>
          Salva
        </button>
      )}
      <button onClick={chiudi} aria-label={esito ? "Chiudi" : "Ricordamelo fra una settimana"}
        style={{ width: TAP_MIN, height: TAP_MIN, flexShrink: 0, background: "transparent", border: "none", color: ui.t2, fontSize: 17, lineHeight: 1, cursor: "pointer", fontFamily: "inherit" }}>
        ✕
      </button>
    </div>
  );
}
