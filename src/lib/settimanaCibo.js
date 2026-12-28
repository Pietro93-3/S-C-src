// ─── LA SETTIMANA A TAVOLA ────────────────────────────────────────────────────
// Quanto si è mangiato in sette giorni, anche se qualcuno manca: i giorni non segnati
// si contano come la media degli altri. Da qui parte anche la lista della spesa.
import { giorniPrima, giorniTra, lunediDi } from "./dateKeys.js";
import { eDigiuno, kcalGiorno, totaliVoci } from "./nutrizione.js";
import { giorniDieta } from "./dieta.js";

export const MIN_STIMA = 3;   // sotto, una media direbbe poco

const conCibi = voci => voci.some(v => !v.riepilogo);
const media = l => (l.length ? l.reduce((s, x) => s + x, 0) / l.length : 0);

// `quanti` giorni che finiscono in `fino`. → null se non c'è niente di segnato.
// completa = per quanto moltiplicare i cibi segnati per arrivare a sette giorni
export function settimanaCibo({ foodLog = {}, fino, quanti = 7, kcalDi = () => 0 }) {
  const giorni = giorniDieta(foodLog, fino, quanti).filter(g => kcalGiorno(g.voci) != null);
  if (!giorni.length) return null;
  const kcal = Math.round(media(giorni.map(g => kcalGiorno(g.voci))));
  // Un giorno chiuso col solo totale non dice né macro né cibi
  const dettagliati = giorni.filter(g => conCibi(g.voci) || eDigiuno(g.voci)), t = dettagliati.map(g => totaliVoci(g.voci));
  const cibi = giorni.filter(g => conCibi(g.voci));
  const obiettivo = Math.round(media(giorni.map(g => kcalDi(g.data))));
  return {
    giorni, segnati: giorni.length, kcal, totale: kcal * 7,
    macro: cibi.length ? { prot: Math.round(media(t.map(x => x.prot))), carb: Math.round(media(t.map(x => x.carb))), gras: Math.round(media(t.map(x => x.gras))) } : null,
    scarto: obiettivo > 0 ? kcal - obiettivo : null,
    cibi: cibi.length, dettagliati: dettagliati.length, completa: cibi.length ? 7 / dettagliati.length : 1,
  };
}

// La settimana da chiudere: di domenica quella in corso, senza oggi che è a metà;
// lunedì e martedì quella appena finita. Gli altri giorni niente.
export function settimanaDaChiudere(oggi) {
  const lun = lunediDi(oggi), g = giorniTra(lun, oggi);
  if (g === 6) return { lunedi: lun, fino: giorniPrima(oggi, 1), quanti: 6 };
  if (g <= 1) return { lunedi: giorniPrima(lun, 7), fino: giorniPrima(lun, 1), quanti: 7 };
  return null;
}
