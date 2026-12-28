// ─── RECORD NEL CARDIO ────────────────────────────────────────────────────────
// Solo risultati confrontabili fra loro. La durata non è un record: starebbe a
// premiare chi allunga anche il lavoro facile. L'Afterburner resta fuori per lo
// stesso motivo, ma i suoi chilometri contano come termine di paragone.
import { tipoCardio } from "./cardioCircuito.js";
import { fmtPace } from "./runningStats.js";
import { fmtGiro } from "./giri.js";
import { eAfterburner } from "./afterburner.js";
import { eMio } from "./mieiCircuiti.js";
import { COND_WORKOUTS } from "../data/conditioning.js";

const SIMILE = 0.1;    // 5 km si confronta con 4,5–5,5 km
const it = n => String(Math.round(n * 100) / 100).replace(".", ",");

// ── Attività: distanza e, per la corsa, passo ─────────────────────────────────
export function attivita(cardioLog, sessions, data) {
  const out = [];
  for (const e of cardioLog[data] || []) {
    out.push({ rif: e.id, tipo: e.tipo, km: Number(e.distanzaKm) || 0, sec: (Number(e.durataMin) || 0) * 60 + (Number(e.durataSec) || 0), intensita: e.intensita || "" });
  }
  const s = sessions[data];
  (s?.sessione || []).forEach((ex, ei) => {
    const rd = ex.runData;
    if (rd) out.push({ rif: `ex-${ei}`, tipo: tipoCardio(rd), km: Number(rd.km) || 0, sec: Number(rd.sec) || 0, intensita: rd.intensita || "", fuori: eAfterburner(ex) });
  });
  if (s?.logE) out.push({ rif: "logE", tipo: s.logE.tipo || "altro", km: Number(s.logE.km) || 0, sec: (Number(s.logE.minuti) || 0) * 60 });
  return out.filter(a => a.km > 0);
}

function confronta(q, prima) {
  const altre = prima.filter(p => p.tipo === q.tipo);
  if (!altre.length) return null;
  const testi = [];
  if (q.tipo === "corsa" && q.km >= 1 && q.sec > 0) {
    const passo = Math.round(q.sec / q.km);
    // Chi ha già tenuto quel passo su una Distanza più lunga l'ha già battuto
    const valide = altre.filter(p => p.sec > 0 && p.km >= q.km * (1 - SIMILE));
    const simili = valide.some(p => p.km <= q.km * (1 + SIMILE));
    const meglio = Math.min(...valide.map(p => Math.round(p.sec / p.km)));
    if (simili && passo < meglio) testi.push(`${it(q.km)} km a ${fmtPace(passo)} al km, era ${fmtPace(meglio)}`);
  }
  const max = Math.max(...altre.map(p => p.km));
  if (q.km >= max + 0.1 - 1e-9) testi.push(`Distanza più lunga: ${it(q.km)} km, erano ${it(max)}`);
  return testi.join(" · ") || null;
}

// { [id della voce | "ex-<indice esercizio>"]: "5 km a 5:12 al km, era 5:20" }
export function recordAttivita(cardioLog = {}, sessions = {}, dkey) {
  const oggi = attivita(cardioLog, sessions, dkey);
  if (!oggi.length) return {};
  const prima = [];
  for (const d of new Set([...Object.keys(cardioLog), ...Object.keys(sessions)])) {
    if (d < dkey) prima.push(...attivita(cardioLog, sessions, d));
  }
  const out = {};
  for (const q of oggi) {
    const r = q.fuori ? null : confronta(q, prima);
    if (r) out[q.rif] = r;
    prima.push(q);
  }
  return out;
}

// ── Circuiti: meno tempo o più giri ───────────────────────────────────────────
// Finire prima è un merito solo dove il circuito chiede di finire prima: 40 minuti
// di Zona 2 o di ripetute col cronometro acceso non sono peggio di 30.
const PERCATEGORIA = new Set(["wc", "finisher", "power"]);
const A_TEMPO = new Set(COND_WORKOUTS
  .filter(w => PERCATEGORIA.has(w.categoria) || (w.categoria === "cai" && /minor tempo|corsa a tempo/i.test([w.nome, ...(w.corpo || [])].join(" "))))
  .map(w => w.id));

