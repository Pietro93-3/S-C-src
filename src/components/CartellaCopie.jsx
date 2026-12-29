// ─── COPIA AUTOMATICA: SCELTA DELLA CARTELLA ──────────────────────────────────
import { useEffect, useState } from "react";
import { NOME, cartellaPossibile, statoCartella, scegliCartella, salvaInCartella, togliCartella } from "../lib/cartella.js";
import { oggiChiave } from "../lib/dateKeys.js";
import { testo, titolo } from "./NutriBase.jsx";
import { ui, TAP_MIN } from "../lib/tokens.js";

export function useCartella() {
  const [stato, setStato] = useState(statoCartella);
  useEffect(() => {
    const f = () => setStato(statoCartella());
    window.addEventListener("sc-cartella", f);
    return () => window.removeEventListener("sc-cartella", f);
  }, []);
  return stato;
}
const quando = d => (d === oggiChiave() ? "oggi" : new Date(d + "T12:00:00").toLocaleDateString("it-IT", { day: "numeric", month: "long" }));
export const PROBLEMI = {
  permesso: "Il telefono chiede di nuovo il permesso per la cartella delle copie",
  sparita: "Non trovo più la cartella delle copie",
  errore: "La copia automatica non è riuscita",
};

export function CartellaCopie() {
  const stato = useCartella(), [lavora, setLavora] = useState(false), [prima, setPrima] = useState(0);
  const fai = async f => { setLavora(true); try { const r = await f(); setPrima(r?.prima || 0); } finally { setLavora(false); } };
  const tasto = pieno => ({ width: "100%", minHeight: 48, border: "none", borderRadius: 14, background: pieno ? ui.accent : ui.card2, color: pieno ? "#0B0C0D" : ui.t1, fontSize: 15, fontWeight: 650, cursor: "pointer", fontFamily: "inherit", opacity: lavora ? 0.6 : 1 });
  const guaio = stato && PROBLEMI[stato.esito];
  return (
    <section style={{ marginTop: 28 }}>
      <h2 style={{ ...titolo, margin: "0 0 4px" }}>Copia automatica in una cartella</h2>
      {!cartellaPossibile() ? (
        <p style={testo}>Con questo browser non si può: serve Chrome su Android. Qui vale il promemoria.</p>
      ) : !stato ? (
        <>
          <p style={{ ...testo, margin: "0 0 12px" }}>Scegli una cartella del telefono: una volta al giorno, quando apri l'app, ci salva una copia. Creane una nuova apposta, per esempio "S-C".</p>
          <button disabled={lavora} onClick={() => fai(scegliCartella)} style={tasto(true)}>Scegli la cartella</button>
        </>
      ) : (
        <>
          <p role="status" style={{ ...testo, margin: "0 0 12px", color: guaio ? "#F0883E" : ui.t2 }}>
            {guaio ? guaio + "."
              : stato.esito === "vuota" ? "L'app è ancora vuota: la prima copia arriva quando segni qualcosa."
              : <>Cartella <b style={{ color: ui.t1 }}>{stato.nome}</b>{stato.data && <>, ultima copia <b style={{ color: ui.t1 }}>{quando(stato.data)}</b></>}. Il file si chiama "{NOME}" e ogni volta sostituisce il precedente.</>}
          </p>
          {prima > 0 && <p style={{ ...testo, margin: "0 0 12px" }}>{prima === 1 ? "Qui c'era già una copia" : `Qui c'erano già ${prima} copie`}: per riprenderne una apri "Backup e ripristino" e tocca "Da file".</p>}
          <button disabled={lavora} onClick={() => fai(() => (stato.esito === "sparita" ? scegliCartella() : salvaInCartella({ chiedi: true })))} style={tasto(!!guaio)}>
            {stato.esito === "sparita" ? "Scegli la cartella" : stato.esito === "permesso" ? "Consenti e salva" : "Salva adesso"}
          </button>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            {[["Cambia cartella", () => fai(scegliCartella)], ["Disattiva", () => { setPrima(0); togliCartella(); }]].map(([t, f]) => (
              <button key={t} disabled={lavora} onClick={f} style={{ minHeight: TAP_MIN, padding: 0, border: "none", background: "transparent", color: ui.t2, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>{t}</button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
