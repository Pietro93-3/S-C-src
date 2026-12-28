// ─── AFTERBURNER ──────────────────────────────────────────────────────────────
// Zona 2 lunga e, subito dopo, qualche sprint. Ha una scheda sua: un profilo al
// posto del testo e un cronometro che passa da una tappa all'altra.
// Nella sessione: `aft` = le modifiche al piano di quel giorno (solo quelle);
// `runData` = il cardio fatto, con `sprint: { n, sec, riposo }` accanto ai campi comuni.
// Se gli sprint o le pause non sono tutti uguali ci sono anche gli elenchi `secs` (uno per
// sprint) e `pause` (una in meno): si leggono sempre con `sprintDi` e `pauseDi`.
// I minuti che contano nei Progressi sono quelli della Zona 2.
import { bozzaCardio, tipoCardio } from "./cardioCircuito.js";
import { CARDIO_TYPES } from "../data/cardio.js";

export const eAfterburner = ex => !!ex?.condData && (ex.condData.condId === "cbi-4" || (!ex.condData.mio && /^AFTERBURNER/i.test(ex.nome || "")));
export const nomeMezzo = tipo => CARDIO_TYPES.find(t => t.id === tipo)?.label || "Altro";
export const minuti = sec => Math.round((Number(sec) || 0) / 60);

export const sprintDi = p => Array.from({ length: p?.n || 0 }, (_, i) => p.secs?.[i] ?? p.sec);
export const pauseDi = p => Array.from({ length: Math.max(0, (p?.n || 0) - 1) }, (_, i) => p.pause?.[i] ?? p.riposo);

// Dagli elenchi alla forma corta: un numero solo dove sono tutti uguali
export function riassumiSprint(secs, pause) {
  const uguali = l => l.every(x => x === l[0]);
  if (!secs.length) return null;
  const note = pause.filter(x => x != null);
  return {
    n: secs.length, sec: secs[0], ...(uguali(secs) ? {} : { secs }),
    ...(note.length !== secs.length - 1 || !note.length ? {} : uguali(note) ? { riposo: note[0] } : { pause: note }),
  };
}

// L'ultimo fatto prima di quel giorno
export function ultimoAfterburner(sessions = {}, primaDi) {
  for (const data of Object.keys(sessions).filter(k => !primaDi || k < primaDi).sort().reverse()) {
    const ex = sessions[data]?.sessione?.find(e => eAfterburner(e) && e.runData?.sec > 0);
    if (ex) return { data, ...ex.runData, tipo: tipoCardio(ex.runData), riposo: ex.aft?.riposo ?? ex.runData.sprint?.riposo, pause: ex.aft?.pause };
  }
  return null;
}

// Gli sprint li dà la versione scelta; minuti, mezzo e riposo si ritrovano come
// l'ultima volta. La prima volta si parte dal minimo dello schema: 30 min, 2 di riposo.
export function pianoAfterburner(ex, sessions = {}, dkey) {
  const ultimo = ultimoAfterburner(sessions, dkey);
  const sprint = ex.condData?.versione === "avanzata" ? { n: 5, sec: 60 } : { n: 3, sec: 30 };
  return {
    tipo: ultimo?.tipo || bozzaCardio(ex, sessions).tipo,
    min: ultimo ? Math.max(1, minuti(ultimo.sec)) : 30,
    ...sprint,
    riposo: ultimo?.riposo || 120,
    ...(ultimo?.pause ? { pause: ultimo.pause } : {}),
    ...(ex.aft ? { pause: undefined, ...ex.aft } : {}),
  };
}

export function tappeAfterburner(piano) {
  const t = [{ tipo: "zona2", sec: Math.round(piano.min * 60) }], secs = sprintDi(piano), pause = pauseDi(piano);
  for (let i = 1; i <= piano.n; i++) {
    t.push({ tipo: "sprint", sec: secs[i - 1], n: i });
    if (i < piano.n && pause[i - 1] > 0) t.push({ tipo: "riposo", sec: pause[i - 1] });
  }
  return t;
}

