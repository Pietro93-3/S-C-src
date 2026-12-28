// Quello che serve per rifare gli stessi pasti. Si toglie ciò che c'è già in casa e si manda.
import { useMemo, useState } from "react";
import { Foglio } from "./Foglio.jsx";
import { primario, testo } from "./NutriBase.jsx";
import { listaSpesa, testoSpesa } from "../lib/spesa.js";
import { mandaLink } from "../lib/condividi.js";
import { ui } from "../lib/tokens.js";

const tondo = { width: 44, height: 44, border: "none", borderRadius: 13, background: "#26282D", color: ui.t1, fontSize: 20, cursor: "pointer", fontFamily: "inherit" };

export function FoglioSpesa({ giorni, ricette, sotto, onClose }) {
  const [persone, setPersone] = useState(1);
  const [inCasa, setInCasa] = useState([]);
  const [esito, setEsito] = useState(null);
  const lista = useMemo(() => listaSpesa(giorni, { ricette, persone }), [giorni, ricette, persone]);
  const serve = lista.filter(r => !inCasa.includes(r.id));
  const manda = async () => {
    const r = await mandaLink("", `Lista della spesa${persone > 1 ? ` per ${persone}` : ""}`, navigator, testoSpesa(serve));
    if (r === "condiviso") onClose(); else setEsito(r);
  };
  return (
    <Foglio titolo="Lista della spesa" sotto={sotto} onClose={onClose}>
      <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 14 }}>
        <span style={{ flex: 1, fontSize: 15, color: ui.t1 }}>Per quante persone</span>
        <button onClick={() => setPersone(persone - 1)} disabled={persone <= 1} aria-label="Una persona in meno" style={{ ...tondo, opacity: persone <= 1 ? 0.35 : 1 }}>−</button>
        <span aria-live="polite" style={{ minWidth: 36, textAlign: "center", fontSize: 17, fontWeight: 600, color: ui.t1 }}>{persone}</span>
        <button onClick={() => setPersone(persone + 1)} disabled={persone >= 8} aria-label="Una persona in più" style={{ ...tondo, opacity: persone >= 8 ? 0.35 : 1 }}>+</button>
      </div>
      <p style={{ ...testo, fontSize: 13, marginTop: 10 }}>Tocca quello che hai già in casa: non parte.</p>
      <div style={{ background: ui.inset, borderRadius: 14, padding: "0 14px", marginTop: 10, maxHeight: "40vh", overflowY: "auto" }}>
        {lista.map((r, i) => {
          const via = inCasa.includes(r.id);
          return (
            <button key={r.id} role="checkbox" aria-checked={!via} aria-label={r.nome} onClick={() => setInCasa(via ? inCasa.filter(x => x !== r.id) : [...inCasa, r.id])}
              style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 48, padding: "8px 0", border: "none", borderTop: i ? `1px solid ${ui.hairline}` : "none", background: "transparent", textAlign: "left", cursor: "pointer", fontFamily: "inherit", fontSize: 15, color: via ? ui.t3 : ui.t1, textDecoration: via ? "line-through" : "none" }}>
              <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>{r.nome}</span>
              <span style={{ fontWeight: 600, textAlign: "right" }}>{r.qta}</span>
            </button>
          );
        })}
      </div>
      <button onClick={manda} disabled={!serve.length} style={{ ...primario, marginTop: 16, opacity: serve.length ? 1 : 0.4 }}>{serve.length ? "Manda la lista" : "Hai già tutto"}</button>
      {esito === "copiato" && <p role="status" style={{ ...testo, marginTop: 12, color: ui.green }}>Copiata: incollala nella chat o nelle note.</p>}
      {esito === "errore" && <p role="status" style={{ ...testo, marginTop: 12, color: ui.orange }}>Non riesco ad aprire la condivisione su questo telefono.</p>}
      <button onClick={onClose} style={{ ...primario, background: "transparent", color: ui.t2, fontSize: 15, fontWeight: 600, marginTop: 8 }}>Chiudi</button>
    </Foglio>
  );
}
