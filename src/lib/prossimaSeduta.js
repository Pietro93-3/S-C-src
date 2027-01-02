// ─── LA PROSSIMA SEDUTA ───────────────────────────────────────────────────────
// Quella che il giorno di riposo annuncia: { chiave, quando, cosa }, o null.
import { oggiChiave, giorniTra } from "./dateKeys.js";
import { eFinisher } from "./finisher.js";
import { eAfterburner } from "./afterburner.js";

const nomeVoce = ex => (eAfterburner(ex) ? "Afterburner" : String(ex.nome || "").replace(/^Finisher — /, ""));

// "3 esercizi + finisher"; con una voce sola se ne dice il nome
export function cosaPrevede(sessione = [], traduci = n => n) {
  if (sessione.length === 1) return traduci(nomeVoce(sessione[0]));
  const fin = sessione.filter(eFinisher).length;
  const altri = sessione.filter(ex => !eFinisher(ex) && (ex.condData || ex.previsto || eAfterburner(ex)));
  const pesi = sessione.length - fin - altri.length;
  return [
    pesi && `${pesi} ${pesi === 1 ? "esercizio" : "esercizi"}`,
    altri.length === 1 ? traduci(nomeVoce(altri[0])) : altri.length && `${altri.length} fra cardio e circuiti`,
    fin && (fin === 1 ? "finisher" : `${fin} finisher`),
  ].filter(Boolean).join(" + ");
}

export function prossimaSeduta(sessions = {}, da, oggi = oggiChiave(), traduci = n => n, test = {}) {
  if (da < oggi) return null; // di un giorno passato quello che è venuto dopo si sa già
  let chiave = null;
  for (const k in sessions) {
    if (k > da && (!chiave || k < chiave) && sessions[k]?.sessione?.length) chiave = k;
  }
  for (const k in test) if (k > da && (!chiave || k < chiave) && test[k]?.length) chiave = k;
  if (!chiave) return null;
  const g = giorniTra(oggi, chiave), d = new Date(`${chiave}T12:00`);
  const quando = g === 1 ? "domani" : d.toLocaleDateString("it-IT", g < 7 ? { weekday: "long" } : { weekday: "long", day: "numeric", month: "long" });
  return { chiave, quando: quando[0].toUpperCase() + quando.slice(1), cosa: [test[chiave]?.length && `test ${test[chiave].map(traduci).join(", ")}`, cosaPrevede(sessions[chiave]?.sessione, traduci)].filter(Boolean).join(" + ") };
}
