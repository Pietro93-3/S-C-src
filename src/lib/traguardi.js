// ─── TRAGUARDI ────────────────────────────────────────────────────────────────
// "100 kg di panca entro aprile", "10 km in 50 minuti entro giugno". Si salva solo
// cosa si vuole (pb_traguardi); a che punto si è lo dicono i dati:
//   { id, tipo: "forza", chiave, nome, unita, valore, entro, dal, partenza }
//   { id, tipo: "corsa", km, sec, entro, dal, partenza }
import { giorniPrima, giorniTra } from "./dateKeys.js";
import { projectTime } from "./runningStats.js";

export const FINESTRA = 90, GIORNI_CORSA = 60;
const MIN_PUNTI = 3, MIN_GIORNI = 21;

// La pendenza al giorno di una serie di { data, v }, o null se è troppo corta
export function passoAlGiorno(punti) {
  if (punti.length < MIN_PUNTI || giorniTra(punti[0].data, punti.at(-1).data) < MIN_GIORNI) return null;
  const x = punti.map(p => giorniTra(punti[0].data, p.data)), mx = x.reduce((a, b) => a + b, 0) / x.length;
  const my = punti.reduce((a, p) => a + p.v, 0) / punti.length;
  const den = x.reduce((a, v) => a + (v - mx) ** 2, 0);
  return den ? x.reduce((a, v, i) => a + (v - mx) * (punti[i].v - my), 0) / den : null;
}

// Trazioni e dip: il traguardo è il disco, non il peso col corpo
export const valoreForza = (a, v = a?.valore) => (a?.zavorra ? Math.max(0, Math.round((v - a.peso) * 2) / 2) : v || 0);

// Quanto si varrebbe su quella distanza: la prova migliore degli ultimi 60 giorni.
// Una corsetta non dice niente su una gara lunga, quindi serve almeno il 40%.
export function stimaCorsa(runs, km, data) {
  const dal = giorniPrima(data, GIORNI_CORSA);
  const v = runs.filter(r => r.date >= dal && r.date <= data && r.km >= km * 0.4).map(r => projectTime(r.km, r.sec, km));
  return v.length ? Math.round(Math.min(...v)) : null;
}

// → { ora, quota: 0..1, stato, alla: valore previsto alla scadenza, giorni, quando }
// stato: "fatto" | "scaduto" | "bene" | "ritardo" | "fermo" | "pochi"
export function puntoTraguardo(t, { alzate = [], runs = [], oggi }) {
  const forza = t.tipo === "forza", su = forza ? 1 : -1;
  let ora, punti, fatto;
  const inizio = giorniPrima(oggi, FINESTRA);
  if (forza) {
    const a = alzate.find(x => x.chiave === t.chiave);
    ora = a ? valoreForza(a) : 0;
    punti = (a?.punti || []).filter(p => p.data >= inizio).map(p => ({ data: p.data, v: valoreForza(a, p.v) }));
    // Raggiunto una volta resta raggiunto, anche se poi si scarica
    fatto = ora >= t.valore || (a?.punti || []).some(p => p.data >= t.dal && valoreForza(a, p.v) >= t.valore);
  } else {
    ora = stimaCorsa(runs, t.km, oggi);
    punti = runs.filter(r => r.date >= inizio && r.date <= oggi).map(r => ({ data: r.date, v: stimaCorsa(runs, t.km, r.date) })).filter(p => p.v);
    // Una stima non basta: conta averla corsa
    fatto = runs.some(r => r.date >= t.dal && r.date <= oggi && r.km >= t.km * 0.98 && r.sec / r.km <= t.sec / t.km + 1e-9);
  }
  const meta = forza ? t.valore : t.sec, giorni = giorniTra(oggi, t.entro);
  const da = t.partenza || ora || 0;
  const quota = fatto ? 1 : !ora || meta === da ? 0 : Math.min(0.99, Math.max(0, (ora - da) / (meta - da)));
  const base = { ora, quota, giorni };
  if (fatto) return { ...base, stato: "fatto" };
  if (giorni < 0) return { ...base, stato: "scaduto" };
  const passo = ora ? passoAlGiorno(punti) : null;
  if (passo == null) return { ...base, stato: "pochi" };
  if (passo * su <= 1e-4) return { ...base, stato: "fermo" };
  const alla = ora + passo * giorni, servono = Math.ceil((meta - ora) / passo);
  const quando = servono < 1000 ? giorniPrima(oggi, -servono) : null;
  return { ...base, stato: (alla - meta) * su >= 0 ? "bene" : "ritardo", alla, quando };
}
