// ─── SCHERMO A COLORE PIENO ───────────────────────────────────────────────────
// Mentre un cronometro corre lo schermo prende il colore della fase: acceso quando si lavora,
// blu quando si riposa. Da un paio di metri si capisce senza leggere. In pausa e a fine lavoro
// torna normale. Le fasi lunghe e tranquille (Zona 2, riscaldamento) non lo usano: quaranta
// minuti di schermo acceso stancano gli occhi e la batteria.
// Il colore sta in tre variabili sulla pagina, che i testi leggono con su(): senza fase vale il loro.
import { useLayoutEffect, useState } from "react";
import { FASI } from "../lib/tema.js";
import { schermoPieno, scegliSchermoPieno } from "../lib/preferenze.js";
import { Interruttore } from "./Recupero.jsx";

export const su = colore => `var(--su-fase, ${colore})`;
export const pista = colore => `var(--pista-fase, ${colore})`;

// → true se lo schermo è colorato
export function useSchermoFase(fase) {
  const [acceso] = useState(schermoPieno), f = acceso && FASI[fase] ? fase : null;
  useLayoutEffect(() => {
    if (!f) return;
    const { style } = document.documentElement, meta = document.querySelector('meta[name="theme-color"]'), prima = meta?.content;
    style.setProperty("--fase", FASI[f].fondo); style.setProperty("--su-fase", FASI[f].testo); style.setProperty("--pista-fase", FASI[f].pista);
    if (meta) meta.content = FASI[f].fondo;
    return () => { for (const v of ["--fase", "--su-fase", "--pista-fase"]) style.removeProperty(v); if (meta) meta.content = prima; };
  }, [f]);
  return !!f;
}

export function InterruttoreSchermo() {
  const [on, setOn] = useState(schermoPieno);
  return <Interruttore nome="Schermo a colore pieno" sotto="Mentre il timer corre: acceso si lavora, blu si riposa" on={on} onClick={() => { scegliSchermoPieno(!on); setOn(!on); }} />;
}
