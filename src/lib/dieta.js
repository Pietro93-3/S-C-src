// ─── CONDIVIDERE LA DIETA ─────────────────────────────────────────────────────
// Un giorno o una settimana di pasti: un testo che si legge anche senza l'app e il
// link che li porta dentro (lib/condividi.js). Peso, obiettivi e micronutrienti non
// partono mai.
import { PASTI_DEFAULT, totaliVoci, eDigiuno, numeroQta, unitaQta, qtaScalabile, riscalaVoce, r0, r1 } from "./nutrizione.js";
import { giorniPrima } from "./dateKeys.js";

const testo = (v, max) => (typeof v === "string" ? v.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max) : ""); // eslint-disable-line no-control-regex
const numero = (v, max) => { const n = Number(v); return Number.isFinite(n) && n >= 0 && n <= max ? r1(n) : 0; };
export const nomeGiorno = k => { const t = new Date(k + "T12:00:00").toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" }); return t[0].toUpperCase() + t.slice(1); };

// I giorni segnati fra i `quanti` che finiscono in `fino`, dal più vecchio
export function giorniDieta(foodLog = {}, fino, quanti = 1) {
  const out = [];
  for (let i = quanti - 1; i >= 0; i--) { const k = giorniPrima(fino, i); if (foodLog[k]?.length) out.push({ data: k, voci: foodLog[k] }); }
  return out;
}

export const pacchettoDieta = giorni => ({
  v: 1, t: "d",
  g: giorni.map(({ data, voci }) => (eDigiuno(voci) ? [data, 0]
    : [data, voci.map(v => [v.riepilogo ? "" : v.pasto || "", v.nome || "", v.qta || "", r0(v.kcal), r1(v.carb), r1(v.prot), r1(v.gras)])])),
});

// Quello che arriva da un link, controllato campo per campo. null = niente di buono
export function apriDieta(d) {
  const giorni = (Array.isArray(d?.g) ? d.g.slice(0, 7) : []).map(x => {
    if (!Array.isArray(x) || !/^\d{4}-\d{2}-\d{2}$/.test(x[0]) || Number.isNaN(new Date(x[0] + "T12:00:00").getTime())) return null;
    if (x[1] === 0) return { data: x[0], digiuno: true, voci: [] };
    const voci = (Array.isArray(x[1]) ? x[1].slice(0, 60) : []).map(q => {
      if (!Array.isArray(q)) return null;
      const v = { pasto: PASTI_DEFAULT.includes(q[0]) ? q[0] : "Spuntino", nome: testo(q[1], 80), qta: testo(q[2], 30), kcal: r0(numero(q[3], 10000)), carb: numero(q[4], 2000), prot: numero(q[5], 2000), gras: numero(q[6], 2000), ...(q[0] === "" ? { riepilogo: true } : {}) };
      return v.nome && (v.kcal > 0 || v.qta) ? v : null;
    }).filter(Boolean);
    return voci.length ? { data: x[0], voci } : null;
  }).filter(Boolean);
  return giorni.length ? { tipo: "dieta", giorni } : null;
}

// ── Il messaggio ──────────────────────────────────────────────────────────────
const macro = t => `${r0(t.kcal)} kcal · proteine ${r0(t.prot)} g, carboidrati ${r0(t.carb)} g, grassi ${r0(t.gras)} g`;
export function testoDieta(giorni) {
  return giorni.map(({ data, voci }) => {
    if (eDigiuno(voci)) return `*${nomeGiorno(data)}*\nDigiuno`;
    const pasti = [...PASTI_DEFAULT.slice(0, 2), "Spuntino", "Cena", ...new Set(voci.filter(v => !v.riepilogo).map(v => v.pasto).filter(p => !PASTI_DEFAULT.includes(p)))];
    const righe = pasti.map(p => [p, voci.filter(v => !v.riepilogo && v.pasto === p)]).filter(([, l]) => l.length)
      .map(([p, l]) => `${p}: ${l.map(v => `${v.nome}${v.qta ? ` ${v.qta}` : ""}`).join(", ")}`);
    const t = totaliVoci(voci);
    return [`*${nomeGiorno(data)}*`, ...righe, t.carb || t.prot || t.gras ? macro(t) : `${r0(t.kcal)} kcal`].join("\n");
  }).join("\n\n");
}

// ── Sulle calorie di chi riceve ───────────────────────────────────────────────
// Si scalano le quantità, non solo i numeri: 100 g di riso diventano 70. Quello che
// non ha un numero ("un filo d'olio") resta com'è, quindi il totale è vicino, non esatto.
const tondo = n => (n >= 50 ? Math.round(n / 5) * 5 : n >= 10 ? Math.round(n) : Math.max(0.5, Math.round(n * 2) / 2));
export const scalaDieta = (voci, fattore) => voci.map(v => {
  if (!qtaScalabile(v.qta) || !(fattore > 0)) return v;
  const n = tondo(numeroQta(v.qta) * fattore), u = unitaQta(v.qta);
  return riscalaVoce(v, `${String(n).replace(".", ",")}${u ? ` ${u}` : ""}`);
});
