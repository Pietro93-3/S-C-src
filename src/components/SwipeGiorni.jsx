// ─── SWIPE FRA I GIORNI (scorrimento nativo) ──────────────────────────────────
// Perché non con JS: le versioni precedenti riconoscevano il gesto a mano
// (touchstart/move/end) e su iPhone non partivano. Il motivo sta nella regola
// globale `* { touch-action: pan-y }`, che serve a tenere vivo lo scroll
// verticale ovunque: con quella dichiarazione Safari considera il movimento
// orizzontale un gesto che non gli compete e non garantisce di consegnare gli
// eventi in modo continuo dentro un contenitore che scorre in verticale. Il
// risultato era uno swipe che sul simulatore funzionava e sul telefono no.
//
// Qui il gesto lo gestisce il browser: la traccia è un contenitore che scorre
// orizzontalmente con scroll-snap, e i giorni sono pagine affiancate. Non c'è
// riconoscimento del gesto, non c'è preventDefault, non c'è niente che iOS possa
// arbitrare diversamente — è lo stesso meccanismo dei caroselli nativi.
//
// Le pagine laterali mostrano solo un'anteprima (giorno e calorie): tenere in
// vita tre giornate complete triplicherebbe il lavoro di rendering a ogni
// modifica, e quello che serve durante il trascinamento è capire dove si sta
// andando, non leggerlo.
import { useRef, useEffect, useCallback } from "react";

export function SwipeGiorni({ dkey, puoAvanzare = true, onCambia, anteprima, children }) {
  const traccia = useRef(null);
  const centrando = useRef(false);
  const timer = useRef(null);

  // Rimette il giorno corrente al centro senza animazione: succede al primo
  // render e dopo ogni cambio, così c'è sempre una pagina a destra e una a
  // sinistra da cui ripartire.
  const centra = useCallback(() => {
    const el = traccia.current;
    if (!el) return;
    centrando.current = true;
    el.scrollLeft = el.clientWidth;
    // Il flag si spegne al giro dopo: lo scroll programmatico genera un evento
    // 'scroll' che altrimenti verrebbe scambiato per un gesto dell'utente.
    requestAnimationFrame(() => { centrando.current = false; });
  }, []);

  useEffect(() => { centra(); }, [dkey, centra]);

  const onScroll = () => {
    if (centrando.current) return;
    clearTimeout(timer.current);
    // Lo scorrimento va aspettato che finisca: durante il trascinamento la
    // posizione passa per tutti i valori intermedi.
    timer.current = setTimeout(() => {
      const el = traccia.current;
      if (!el || !el.clientWidth) return;
      const pagina = Math.round(el.scrollLeft / el.clientWidth);
      if (pagina === 1) return;                    // fermo sul giorno corrente
      const dir = pagina === 0 ? -1 : +1;          // 0 = giorno prima, 2 = dopo
      if (dir === +1 && !puoAvanzare) { centra(); return; }
      onCambia(dir);
    }, 120);
  };

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div ref={traccia} onScroll={onScroll} className="pb-giorni-track">
      <div className="pb-giorni-pagina pb-giorni-lato">{anteprima(-1)}</div>
      <div className="pb-giorni-pagina">{children}</div>
      {puoAvanzare
        ? <div className="pb-giorni-pagina pb-giorni-lato">{anteprima(+1)}</div>
        // Senza pagina a destra la traccia finirebbe sul giorno corrente e il
        // trascinamento verso il futuro non avrebbe dove andare: uno spazio
        // vuoto e stretto fa sentire il limite senza permettere il cambio.
        : <div className="pb-giorni-pagina pb-giorni-muro" aria-hidden="true" />}
    </div>
  );
}
