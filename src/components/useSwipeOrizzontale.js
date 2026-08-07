// ─── SCORRIMENTO ORIZZONTALE FRA SCHEDE ───────────────────────────────────────
// Handler condivisi per passare alla scheda precedente/successiva trascinando.
//
// PERCHÉ SOLO touchstart E touchend, MAI touchmove. In styles.css c'è
// `* { touch-action: pan-y }`: serve a lasciare a iOS lo scorrimento verticale
// nativo, ma come effetto collaterale il browser NON consegna al JS i gesti
// orizzontali — touchmove non arriva mai. touchstart e touchend arrivano
// sempre, e confrontare il punto di partenza con `changedTouches` all'arrivo dà
// la stessa informazione. È lo stesso motivo per cui la griglia del mese, in
// CalendarView, cambia mese esattamente così.
//
// La soglia di 50 px e la prevalenza netta sull'asse X (1.5×) evitano di rubare
// il gesto a chi sta semplicemente scorrendo la pagina in verticale storto.
import { useRef } from "react";

export function useSwipeOrizzontale(onPrecedente, onSuccessivo, { soglia = 50, deciso = 110 } = {}) {
  const partenza = useRef(null);
  return {
    onTouchStart: (e) => {
      const t = e.touches[0];
      partenza.current = t ? { x: t.clientX, y: t.clientY } : null;
    },
    onTouchEnd: (e) => {
      const p = partenza.current;
      partenza.current = null;
      if (!p) return;
      const t = e.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - p.x;
      const dy = t.clientY - p.y;
      // Oltre `deciso` px in orizzontale non serve piu' confrontarsi col
      // verticale: nessuno trascina mezzo schermo di lato per sbaglio.
      const orizzontale = Math.abs(dx) > Math.abs(dy) * 1.5 || Math.abs(dx) > deciso;
      if (Math.abs(dx) > soglia && orizzontale) {
        if (dx < 0) onSuccessivo(); else onPrecedente();
      }
    },
  };
}

// Passa alla voce prima/dopo in un elenco, senza girare in tondo: arrivati in
// fondo non si torna all'inizio. Un carosello che cicla fa perdere il senso di
// "dove sono" quando le schede sono quattro o sei.
export function scorriScheda(elenco, corrente, verso) {
  const i = elenco.indexOf(corrente);
  if (i < 0) return corrente;
  return elenco[Math.min(elenco.length - 1, Math.max(0, i + verso))];
}
