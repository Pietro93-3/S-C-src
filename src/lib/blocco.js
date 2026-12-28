// ─── LE TUE SETTIMANE ─────────────────────────────────────────────────────────
// Com'è andato un periodo, inizio contro fine: forza, carichi, corsa, circuiti e
// chilometri. Quello che non si è fatto resta vuoto e la pagina non lo mostra.
// Le settimane sono quelle del calendario, compresa quella in corso.
import { giorniPrima, giorniTra, lunediDi } from "./dateKeys.js";
import { tutteLeAlzate } from "./statsAlzate.js";
import { attivita, confrontabile, stessaProva, valoreRisultato, meglioDi } from "./recordCardio.js";
import { minutiCardioPerGiorno } from "./caricoAcutoCronico.js";
import { kmPerSettimana, riepilogoCardio } from "./statsCardio.js";
import { serieAllenanti } from "./statsIpertrofia.js";
import { kcalGiorno, mediaMobilePeso } from "./nutrizione.js";

const STESSA = 1.03;   // 5,0 e 5,1 km sono la stessa corsa: è il GPS

// Le corse fatte almeno due volte sulla stessa distanza e con lo stesso sforzo: una corsa
// facile e una tirata non dicono se si è migliorati. → [{ km, intensita, corse: [{ data, km, sec, passo }] }]
// L'Afterburner resta fuori: la sua Zona 2 è lenta apposta.
export function corseRipetute(cardioLog = {}, sessions = {}, { da = "", a = "9999" } = {}) {
  const corse = [];
  for (const data of new Set([...Object.keys(cardioLog || {}), ...Object.keys(sessions || {})])) {
    if (data < da || data > a) continue;
    for (const c of attivita(cardioLog || {}, sessions || {}, data)) if (c.tipo === "corsa" && !c.fuori && c.sec > 0) corse.push({ data, km: c.km, sec: c.sec, passo: c.sec / c.km, intensita: c.intensita || "" });
  }
  const gruppi = [];
  for (const c of corse.sort((x, y) => x.intensita.localeCompare(y.intensita) || x.km - y.km)) {
    const g = gruppi.at(-1);
    if (g && c.intensita === g[0].intensita && c.km <= g[0].km * STESSA) g.push(c); else gruppi.push([c]);
  }
  return gruppi.filter(g => g.length > 1).map(g => ({ km: Math.round(g[Math.floor(g.length / 2)].km * 10) / 10, intensita: g[0].intensita, corse: g.sort((x, y) => x.data.localeCompare(y.data)) }))
    .sort((x, y) => y.corse.length - x.corse.length || x.km - y.km);
}

// I circuiti rifatti uguali. `forza` va da 0 a 1 e più è alta meglio è, anche a tempo.
// → [{ nome, prove: [{ data, v, forza }] }], dal più recente
export function circuitiRipetuti(timerWodLog = {}, { da = "", a = "9999" } = {}) {
  const tutti = Object.entries(timerWodLog || {}).filter(([k]) => k >= da && k <= a)
    .flatMap(([data, l]) => (l || []).map(e => ({ e, data, v: valoreRisultato(e) }))).filter(x => x.e?.cond?.id && x.v?.valore > 0 && confrontabile(x.e))
    .sort((x, y) => y.data.localeCompare(x.data) || (y.e.ts || 0) - (x.e.ts || 0));
  const gruppi = [];
  for (const x of tutti) {
    const g = gruppi.find(q => stessaProva(q[0].e, x.e));
    if (g) g.push(x); else gruppi.push([x]);
  }
  return gruppi.filter(g => g.length > 1).map(g => {
    const n = g.map(x => x.v.valore), max = Math.max(...n), min = Math.min(...n);
    return { id: g[0].e.cond.id, nome: g[0].e.cond.nome || "Circuito", prove: g.reverse().map(({ data, v }) => ({ data, v, forza: v.piuAltoMeglio ? v.valore / max : min / v.valore })) };
  });
}

const primaEPoi = (lista, meglio) => ({ prima: lista[0], poi: lista.slice(1).reduce((m, x) => (meglio(x, m) ? x : m)) });

const media = l => l.reduce((t, x) => t + x, 0) / l.length;

