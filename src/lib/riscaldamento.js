// ─── RISCALDAMENTO E DISCHI ───────────────────────────────────────────────────
// Come arrivare al carico di oggi e cosa mettere sul bilanciere. Non scrive
// niente nel diario: le serie di avvicinamento non sono lavoro da contare.
import { serieSvolta } from "./serieSvolta.js";
import { eZavorrato } from "./carichiRiferimento.js";
import { attrezzi } from "./attrezzi.js";
import { EXERCISE_CATEGORIES } from "../data/exercises.jsx";


// Le varianti dei fondamentali sono col bilanciere anche se il nome non lo dice
const VARIANTI = new Set(["Varianti di Squat", "Varianti di Panca Piana", "Varianti di Stacco", "Pesistica"]
  .flatMap(c => EXERCISE_CATEGORIES[c] || []).map(n => n.toLowerCase()));
const ALTRO_ATTREZZO = /manubri|kettlebell|\bkb\b|\bez\b|sagomato|cav[oi]\b|macchina|multipower|bulgar|unilaterale|goblet|jump|air squat|trapbar|una gamba/;
const COL_BILANCIERE = /bilanciere|^(back |front )?squat\b|^panca\b|^bench press|^stacco\b|^deadlift|^military press|^hip thrust/;

export function colBilanciere(nome) {
  const n = String(nome || "").trim().toLowerCase();
  return !ALTRO_ATTREZZO.test(n) && (VARIANTI.has(n) || COL_BILANCIERE.test(n));
}

// I dischi di UN lato. `resto` = kg che con questi dischi non si riescono a caricare.
export function dischiPerLato(kg, { barra, dischi: disponibili } = attrezzi()) {
  let lato = (kg - barra) / 2;
  if (!(lato >= 0)) return null;
  const dischi = [];
  for (const d of disponibili) while (lato >= d - 1e-9) { dischi.push(d); lato -= d; }
  return { dischi, resto: Math.round(lato * 200) / 100 };
}

// Al peso più vicino che si può caricare: il salto lo fa il disco più piccolo, mai sotto 2,5 kg
const arrotonda = (kg, base, passo) => base + Math.round((kg - base) / passo + 1e-9) * passo;

export function serieAvvicinamento(kg, reps, { zavorra = false, daTerra = false, con = attrezzi() } = {}) {
  const base = zavorra ? 0 : con.barra, passo = zavorra ? 2.5 : Math.max(2.5, 2 * Math.min(...con.dischi));
  const passi = zavorra
    ? [[0, 5], [0.5, 3], [0.8, 1]]
    // Da terra il bilanciere vuoto è troppo basso: si comincia coi dischi
    : [...(daTerra ? [] : [[0, 10]]), [0.5, 5], [0.7, 3], [0.88, 1]];
  const out = [];
  for (const [pct, r] of passi) {
    // Con tante ripetizioni il carico è lontano dal massimo: la singola non serve
    if (r === 1 && reps >= 8) continue;
    const peso = pct ? Math.max(base, arrotonda(kg * pct, base, passo)) : base;
    if (peso > kg - 5 || (out.length && peso - out.at(-1).kg < 5)) continue;
    out.push({ kg: peso, reps: r });
  }
  return out;
}

// Tutto quello che serve alla riga nella scheda, o null se non c'è niente da dire:
// esercizio senza bilanciere né zavorra, nessun carico, lavoro già iniziato.
// `scorse` = le serie dell'ultima volta: col peso non ancora scritto vale quello, che nel
// riquadro si legge in grigio.
export function riscaldamento(ex, sess, scorse) {
  const zavorra = eZavorrato(ex?.nome);
  if (!zavorra && !colBilanciere(ex?.nome)) return null;
  const lavoro = (ex.serie || []).map((s, i) => (Number(s.kg) > 0 || !scorse?.length ? s : { ...s, kg: (scorse[i] || scorse.at(-1)).kg }))
    .filter(s => s.sforzo !== "warmup");
  if ((ex.serie || []).some(s => s.sforzo !== "warmup" && serieSvolta(s, ex, sess))) return null;
  const caricate = lavoro.filter(s => Number(s.kg) > 0);
  if (!caricate.length) return null;
  const obiettivo = Number(caricate[0].kg), reps = Number(caricate[0].reps) || 5;
  const prima = serieAvvicinamento(obiettivo, reps, { zavorra, daTerra: /^(stacco|deadlift)\b(?!.*rumeno)/i.test(ex.nome.trim()) });
  // Serie a carichi diversi (piramidi, 5/3/1): i dischi servono per ognuno
  const poi = [];
  for (const s of caricate) {
    const kg = Number(s.kg);
    if (!poi.some(p => p.kg === kg)) poi.push({ kg, reps: Number(s.reps) || null, lavoro: true });
  }
  if (!prima.length && (zavorra || obiettivo <= attrezzi().barra)) return null;
  const conDischi = r => ({ ...r, ...(zavorra ? {} : dischiPerLato(r.kg)) });
  return { zavorra, obiettivo, quante: prima.length, righe: [...prima, ...poi].map(conDischi) };
}