// A che punto si è dopo t secondi. i = -1 durante la preparazione. Una tappa con
// `sec: null` (400 metri, "finché tocco") non finisce da sola: resta = Infinity.
export function posizione(tappe, t) {
  if (t < 0) return { i: -1, inFase: 0, resta: -t, finito: false };
  let acc = 0;
  for (let i = 0; i < tappe.length; i++) {
    const sec = tappe[i].sec ?? Infinity;
    if (t < acc + sec - 1e-6) return { i, inFase: t - acc, resta: acc + sec - t, finito: false };
    acc += sec;
  }
  return { i: tappe.length, inFase: 0, resta: 0, finito: true };
}

// Saltare accorcia la tappa a quanto si è fatto davvero: il tempo trascorso resta
// valido e i minuti registrati sono quelli reali.
export function saltaTappa(tappe, t) {
  const { i, inFase, finito } = posizione(tappe, t);
  if (i < 0 || finito) return tappe;
  return tappe.map((x, k) => (k === i ? { ...x, sec: inFase, saltata: true } : x));
}

// "Fatto": chiude una tappa aperta col tempo che ci è voluto. Si può ripensarci
// finché si è nella tappa dopo.
export function segnaTappa(tappe, t) {
  const { i, inFase, finito } = posizione(tappe, t);
  if (i < 0 || finito || tappe[i].sec != null) return tappe;
  return tappe.map((x, k) => (k === i ? { ...x, sec: inFase, fatta: true } : x));
}
export function riapriTappa(tappe, t) {
  const { i, finito } = posizione(tappe, t);
  if (finito || !tappe[i - 1]?.fatta) return tappe;
  return tappe.map((x, k) => (k === i - 1 ? { ...x, sec: null, fatta: false } : x));
}

// Serve altro fiato: la tappa in corso si allunga
export function allungaTappa(tappe, t, sec) {
  const { i, finito } = posizione(tappe, t);
  if (i < 0 || finito || tappe[i].sec == null) return tappe;
  return tappe.map((x, k) => (k === i ? { ...x, sec: x.sec + sec } : x));
}

export function finisciQui(tappe, t) {
  const { i, finito } = posizione(tappe, t);
  return finito ? tappe : saltaTappa(tappe, t).slice(0, Math.max(0, i) + 1);
}

export function risultatoTappe(tappe) {
  // Le pause sono quelle tenute davvero, accorciate o allungate che siano
  const secs = [], pause = [];
  let pausa = 0;
  for (const x of tappe) {
    if (x.tipo === "riposo") pausa += x.sec;
    else if (x.tipo === "sprint" && !x.saltata) { if (secs.length) pause.push(Math.round(pausa)); secs.push(x.sec); pausa = 0; }
  }
  return {
    sec: Math.max(1, Math.round(tappe.find(x => x.tipo === "zona2")?.sec || 0)),
    sprint: riassumiSprint(secs, pause),
  };
}

// "5 min più dell'ultima volta": solo a parità di mezzo, 40 minuti di corsa e 45
// di cyclette non dicono chi ha fatto di più.
export function confrontoAfterburner(rd, ultimo) {
  if (!rd?.sec || !ultimo || ultimo.tipo !== tipoCardio(rd)) return null;
  const d = minuti(rd.sec) - minuti(ultimo.sec);
  if (!d) return "Come l'ultima volta";
  return `${Math.abs(d)} min ${d > 0 ? "più" : "meno"} dell'ultima volta`;
}

export const testoRiposo = s => (s < 60 ? `${s} s` : s % 60 ? `${Math.floor(s / 60) ? `${Math.floor(s / 60)} min ` : ""}${s % 60} s` : `${s / 60} min`);
export const testoSprint = p => (new Set(sprintDi(p)).size > 1 ? `${p.n} sprint` : `${p.n} × ${sprintDi(p)[0]} s`);
export const fraseSprint = p => `${p.n} sprint${new Set(sprintDi(p)).size > 1 ? "" : ` da ${sprintDi(p)[0]} s`}`;
export function testoPause(p) {
  const l = pauseDi(p).filter(x => x != null);
  if (!l.length) return null;
  const [a, b] = [Math.min(...l), Math.max(...l)];
  if (a !== b) return `pause da ${testoRiposo(a)} a ${testoRiposo(b)}`;
  return a ? `${testoRiposo(a)} di riposo` : "senza pause";
}