// Il risultato come numero, con il verso del miglioramento, o null.
// { valore, unita, piuAltoMeglio, extra? }
export function valoreRisultato(entry) {
  if (!entry) return null;
  const r = entry.risultato ?? {};
  // Il timer salva testo ("12:30 · 5 round", "7 round", "round 9 (9 reps)")
  const testo = typeof r === "string" ? r : "";
  const giriScritti = testo.match(/(\d+)\s*(?:round|gir[io])\b/i);
  if (entry.mode === "amrap") {
    const contati = (entry.giri || []).filter(g => g.completo).length;
    const giri = Number(r.round ?? r.rounds ?? (giriScritti ? giriScritti[1] : contati));
    // "7 round + 12 rip": le ripetizioni del giro non finito fanno da spareggio
    const extra = Number(testo.match(/\+\s*(\d+)\s*rip/i)?.[1]) || 0;
    return Number.isFinite(giri) ? { valore: giri, unita: giri === 1 ? "giro" : "giri", piuAltoMeglio: true, ...(extra ? { extra } : {}) } : null;
  }
  if (entry.mode === "deathby") {
    const m = testo.match(/round\s*(\d+)/i);
    return m ? { valore: Number(m[1]), unita: "round", piuAltoMeglio: true } : null;
  }
  const t = testo.match(/^\s*(\d{1,3}):(\d{2})\b/);
  const sec = t ? Number(t[1]) * 60 + Number(t[2]) : Number(r.sec ?? r.secondi ?? r.tempo);
  if (Number.isFinite(sec) && sec > 0) return { valore: sec, unita: "s", piuAltoMeglio: false };
  return null;
}

// Due risultati si confrontano se è la stessa prova: stesso circuito, stessa
// versione, stesso formato. A tempo, se i giri sono segnati devono essere uguali.
export function stessaProva(a, b) {
  if (!a?.cond?.id || a.cond.id !== b?.cond?.id || a.mode !== b.mode) return false;
  if ((a.cond.versione || "Classica") !== (b.cond.versione || "Classica")) return false;
  if ((a.cond.mio?.prova || "") !== (b.cond.mio?.prova || "")) return false;   // tempi o esercizi cambiati
  if (a.mode === "fortime") {
    const n = e => (e.giri || []).filter(g => g.completo).length;
    // Un finisher si fa da 3 a 5 giri: senza sapere quanti, il tempo non dice niente
    if (a.cond.categoria === "finisher" || b.cond.categoria === "finisher") return n(a) === n(b);
    return !n(a) || !n(b) || n(a) === n(b);
  }
  return (a.sub || "") === (b.sub || "");
}

export const confrontabile = e => ["amrap", "deathby"].includes(e?.mode) || (e?.mode === "fortime" && (A_TEMPO.has(e.cond?.id) || eMio(e.cond?.id)));
export const testoValore = v => (v.unita === "s" ? fmtGiro(v.valore) : `${v.valore} ${v.unita}${v.extra ? ` + ${v.extra} rip.` : ""}`);
export const meglioDi = (a, b) => {
  const p = v => v.valore + (v.extra || 0) / 10000;
  return a.piuAltoMeglio ? p(a) > p(b) : p(a) < p(b);
};

// { [id del risultato]: "12:30, era 13:05" }
export function recordCircuiti(timerWodLog = {}, dkey) {
  const oggi = (timerWodLog[dkey] || []).filter(e => e?.cond?.id);
  if (!oggi.length) return {};
  const prima = Object.keys(timerWodLog).filter(d => d < dkey).flatMap(d => timerWodLog[d] || []);
  const out = {};
  for (const e of oggi) {
    const v = valoreRisultato(e);
    if (v && confrontabile(e)) {
      const vecchi = prima.filter(p => stessaProva(p, e)).map(valoreRisultato).filter(Boolean);
      if (vecchi.length) {
        const meglio = vecchi.reduce((m, x) => (meglioDi(x, m) ? x : m));
        const era = v.unita === "s" ? `era ${testoValore(meglio)}` : `erano ${meglio.extra ? testoValore(meglio) : meglio.valore}`;
        if (meglioDi(v, meglio)) out[e.id] = `${testoValore(v)}, ${era}`;
      }
    }
    prima.push(e);
  }
  return out;
}
