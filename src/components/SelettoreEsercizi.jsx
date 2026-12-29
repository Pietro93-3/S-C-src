// ─── SELETTORE ESERCIZI ───────────────────────────────────────────────────────
// Apre la libreria esercizi a schermo intero per sceglierne uno o più e portarli
// nel diario. È la stessa schermata che si consultava dalla barra laterale: qui
// serve anche a selezionare, così creare un esercizio e usarlo restano un gesto
// solo, senza passare da due posti diversi.
//
//   mode "add"     → scelta multipla, le serie le decide addExerciseToDay
//   mode "replace" → scelta singola, sostituisce quello indicato
import { createPortal } from "react-dom";
import { useAppContext } from "../store/AppContext.jsx";
import { ExercisesView } from "../views/ExercisesView.jsx";

export function SelettoreEsercizi() {
  const { exPicker, setExPicker, addExerciseToDay, replaceDayExercise } = useAppContext();
  if (!exPicker) return null;

  const sostituzione = exPicker.mode === "replace";
  const chiudi = () => setExPicker(null);

  const conferma = (nomi) => {
    if (sostituzione) {
      if (nomi[0]) replaceDayExercise(exPicker.dkey, exPicker.ei, nomi[0]);
    } else {
      // L'ordine di selezione è quello in cui compaiono nel diario
      nomi.forEach(n => addExerciseToDay(exPicker.dkey, n));
    }
    chiudi();
  };

  return createPortal(
    <div style={{
      position: "fixed", inset: 0, zIndex: 1000, background: "#0A0A0B",
      overflowY: "auto", WebkitOverflowScrolling: "touch",
    }}>
      <div style={{ maxWidth: 480, margin: "0 auto", padding: "0 16px" }}>
        <ExercisesView
          selezione={sostituzione ? "singola" : "multi"}
          onConferma={conferma}
          onChiudi={chiudi}
          dkey={exPicker.dkey}
        />
      </div>
    </div>,
    document.body
  );
}
