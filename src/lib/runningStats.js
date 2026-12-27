// ─── ANALISI CORSA ────────────────────────────────────────────────────────────
// Da una prova (distanza in km + tempo in secondi) ricava passo, velocità,
// livello di forma e proiezioni sulle distanze di gara.
//
// Metodo: le proiezioni e la classificazione usano la formula di Riegel
//   T2 = T1 · (D2/D1)^1.06
// che modella come il tempo cresce con la distanza per un atleta di endurance.
// La classificazione normalizza la prova a un "5 km equivalente", così è
// indipendente dalla distanza corsa. Attenzione: Riegel assume uno sforzo
// costante/da gara — una corsa lenta (CBI) sottostima il potenziale reale.

const RIEGEL = 1.06;

export const RACE_DISTANCES = [
  { label: "5 km", km: 5 },
  { label: "10 km", km: 10 },
  { label: "Mezza maratona", km: 21.0975 },
  { label: "Maratona", km: 42.195 },
];

// Tempo previsto (secondi) su targetKm data una prova (km, totalSec)
export function projectTime(km, totalSec, targetKm) {
  return totalSec * Math.pow(targetKm / km, RIEGEL);
}

// Livello dal 5 km equivalente (secondi). Bande amatoriali, neutre per sesso.
export function runningLevel(eq5kSec) {
  const min = eq5kSec / 60;
  if (min >= 32) return { id: "principiante", label: "Principiante", colore: "#58A6FF",
    desc: "Stai costruendo la base aerobica. Concentrati sulla continuità e sul correre a ritmo conversazionale." };
  if (min >= 27) return { id: "amatoriale", label: "Amatoriale", colore: "#3FB950",
    desc: "Buona base di corsa. Alterna corse lente lunghe a qualche seduta più veloce per crescere." };
  if (min >= 23) return { id: "intermedio", label: "Intermedio", colore: "#CFEF32",
    desc: "Corridore allenato. Lavori di soglia e ripetute ti faranno fare il salto successivo." };
  if (min >= 19.5) return { id: "avanzato", label: "Avanzato", colore: "#F0883E",
    desc: "Livello avanzato amatoriale. La cura di volume, soglia e VO2max fa la differenza." };
  return { id: "competitivo", label: "Competitivo", colore: "#F85149",
    desc: "Ritmi da agonista. La periodizzazione e il recupero diventano determinanti." };
}

// Analisi completa. Ritorna null se i dati non sono validi.
export function runningStats(km, totalSec) {
  const k = Number(km), t = Number(totalSec);
  if (!(k > 0) || !(t > 0)) return null;
  const paceSecPerKm = t / k;
  const speedKmh = k / (t / 3600);
  const eq5kSec = projectTime(k, t, 5);
  return {
    km: k,
    totalSec: t,
    paceSecPerKm,
    speedKmh,
    eq5kSec,
    level: runningLevel(eq5kSec),
    projections: RACE_DISTANCES.map(r => ({ ...r, sec: projectTime(k, t, r.km) })),
  };
}

// Raccoglie tutte le corse dalle due fonti — Aerobica (cardioLog, tipo "corsa")
// e sessioni CBI/endurance (runData) — in { date, km, sec }, ordinate per data.
export function collectRuns(cardioLog = {}, sessions = {}) {
  const runs = [];
  Object.entries(cardioLog).forEach(([date, list]) => {
    (list || []).forEach(e => {
      if (e.tipo !== "corsa") return;
      const km = Number(e.distanzaKm);
      const sec = (Number(e.durataMin) || 0) * 60 + (Number(e.durataSec) || 0);
      if (km > 0 && sec > 0) runs.push({ date, km, sec });
    });
  });
  Object.entries(sessions).forEach(([date, sess]) => {
    (sess?.sessione || []).forEach(ex => {
      const rd = ex.runData;
      if (rd && (rd.tipo || "corsa") === "corsa" && rd.km > 0 && rd.sec > 0) runs.push({ date, km: rd.km, sec: rd.sec });
    });
  });
  return runs.sort((a, b) => a.date.localeCompare(b.date));
}

// Riepilogo aggregato delle corse per la dashboard.
export function runningSummary(cardioLog, sessions) {
  const runs = collectRuns(cardioLog, sessions);
  if (!runs.length) return null;
  const withStats = runs.map(r => ({ ...r, pace: r.sec / r.km, eq5k: projectTime(r.km, r.sec, 5) }));
  const totalKm = withStats.reduce((s, r) => s + r.km, 0);
  const bestPace = Math.min(...withStats.map(r => r.pace));
  const best = withStats.reduce((a, b) => (b.eq5k < a.eq5k ? b : a));
  const recent = withStats[withStats.length - 1];
  return {
    runs: withStats,
    count: withStats.length,
    totalKm: Math.round(totalKm * 10) / 10,
    bestPace,
    recentPace: recent.pace,
    best,                         // prova migliore (per proiezioni)
    level: runningLevel(best.eq5k),
    paceSeries: withStats.map(r => r.pace),
    speedSeries: withStats.map(r => r.km / (r.sec / 3600)), // km/h: su = più veloce
    projections: RACE_DISTANCES.map(d => ({ ...d, sec: projectTime(best.km, best.sec, d.km) })),
  };
}

// ── Formattatori ──────────────────────────────────────────────────────────────
// Tempo: h:mm:ss oltre l'ora, altrimenti m:ss
export function fmtClock(totalSec) {
  const s = Math.round(Number(totalSec) || 0);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  const p = n => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${p(m)}:${p(ss)}` : `${m}:${p(ss)}`;
}

// Passo: m:ss (per km)
export function fmtPace(secPerKm) {
  const s = Math.round(Number(secPerKm) || 0);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
