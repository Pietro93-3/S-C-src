import { useAppContext } from "../store/AppContext.jsx";
import { eAfterburner } from "../lib/afterburner.js";
import { bozzaCardio, siRegistraComeCardio } from "../lib/cardioCircuito.js";

// Mette un circuito nel giorno. In un giorno passato è già stato fatto: se è lavoro
// aerobico apre subito il modulo per registrarlo col mezzo usato. Oggi no, è ancora
// da fare: i minuti li scrive il timer a fine lavoro (segnaCircuitoFatto). Afterburner ha i suoi comandi nella
// scheda (Avvia, Segna fatto). I miei prendono i minuti dal
// timer. I Work Capacity sono misti: lì il tasto sta nella
// scheda, senza chiedere.
// `prima`: quanti esercizi si stanno aggiungendo nello stesso gesto, prima di lui.
export function useAggiungiCircuito() {
  const { addConditioningToDay, todayKeyNow, sessions, setCardioDraft, setCardioModal } = useAppContext();
  return (giorno, workout, versione, prima = 0) => {
    addConditioningToDay(giorno, workout, versione);
    const ex = { nome: workout.nome, condData: { condId: workout.id, categoria: workout.categoria } };
    if (giorno < todayKeyNow() && workout.categoria !== "wc" && !workout.mio && !eAfterburner(ex) && siRegistraComeCardio(ex)) {
      setCardioDraft(bozzaCardio(ex, sessions));
      setCardioModal({ dkey: giorno, ei: (sessions[giorno]?.sessione?.length || 0) + prima, appenaAggiunto: true });
    }
  };
}