// Peso: la media della prima settimana di pesate contro quella dell'ultima, perché due
// pesate secche misurano l'acqua. Sotto i dieci giorni non si dice niente.
function corpo({ bwLog, foodLog, da, oggi }) {
  const p = mediaMobilePeso(bwLog || {}).filter(x => x.date >= da && x.date <= oggi);
  const kcal = Object.entries(foodLog || {}).filter(([k]) => k >= da && k < oggi).map(([, v]) => kcalGiorno(v)).filter(v => v != null);
  const cibo = kcal.length ? { kcal: Math.round(media(kcal)), giorni: kcal.length } : null;
  if (p.length < 4 || giorniTra(p[0].date, p.at(-1).date) < 10) return cibo ? { peso: null, cibo } : null;
  const tra = (x, y) => media(p.filter(q => q.date >= x && q.date <= y).map(q => q.kg));
  const prima = tra(p[0].date, giorniPrima(p[0].date, -6)), poi = tra(giorniPrima(p.at(-1).date, 6), p.at(-1).date);
  return { peso: { prima, poi, delta: Math.round((poi - prima) * 10) / 10, punti: p.map(x => ({ key: x.date, v: x.media, grezzo: x.kg })) }, cibo };
}

// Lo stesso periodo, subito prima. Finisce nello stesso giorno della settimana: di lunedì
// una settimana appena cominciata si confronta con un'altra appena cominciata.
export function confrontaPrima({ settimane = 6, sessArr = [], sessions = {}, cardioLog = {}, bwLog = null, profile = {}, oggi }) {
  const da = giorniPrima(lunediDi(oggi), (settimane - 1) * 7), lungo = settimane * 7;
  const conta = (dal, al) => {
    const s = sessArr.filter(x => x.date >= dal && x.date <= al), c = riepilogoCardio(cardioLog, { dal, todayKey: al, sessions });
    const conMinuti = Object.entries(minutiCardioPerGiorno(cardioLog, sessions)).filter(([k, m]) => k >= dal && k <= al && m > 0).map(([k]) => k);
    const alz = tutteLeAlzate(sessions, profile, { bwLog, todayKey: al, giorni: giorniTra(dal, al) });
    return {
      da: dal, a: al, giorni: new Set([...s.map(x => x.date), ...conMinuti]).size,
      serie: s.reduce((t, x) => t + (x.sessione || []).reduce((n, ex) => n + serieAllenanti(ex).length, 0), 0),
      minuti: Math.round(c.minuti), km: Math.round((c.perTipo.corsa?.km || 0) * 10) / 10,
      forza: Object.fromEntries([...alz.principali, ...alz.altri].filter(a => a.delta != null && a.ultima >= dal).map(a => [a.chiave, a.delta])),
    };
  };
  const ora = conta(da, oggi), prima = conta(giorniPrima(da, lungo), giorniPrima(oggi, lungo));
  return prima.giorni ? { ora, prima } : null;
}

export function raccontaBlocco({ settimane = 6, sessArr = [], sessions = {}, cardioLog = {}, timerWodLog = {}, bwLog = null, foodLog = {}, profile = {}, oggi }) {
  const da = giorniPrima(lunediDi(oggi), (settimane - 1) * 7), dentro = k => k >= da && k <= oggi;
  const minuti = Object.entries(minutiCardioPerGiorno(cardioLog, sessions)).filter(([k, m]) => dentro(k) && m > 0).map(([k]) => k);
  const giorni = new Set([...sessArr.filter(s => dentro(s.date)).map(s => s.date), ...minuti]).size;
  if (!giorni) return { da, a: oggi, settimane, giorni };

  const { principali, altri } = tutteLeAlzate(sessions, profile, { bwLog, todayKey: oggi, giorni: giorniTra(da, oggi) });
  const nel = a => a.carichi.filter(c => dentro(c.data));
  const vive = [...principali, ...altri.filter(a => a.metrica === "kg").sort((x, y) => nel(y).length - nel(x).length)].filter(a => a.ultima >= da && a.valore > 0 && !a.daProfilo);
  const km = kmPerSettimana(cardioLog, { settimane, todayKey: oggi, sessions })[0] || null;
  return {
    da, a: oggi, settimane, giorni, km, corpo: corpo({ bwLog, foodLog, da, oggi }),
    forza: vive.filter(a => a.delta != null).slice(0, 3),
    carichi: vive.map(a => ({ chiave: a.chiave, nome: a.nome, zavorra: a.zavorra, punti: nel(a) })).filter(a => a.punti.length > 1).slice(0, 4),
    corse: corseRipetute(cardioLog, sessions, { da, a: oggi }).slice(0, 3).map(c => ({ km: c.km, intensita: c.intensita, ...primaEPoi(c.corse, (x, m) => x.passo < m.passo) })),
    circuiti: circuitiRipetuti(timerWodLog, { da, a: oggi }).slice(0, 3).map(c => ({ id: c.id, nome: c.nome, ...primaEPoi(c.prove, (x, m) => meglioDi(x.v, m.v)) })),
  };
}
