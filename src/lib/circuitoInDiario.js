// Un circuito (del catalogo o mio) come esercizio del diario, ancora da fare
import { GRUPPO_PER_CATEGORIA } from "../data/conditioning.js";

export const circuitoInDiario = (workout, versione) => ({
  nome: workout.nome, lift: null, rec: "", rir: "", serie: [],
  // Gruppo prevalente della categoria, quando esiste: i finisher sono
  // addome. recalcSession lo raccoglie e la giornata compare sotto
  // l'etichetta giusta invece che senza.
  gruppo: GRUPPO_PER_CATEGORIA[workout.categoria] || null,
  // Parte da zero giri: nei progressi entra quello che si segna, non quello
  // che era previsto.
  ...(workout.categoria === "finisher" ? { finisher: { fatti: 0 } } : {}),
  condData: {
    condId: workout.id, categoria: workout.categoria, schema: workout.schema || [],
    versione: versione ? versione.id : "classica",
    versioneLabel: versione ? versione.label : "Classica",
    versioneTesto: versione ? versione.testo : null,
    ...(workout.mio ? { mio: workout.mio } : {}),
  },
});
