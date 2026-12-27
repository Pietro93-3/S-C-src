// ─── CAMPO NUMERO ────────────────────────────────────────────────────────────
// Al posto di <input type="number"> dove servono i decimali. Quel tipo tratta la
// virgola secondo la lingua del browser: su un telefono non impostato in italiano
// "82,5" diventava 825, o un campo vuoto, senza avvisare. Qui virgola e punto
// valgono uguale; chi ascolta riceve sempre il punto in e.target.value.
import { useState, useRef } from "react";

const conPunto = t => t.replace(",", ".");
const conVirgola = v => (v == null ? "" : String(v).replace(".", ","));

export function CampoNumero({ value, onChange, onBlur, min, max, step, ...resto }) {
  // Ciò che si sta scrivendo ("82," non è ancora un numero, ma va mostrato)
  const [testo, setTesto] = useState(null);
  const ultimo = useRef(value);
  if (ultimo.current !== value) {
    ultimo.current = value;
    // Cambiato da fuori (un altro giorno, i tasti + e −): vince il valore nuovo
    if (testo != null && Number(conPunto(testo)) !== Number(value || 0)) setTesto(null);
  }
  return (
    <input type="text" inputMode="decimal" autoComplete="off" {...resto}
      value={testo ?? conVirgola(value)}
      onChange={e => {
        const t = e.target.value.trim();
        if (!/^\d*[.,]?\d*$/.test(t)) return;
        setTesto(t);
        onChange?.({ target: { value: t === "," || t === "." ? "" : conPunto(t) } });
      }}
      onBlur={e => { setTesto(null); onBlur?.(e); }} />
  );
}
