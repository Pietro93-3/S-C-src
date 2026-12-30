// ─── COSA ALLENA UN PROTOCOLLO, PRIMA DI FARLO ────────────────────────────────
// Le serie a settimana di ogni muscolo e l'intensità media. Si costruiscono le sedute vere,
// come andranno in calendario, e si contano con la stessa funzione di Progressi: così il
// numero visto qui è quello che si ritrova là dopo averle fatte.
import { compilaProtocollo } from "./metodi.js";
import { buildSessioneProtocollo, generaSlotCalendario } from "./schedule.js";
import { aSettimane, sedutaDelGiorno } from "./settimane.js";
import { serieSettimanaliPerGruppo } from "./statsIpertrofia.js";
import { chiaveCarico, liftDaNome } from "./carichiRiferimento.js";
import { isWeightedLift } from "./weightedLifts.js";
import { trainingMax } from "./metodo531.js";
import { leggiFinisher } from "./finisher.js";
import { giorniPrima } from "./dateKeys.js";

const LUNEDI = "2001-01-01"; // un lunedì qualunque: contano solo le distanze
const ALZATE = ["squat", "bench", "dead", "military", "pullupZav", "dipZav"];
const PCT_SCRITTA = ["percentuale_p3", "pyr7", "wave6"]; // qui `pct` è già del massimale
const numero = v => Number(String(v ?? "").replace(",", ".")) || 0;
const media = l => l.reduce((t, x) => t + x, 0) / l.length;

// → [{ date, w, sessione }]
function sedute(p, { giorni, ordine, rms }) {
  if (aSettimane(p)) return p.piano.flatMap((s, w) => s.map((voci, g) => ({ date: giorniPrima(LUNEDI, -(w * 7 + g)), w, sessione: voci.length ? sedutaDelGiorno(p, { voci, settimana: w, giorno: g, giro: 0 }, { rms }).sessione : [] })));
  const c = compilaProtocollo(p), fatte = new Map();
  return generaSlotCalendario({ protocollo: c, giorni, dataDal: LUNEDI, ordine }).map(({ date, giornoTipoIdx: i, settimana: w }) => {
    const k = `${i}-${w}`;
    if (!fatte.has(k)) fatte.set(k, buildSessioneProtocollo(c, i, w, rms).sessione);
    return { date, w, sessione: fatte.get(k) };
  });
}

// Come se fosse fatta: "8-10" e i cedimenti valgono una serie, i riscaldamenti no
const daFare = s => s.sforzo !== "warmup" && s.tipo !== "warmup" && !(numero(s.sec) > 0 && !numero(s.reps));
function svolta(ex, conFacoltative) {
  if (ex.finisher) return { ...ex, finisher: { fatti: ex.giriCircuito || leggiFinisher(ex.condData)?.giri || 0 } };
  if (!ex.serie?.length) return ex;
  const n = ex.serie.filter(daFare).length, tutte = conFacoltative && ex.serieMax > n ? ex.serieMax : n;
  return { ...ex, serie: Array.from({ length: tutte }, () => ({ reps: 1 })) };
}

// `rif`: i carichi di riferimento (riferimentiTutti), `bw`: il peso, per trazioni e dip zavorrati.
// → null se non c'è niente da contare, o { settimane, gruppi: { id: { da, a, volte } },
//     pct: null | { media, settimane: [n | null], esercizi: [{ nome, da, a }] } }
export function stimaProtocollo(p, { giorni = [], ordine = null, rif = {}, bw = 0 } = {}) {
  // Senza un massimale si parte da 100: i metodi restano in proporzione, e i kg sono già la percentuale
  const rms = {};
  for (const l of ALZATE) { rms[l] = Number(rif[l]) || 100; rms[`${l}_tm`] = trainingMax(rms[l]); }
  const tutte = sedute(p, { giorni, ordine, rms });
  if (!tutte.length) return null;
  const settimane = aSettimane(p) ? p.piano.length : p.settimane;
  const conta = extra => serieSettimanaliPerGruppo(tutte.map(s => ({ date: s.date, sessione: s.sessione.map(e => svolta(e, extra)) })), { settimane, dal: LUNEDI });
  const min = conta(false), max = conta(true);
  const gruppi = Object.fromEntries(Object.keys(min).map(g => [g, { da: min[g].serieSettimana, a: max[g].serieSettimana, volte: min[g].frequenza }]));

  const punti = []; // una per serie: { nome, w, v }
  for (const { w, sessione } of tutte) for (const ex of sessione) {
    const lift = ex.lift || liftDaNome(ex.nome), metodo = ex.tipo && ex.tipo !== "standard";
    const rm = metodo ? rms[lift] : Number(rif[lift] || rif[chiaveCarico(ex.nome)]) || 0;
    for (const s of ex.serie || []) {
      if (!daFare(s)) continue;
      const kg = numero(s.kg) + (!metodo && isWeightedLift(lift) && numero(s.kg) > 0 ? bw : 0);
      const v = PCT_SCRITTA.includes(ex.tipo) ? numero(s.pct) : kg > 0 && rm > 0 ? (kg / rm) * 100 : 0;
      if (v > 0) punti.push({ nome: ex.nome, w, v: Math.min(100, v) });
    }
  }
  const nomi = [...new Set(punti.map(x => x.nome))], arr = Math.round;
  const pct = punti.length ? {
    media: arr(media(punti.map(x => x.v))),
    settimane: Array.from({ length: settimane }, (_, w) => { const l = punti.filter(x => x.w === w); return l.length ? arr(media(l.map(x => x.v))) : null; }),
    esercizi: nomi.map(nome => {
      const sue = punti.filter(x => x.nome === nome), sett = [...new Set(sue.map(x => x.w))].sort((a, b) => a - b), di = w => arr(media(sue.filter(x => x.w === w).map(x => x.v)));
      return { nome, da: di(sett[0]), a: di(sett.at(-1)) };
    }),
  } : null;
  return pct || Object.values(gruppi).some(g => g.a > 0) ? { settimane, gruppi, pct } : null;
}
