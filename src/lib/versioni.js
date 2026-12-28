// Le versioni di un circuito del catalogo
import { ui } from "./tokens.js";

export function versioni(w) {
  const v = [{ id: "classica", label: "Classica", colore: ui.accent, testo: null }];
  if (w.base)        v.push({ id: "base",        label: "Base",        colore: ui.t2, testo: w.base });
  if (w.avanzata)    v.push({ id: "avanzata",    label: "Avanzata",    colore: ui.t2, testo: w.avanzata });
  if (w.alternativa) v.push({ id: "alternativa", label: "Alternativa", colore: ui.t2, testo: w.alternativa });
  return v;
}
