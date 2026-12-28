// Ricorda gli ultimi risultati di un calcolo pesante, finché gli argomenti sono gli
// stessi oggetti e il giorno non cambia. Serve dove useMemo non basta: tornando sul
// diario la vista si rimonta, e rileggeva da capo anni di sedute.
import { oggiChiave } from "./dateKeys.js";

export function ricorda(fn, quanti = 3) {
  let voci = [];
  return (...args) => {
    const oggi = oggiChiave(), v = voci.find(x => x.oggi === oggi && x.args.length === args.length && x.args.every((a, i) => Object.is(a, args[i])));
    if (v) return v.r;
    const r = fn(...args);
    voci = [{ oggi, args, r }, ...voci].slice(0, quanti);
    return r;
  };
}
