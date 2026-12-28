// ─── LE TUE SETTIMANE ─────────────────────────────────────────────────────────
// Com'è andato un periodo, inizio contro fine: forza, carichi, corsa, circuiti e
// chilometri. Quello che non si è fatto resta vuoto e la pagina non lo mostra.
// Le settimane sono quelle del calendario, compresa quella in corso.
import { giorniPrima, giorniTra, lunediDi } from "./dateKeys.js";
import { tutteLeAlzate } from "./statsAlzate.js";
import { attivita, confrontabile, stessaProva, valoreRisultato, meglioDi } from "./recordCardio.js";
import { minutiCardioPerGiorno } from "./caricoAcutoCronico.js";
import { kmPerSettimana } from "./statsCardio.js";

const STESSA = 1.03;   // 5,0 e 5,1 km sono la stessa corsa: è il GPS

// Le corse fatte almeno due volte sulla stessa distanza. → [{ km, corse: [{ data, km, sec, passo }] }]
// L'Afterburner resta fuori: la sua Zona 2 è lenta apposta.
export function corseRipetute(cardioLog = {}, sessions = {}, { da = "", a = "9999" } = {}) {
  const corse = [];
  for (const data of new Set([...Object.keys(cardioLog || {}), ...Object.keys(sessions || {})])) {
    if (data < da || data > a) continue;
    for (const c of attivita(cardioLog || {}, sessions || {}, data)) if (c.tipo === "corsa" && !c.fuori && c.sec > 0) corse.push({ data, km: c.km, sec: c.sec, passo: c.sec / c.km });
  }
  const gruppi = [];
  for (const c of corse.sort((x, y) => x.km - y.km)) {
    const g = gruppi.at(-1);
    if (g && c.km <= g[0].km * STESSA) g.push(c); else gruppi.push([c]);
  }
  return gruppi.filter(g => g.length > 1).map(g => ({ km: Math.round(g[Math.floor(g.length / 2)].km * 10) / 10, corse: g.sort((x, y) => x.data.localeCompare(y.data)) }))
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

export function raccontaBlocco({ settimane = 6, sessArr = [], sessions = {}, cardioLog = {}, timerWodLog = {}, bwLog = null, profile = {}, oggi }) {
  const da = giorniPrima(lunediDi(oggi), (settimane - 1) * 7), dentro = k => k >= da && k <= oggi;
  const minuti = Object.entries(minutiCardioPerGiorno(cardioLog, sessions)).filter(([k, m]) => dentro(k) && m > 0).map(([k]) => k);
  const giorni = new Set([...sessArr.filter(s => dentro(s.date)).map(s => s.date), ...minuti]).size;
  if (!giorni) return { da, a: oggi, settimane, giorni };

  const { principali, altri } = tutteLeAlzate(sessions, profile, { bwLog, todayKey: oggi, giorni: giorniTra(da, oggi) });
  const nel = a => a.carichi.filter(c => dentro(c.data));
  const vive = [...principali, ...altri.filter(a => a.metrica === "kg").sort((x, y) => nel(y).length - nel(x).length)].filter(a => a.ultima >= da && a.valore > 0 && !a.daProfilo);
  const km = kmPerSettimana(cardioLog, { settimane, todayKey: oggi, sessions })[0] || null;
  return {
    da, a: oggi, settimane, giorni, km,
    forza: vive.filter(a => a.delta != null).slice(0, 3),
    carichi: vive.map(a => ({ chiave: a.chiave, nome: a.nome, zavorra: a.zavorra, punti: nel(a) })).filter(a => a.punti.length > 1).slice(0, 4),
    corse: corseRipetute(cardioLog, sessions, { da, a: oggi }).slice(0, 3).map(c => ({ km: c.km, ...primaEPoi(c.corse, (x, m) => x.passo < m.passo) })),
    circuiti: circuitiRipetuti(timerWodLog, { da, a: oggi }).slice(0, 3).map(c => ({ id: c.id, nome: c.nome, ...primaEPoi(c.prove, (x, m) => meglioDi(x.v, m.v)) })),
  };
}
