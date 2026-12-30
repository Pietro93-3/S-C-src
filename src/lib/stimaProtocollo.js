// ─── COSA ALLENA UN PROTOCOLLO, PRIMA DI FARLO ────────────────────────────────
// Le serie a settimana di ogni muscolo, l'intensità media, se è più forza o massa, il cardio. Si costruiscono le sedute vere,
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
import { eAfterburner, pianoAfterburner } from "./afterburner.js";
import { bozzaCardio, siRegistraComeCardio } from "./cardioCircuito.js";
import { timerDelCircuito } from "./fasiCatalogo.js";
import { tappeFasi, pesoFase } from "./fasi.js";
import { riepilogoCardio } from "./statsCardio.js";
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

// ── Forza, massa o resistenza ──
// Le fasce di Progressi (1-5, 6-12, 13 o più), con la percentuale a correggere: cinque
// ripetizioni leggere non sono forza, e otto all'85% non sono solo massa. Un cedimento senza
// ripetizioni scritte si giudica dalla percentuale; senza nemmeno quella resta fuori.
function rivolta(reps, pct) {
  const n = String(reps ?? "").split("-").map(Number).filter(x => x > 0), r = n.length ? media(n) : 0;
  if (!r) return !pct ? null : pct >= 85 ? "forza" : pct >= 65 ? "massa" : "resistenza";
  if (r > 12) return "resistenza";
  if (r <= 5) return pct && pct < 75 ? "massa" : "forza";
  return pct >= 85 ? "forza" : "massa";
}
const PREVALE = 0.6, CONTA = 0.25;
function orientamento(serie) {
  if (!serie.length) return null;
  const q = Object.fromEntries(["forza", "massa", "resistenza"].map(k => [k, serie.filter(x => x === k).length / serie.length]));
  const [prima, ...altre] = Object.entries(q).sort((a, b) => b[1] - a[1]);
  return { quote: Object.fromEntries(Object.entries(q).map(([k, v]) => [k, Math.round(v * 100)])), verso: prima[1] >= PREVALE ? [prima[0]] : [prima[0], ...altre.filter(x => x[1] >= CONTA).map(x => x[0])] };
}

// ── Cardio e condizionamento ──
// I minuti previsti: quelli scritti, quelli del cronometro, o i primi che dice lo schema. 0 = non si sa
function minutiPrevisti(ex) {
  if (ex.previsto) return numero(ex.previsto.durataMin);
  if (eAfterburner(ex)) return numero(pianoAfterburner(ex, {}).min); // come nel diario, solo la Zona 2
  const t = timerDelCircuito(ex);
  if (t?.mode === "fasi") return tappeFasi(t.cfg).reduce((s, x) => s + pesoFase(x, t.cfg.mezzo), 0) / 60;
  const scritti = (ex.condData?.schema || []).join(" ").match(/durata:?\s*(\d+)/i);
  return numero(t?.cfg?.amrapMin) || numero(t?.cfg?.capMin) || numero(scritti?.[1]);
}
function cardio(tutte, settimane) {
  const sedi = {}, senza = new Set(), circuiti = {}, perSett = Array(settimane).fill(0);
  for (const { date, w, sessione } of tutte) for (const ex of sessione) {
    const cat = ex.condData?.categoria;
    if (cat && !ex.condData.mio) circuiti[cat] = (circuiti[cat] || 0) + 1;
    // I Work Capacity contano come circuiti: i loro minuti l'app non li scrive da sola
    if (!siRegistraComeCardio(ex) || cat === "wc") continue;
    const min = minutiPrevisti(ex), { tipo, intensita, distanzaKm } = bozzaCardio(ex, {});
    if (!min) { senza.add(ex.nome); continue; }
    perSett[w] += min;
    (sedi[date] ||= { sessione: [] }).sessione.push({ runData: { tipo: ex.aft?.tipo || tipo, intensita, sec: min * 60, km: numero(distanzaKm) } });
  }
  const r = riepilogoCardio({}, { giorni: settimane * 7, dal: LUNEDI, sessions: sedi });
  if (!r.sessioni && !senza.size && !Object.keys(circuiti).length) return null;
  const aSett = n => Math.round((n / settimane) * 10) / 10;
  return {
    minuti: r.minutiSettimana, equivalenti: r.equivalentiSettimana, volte: aSett(r.sessioni), settimane: perSett.map(Math.round), senza: [...senza],
    intensita: Object.fromEntries(Object.entries(r.perIntensita).map(([k, m]) => [k, Math.round(m / settimane)])),
    circuiti: Object.fromEntries(Object.entries(circuiti).map(([k, n]) => [k, aSett(n)])),
  };
}

// `rif`: i carichi di riferimento (riferimentiTutti), `bw`: il peso, per trazioni e dip zavorrati.
// → null se non c'è niente da contare, o { settimane, gruppi: { id: { da, a, volte } },
//     fini: null | { quote, verso, da, a }, cardio: null | {…},
//     pct: null | { media, settimane: [n | null], esercizi: [{ nome, da, a, picco? }] } }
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

  const punti = [], serie = []; // una per serie: { nome, w, v } e { w, r }
  for (const { w, sessione } of tutte) for (const ex of sessione) {
    const lift = ex.lift || liftDaNome(ex.nome), metodo = ex.tipo && ex.tipo !== "standard";
    const rm = metodo ? rms[lift] : Number(rif[lift] || rif[chiaveCarico(ex.nome)]) || 0;
    for (const s of ex.serie || []) {
      if (!daFare(s)) continue;
      const kg = numero(s.kg) + (!metodo && isWeightedLift(lift) && numero(s.kg) > 0 ? bw : 0);
      const v = PCT_SCRITTA.includes(ex.tipo) ? numero(s.pct) : kg > 0 && rm > 0 ? (kg / rm) * 100 : 0;
      const r = rivolta(s.reps, v);
      if (r) serie.push({ w, r });
      if (v > 0) punti.push({ nome: ex.nome, w, v: Math.min(100, v) });
    }
  }
  const nomi = [...new Set(punti.map(x => x.nome))], arr = Math.round;
  const pct = punti.length ? {
    media: arr(media(punti.map(x => x.v))),
    settimane: Array.from({ length: settimane }, (_, w) => { const l = punti.filter(x => x.w === w); return l.length ? arr(media(l.map(x => x.v))) : null; }),
    esercizi: nomi.map(nome => {
      const sue = punti.filter(x => x.nome === nome), sett = [...new Set(sue.map(x => x.w))].sort((a, b) => a - b), di = w => arr(media(sue.filter(x => x.w === w).map(x => x.v)));
      const da = di(sett[0]), a = di(sett.at(-1)), picco = Math.max(...sett.map(di));
      // Con lo scarico in fondo la prima e l'ultima da sole direbbero che non sale
      return { nome, da, a, ...(picco > Math.max(da, a) ? { picco } : {}) };
    }),
  } : null;
  // Con almeno quattro settimane si dice anche se cambia strada dalla prima metà alla seconda
  const di = f => orientamento(serie.filter(f).map(x => x.r)), fini = di(() => true), meta = settimane / 2;
  if (fini && settimane >= 4) { fini.da = di(x => x.w < meta)?.verso; fini.a = di(x => x.w >= meta)?.verso; }
  const c = cardio(tutte, settimane);
  return pct || c || Object.values(gruppi).some(g => g.a > 0) ? { settimane, gruppi, pct, fini, cardio: c } : null;
}
