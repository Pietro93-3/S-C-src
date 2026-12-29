// ─── CAMPO NUMERO ────────────────────────────────────────────────────────────
// Al posto di <input type="number"> dove servono i decimali. Quel tipo tratta la
// virgola secondo la lingua del browser: su un telefono non impostato in italiano
// "82,5" diventava 825, o un campo vuoto, senza avvisare. Qui virgola e punto
// valgono uguale; chi ascolta riceve sempre il punto in e.target.value.
//
// Si tocca e si scrive: il numero di prima resta in grigio e il primo tasto lo sostituisce.
// Mai selezionarlo con select(): Android su un testo selezionato apre ogni volta il menu
// "Copia, Taglia, Traduci", sopra la casella. Uscire senza scrivere lascia tutto com'era.
import { useState, useRef } from "react";

const conPunto = t => t.replace(",", ".");
const conVirgola = v => (v == null ? "" : String(v).replace(".", ","));

export function CampoNumero({ value, onChange, onBlur, onFocus, onKeyDown, placeholder, className = "", intero = false, min, max, step, ...resto }) { // eslint-disable-line no-unused-vars
  // Ciò che si sta scrivendo ("82," non è ancora un numero, ma va mostrato)
  const [testo, setTesto] = useState(null);
  const [entrato, setEntrato] = useState(false); // dentro la casella, senza aver ancora scritto
  const ultimo = useRef(value);
  if (ultimo.current !== value) {
    ultimo.current = value;
    // Cambiato da fuori (un altro giorno, i tasti + e −): vince il valore nuovo
    if (testo != null && Number(conPunto(testo)) !== Number(value || 0)) setTesto(null);
  }
  const prima = conVirgola(value), inAttesa = entrato && testo == null && prima !== "";
  const scrivi = t => {
    setTesto(t); setEntrato(false);
    onChange?.({ target: { value: t === "," || t === "." ? "" : conPunto(t) } });
  };
  return (
    <input type="text" inputMode={intero ? "numeric" : "decimal"} autoComplete="off" {...resto}
      className={inAttesa ? `${className} numero-in-attesa` : className}
      placeholder={inAttesa ? prima : placeholder}
      value={testo ?? (inAttesa ? "" : prima)}
      onFocus={e => { setEntrato(true); onFocus?.(e); }}
      // Il tocco lungo selezionerebbe il numero, e il menu tornerebbe
      onContextMenu={e => e.preventDefault()}
      onKeyDown={e => {
        if (inAttesa && e.key === "Backspace") { e.preventDefault(); scrivi(""); }
        onKeyDown?.(e);
      }}
      onChange={e => {
        const t = e.target.value.trim();
        if (!(intero ? /^\d*$/ : /^\d*[.,]?\d*$/).test(t)) return;
        scrivi(t);
      }}
      onBlur={e => { setTesto(null); setEntrato(false); onBlur?.(e); }} />
  );
}
