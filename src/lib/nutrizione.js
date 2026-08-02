// ─── NUTRIZIONE ───────────────────────────────────────────────────────────────
import { MICRO_IDS } from "./micronutrienti.js";
// Calcoli di fabbisogno e macronutrienti. Nessuna dipendenza, tutto offline.
//
// Metabolismo basale: Mifflin-St Jeor (lo standard più affidabile senza plicometria).
// Fabbisogno = MB × fattore attività, poi corretto dall'obiettivo di peso.

export const LIVELLI_ATTIVITA = [
  { id: "sedentario", label: "Sedentario",   desc: "Poco o nessun movimento",        fattore: 1.2   },
  { id: "leggero",    label: "Leggero",      desc: "1-3 allenamenti a settimana",    fattore: 1.375 },
  { id: "moderato",   label: "Moderato",     desc: "3-5 allenamenti a settimana",    fattore: 1.55  },
  { id: "intenso",    label: "Intenso",      desc: "6-7 allenamenti a settimana",    fattore: 1.725 },
  { id: "molto",      label: "Molto intenso",desc: "Lavoro fisico + allenamenti",    fattore: 1.9   },
];

export const OBIETTIVI_PESO = [
  { id: "perdere",    label: "Perdere peso",     delta: -0.15 },
  { id: "mantenere",  label: "Mantenere",        delta: 0     },
  { id: "aumentare",  label: "Aumentare massa",  delta: 0.10  },
];

// Kcal per grammo di macronutriente
export const KCAL_G = { carb: 4, prot: 4, gras: 9 };

// Metabolismo basale (Mifflin-St Jeor). Ritorna 0 se mancano i dati.
export function metabolismoBasale({ pesoKg, altezzaCm, eta, sesso }) {
  const p = Number(pesoKg) || 0, h = Number(altezzaCm) || 0, a = Number(eta) || 0;
  if (p <= 0 || h <= 0 || a <= 0) return 0;
  const base = 10 * p + 6.25 * h - 5 * a;
  return Math.round(sesso === "F" ? base - 161 : base + 5);
}

// Fabbisogno giornaliero: MB × attività, poi delta dell'obiettivo.
export function fabbisogno({ mb, attivita, obiettivo }) {
  if (!mb) return 0;
  const f = (LIVELLI_ATTIVITA.find(l => l.id === attivita) || LIVELLI_ATTIVITA[2]).fattore;
  const d = (OBIETTIVI_PESO.find(o => o.id === obiettivo) || OBIETTIVI_PESO[1]).delta;
  return Math.round(mb * f * (1 + d) / 10) * 10;   // arrotonda a 10 kcal
}

// Macro consigliati: proteine per kg di peso, grassi come % delle kcal, resto carboidrati.
// Default: 2 g/kg di proteine e 25% di grassi — impostazione da forza/ipertrofia.
export function macroConsigliati({ kcal, pesoKg, gProtPerKg = 2, pctGrassi = 25 }) {
  const k = Number(kcal) || 0, p = Number(pesoKg) || 0;
  if (k <= 0) return { carb: 0, prot: 0, gras: 0 };
  const prot = p > 0 ? Math.round(p * gProtPerKg) : Math.round(k * 0.25 / KCAL_G.prot);
  const gras = Math.round(k * (pctGrassi / 100) / KCAL_G.gras);
  const restKcal = k - prot * KCAL_G.prot - gras * KCAL_G.gras;
  const carb = Math.max(0, Math.round(restKcal / KCAL_G.carb));
  return { carb, prot, gras };
}

// Kcal ricavate dai macro (utile per mostrare la ripartizione reale)
export function kcalDaMacro({ carb, prot, gras }) {
  return Math.round((Number(carb) || 0) * KCAL_G.carb + (Number(prot) || 0) * KCAL_G.prot + (Number(gras) || 0) * KCAL_G.gras);
}

// Percentuali dei tre macro sul totale delle kcal (per l'anello)
export function ripartizione({ carb, prot, gras }) {
  const kc = (Number(carb) || 0) * KCAL_G.carb;
  const kp = (Number(prot) || 0) * KCAL_G.prot;
  const kg = (Number(gras) || 0) * KCAL_G.gras;
  const tot = kc + kp + kg;
  if (tot <= 0) return { carb: 0, prot: 0, gras: 0 };
  const pc = Math.round(kc / tot * 100), pp = Math.round(kp / tot * 100);
  return { carb: pc, prot: pp, gras: Math.max(0, 100 - pc - pp) };
}

// Somma di una lista di voci alimentari
export function totaliVoci(voci = []) {
  return voci.reduce((t, v) => ({
    kcal: t.kcal + (Number(v.kcal) || 0),
    carb: t.carb + (Number(v.carb) || 0),
    prot: t.prot + (Number(v.prot) || 0),
    gras: t.gras + (Number(v.gras) || 0),
  }), { kcal: 0, carb: 0, prot: 0, gras: 0 });
}

// Arrotonda per la UI: interi per kcal, un decimale per i grammi
export const r0 = n => Math.round(Number(n) || 0);
export const r1 = n => Math.round((Number(n) || 0) * 10) / 10;

export const PASTI_DEFAULT = ["Colazione", "Pranzo", "Cena", "Spuntino"];

// Totali di una ricetta, per intero e per porzione
export function totaliRicetta(ricetta) {
  const t = totaliVoci(ricetta?.ingredienti || []);
  const p = Math.max(1, Number(ricetta?.porzioni) || 1);
  return {
    totale: t,
    perPorzione: { kcal: Math.round(t.kcal / p), carb: r1(t.carb / p), prot: r1(t.prot / p), gras: r1(t.gras / p) },
  };
}

// ─── FABBISOGNO REALE (adattivo) ──────────────────────────────────────────────
// Stima il dispendio energetico dai dati veri invece che da una formula:
//
//   fabbisogno reale = kcal medie − (variazione peso al giorno × 7700)
//
// La variazione di peso NON si prende come "ultimo meno primo": il peso oscilla
// di 1-2 kg al giorno per acqua, glicogeno e sale. Si usa la pendenza della
// retta di tendenza (minimi quadrati) su tutte le pesate, così il rumore si
// annulla e resta la direzione vera. Più ti pesi, più la stima è precisa.

export const KCAL_PER_KG = 7700;        // ~7700 kcal ≈ 1 kg di tessuto
export const FINESTRA_DEFAULT = 21;     // giorni considerati
export const MIN_GIORNI_KCAL = 10;      // minimo di giorni loggati per esporre il dato
export const MIN_PESATE = 6;            // minimo di pesate per una tendenza sensata

// Pendenza di una regressione lineare (minimi quadrati) su punti {x, y}.
// Ritorna la variazione di y per unità di x, cioè kg al giorno.
export function pendenza(punti) {
  const n = punti.length;
  if (n < 2) return 0;
  const mx = punti.reduce((s, p) => s + p.x, 0) / n;
  const my = punti.reduce((s, p) => s + p.y, 0) / n;
  let num = 0, den = 0;
  for (const p of punti) { num += (p.x - mx) * (p.y - my); den += (p.x - mx) ** 2; }
  return den === 0 ? 0 : num / den;
}

const giorniTra = (a, b) => Math.round((new Date(b + "T00:00:00") - new Date(a + "T00:00:00")) / 86400000);
export const shiftKey = (k, giorni) => {
  const d = new Date(k + "T00:00:00");
  d.setDate(d.getDate() + giorni);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// Stima il fabbisogno reale sulla finestra che precede `oggiKey`.
// Ritorna sempre un oggetto: `pronto` dice se il dato è mostrabile, `motivo` perché no.
export function fabbisognoReale({ foodLog = {}, bwLog = {}, oggiKey, finestra = FINESTRA_DEFAULT }) {
  const vuoto = { pronto: false, kcalStimate: 0, kcalMedie: 0, trendKgSett: 0, giorniKcal: 0, pesate: 0, finestra, affidabilita: "bassa" };
  if (!oggiKey) return { ...vuoto, motivo: "nessuna data" };

  const daKey = shiftKey(oggiKey, -(finestra - 1));
  const inFinestra = k => k >= daKey && k <= oggiKey;

  // Solo i giorni con cibo registrato: includere i giorni vuoti abbasserebbe
  // la media e falserebbe la stima.
  const giorniKcal = Object.keys(foodLog).filter(k => inFinestra(k) && (foodLog[k] || []).length > 0);
  const pesateKeys = Object.keys(bwLog).filter(k => inFinestra(k) && Number(bwLog[k]?.kg) > 0);

  const out = { ...vuoto, giorniKcal: giorniKcal.length, pesate: pesateKeys.length };
  if (giorniKcal.length < MIN_GIORNI_KCAL) return { ...out, motivo: `servono almeno ${MIN_GIORNI_KCAL} giorni con i pasti registrati` };
  if (pesateKeys.length < MIN_PESATE) return { ...out, motivo: `servono almeno ${MIN_PESATE} pesate` };

  const kcalMedie = giorniKcal.reduce((s, k) => s + totaliVoci(foodLog[k]).kcal, 0) / giorniKcal.length;

  // Pendenza in kg/giorno: x = giorni dall'inizio della finestra, y = kg
  const punti = pesateKeys.sort().map(k => ({ x: giorniTra(daKey, k), y: Number(bwLog[k].kg) }));
  const kgAlGiorno = pendenza(punti);

  // Se cali (pendenza negativa) eri in deficit: il fabbisogno è più alto di quanto mangiavi.
  const kcalStimate = Math.round((kcalMedie - kgAlGiorno * KCAL_PER_KG) / 10) * 10;

  // Affidabilità: quanto sono densi i dati nella finestra
  const densita = Math.min(giorniKcal.length / finestra, pesateKeys.length / finestra);
  const affidabilita = densita >= 0.7 ? "alta" : densita >= 0.45 ? "media" : "bassa";

  return {
    pronto: kcalStimate > 0,
    kcalStimate: Math.max(0, kcalStimate),
    kcalMedie: Math.round(kcalMedie),
    trendKgSett: Math.round(kgAlGiorno * 7 * 100) / 100,
    giorniKcal: giorniKcal.length,
    pesate: pesateKeys.length,
    finestra,
    affidabilita,
    motivo: null,
  };
}

// ─── ANALISI ──────────────────────────────────────────────────────────────────
// Andamenti su una finestra di giorni: calorie, macro, peso, aderenza
// all'obiettivo e confronto fra giorni di allenamento e di riposo.

// Serie giorno per giorno sulla finestra, dal più vecchio al più recente.
export function serieGiorni({ foodLog = {}, bwLog = {}, sessions = {}, oggiKey, giorni = 30 }) {
  const out = [];
  for (let i = giorni - 1; i >= 0; i--) {
    const k = shiftKey(oggiKey, -i);
    const voci = foodLog[k] || [];
    const t = voci.length ? totaliVoci(voci) : null;
    out.push({
      k,
      kcal: t ? t.kcal : null,
      carb: t ? t.carb : null,
      prot: t ? t.prot : null,
      gras: t ? t.gras : null,
      kg: Number(bwLog[k]?.kg) || null,
      allenamento: !!(sessions[k]?.sessione?.length),
    });
  }
  return out;
}

const media = arr => arr.length ? arr.reduce((s, v) => s + v, 0) / arr.length : 0;

// Riepilogo statistico della finestra.
export function analisiPeriodo({ foodLog = {}, bwLog = {}, sessions = {}, oggiKey, giorni = 30, obiettivo = null }) {
  const serie = serieGiorni({ foodLog, bwLog, sessions, oggiKey, giorni });
  const conKcal = serie.filter(g => g.kcal != null);
  const conPeso = serie.filter(g => g.kg != null);

  const kcalMedia = Math.round(media(conKcal.map(g => g.kcal)));
  const macroMedi = {
    carb: Math.round(media(conKcal.map(g => g.carb))),
    prot: Math.round(media(conKcal.map(g => g.prot))),
    gras: Math.round(media(conKcal.map(g => g.gras))),
  };

  // Giorni di allenamento contro giorni di riposo: si mangia davvero di più?
  const all = conKcal.filter(g => g.allenamento).map(g => g.kcal);
  const rip = conKcal.filter(g => !g.allenamento).map(g => g.kcal);
  const confrontoAllenamento = (all.length >= 3 && rip.length >= 3)
    ? { allenamento: Math.round(media(all)), riposo: Math.round(media(rip)), differenza: Math.round(media(all) - media(rip)), giorniAll: all.length, giorniRip: rip.length }
    : null;

  // Aderenza: quanti giorni cadono entro ±10% dell'obiettivo
  let aderenza = null;
  if (obiettivo > 0 && conKcal.length) {
    const dentro = conKcal.filter(g => Math.abs(g.kcal - obiettivo) <= obiettivo * 0.1).length;
    aderenza = {
      pct: Math.round(dentro / conKcal.length * 100),
      dentro, totale: conKcal.length,
      scartoMedio: Math.round(media(conKcal.map(g => g.kcal - obiettivo))),
    };
  }

  // Tendenza del peso sulla finestra (kg a settimana)
  let trendKgSett = null;
  if (conPeso.length >= 3) {
    const primo = conPeso[0].k;
    const punti = conPeso.map(g => ({
      x: Math.round((new Date(g.k + "T00:00:00") - new Date(primo + "T00:00:00")) / 86400000),
      y: g.kg,
    }));
    trendKgSett = Math.round(pendenza(punti) * 7 * 100) / 100;
  }

  // Proteine per kg di peso: il dato che conta davvero in palestra
  const pesoRif = conPeso.length ? conPeso[conPeso.length - 1].kg : 0;
  const protPerKg = pesoRif > 0 ? Math.round(macroMedi.prot / pesoRif * 100) / 100 : null;

  return {
    serie, giorni,
    giorniLoggati: conKcal.length,
    pesate: conPeso.length,
    kcalMedia, macroMedi, protPerKg, pesoRif,
    kcalMin: conKcal.length ? Math.min(...conKcal.map(g => g.kcal)) : 0,
    kcalMax: conKcal.length ? Math.max(...conKcal.map(g => g.kcal)) : 0,
    trendKgSett, confrontoAllenamento, aderenza,
  };
}

// ─── QUANTITÀ E RISCALATURA ───────────────────────────────────────────────────
// Estrae il numero da una quantità scritta liberamente ("150 g", "2 fette",
// "250ml"). Serve a riscalare i valori quando si cambia la porzione.
export function numeroQta(testo) {
  const m = String(testo ?? "").replace(",", ".").match(/-?\d+(\.\d+)?/);
  return m ? Number(m[0]) : 0;
}

// Unità/testo che segue il numero ("150 g" → "g", "2 fette" → "fette").
export function unitaQta(testo) {
  const s = String(testo ?? "").trim();
  const m = s.match(/-?\d+(?:[.,]\d+)?\s*(.*)$/);
  return m ? m[1].trim() : s;
}

// Riscala kcal e macro di una voce da una quantità all'altra.
// Se la quantità di partenza non è numerica non si può scalare: si torna la
// voce invariata, perché inventare un fattore sarebbe peggio che non fare nulla.
export function riscalaVoce(voce, nuovaQta) {
  const da = numeroQta(voce?.qta);
  const a = numeroQta(nuovaQta);
  if (!(da > 0) || !(a > 0)) return { ...voce, qta: String(nuovaQta ?? voce?.qta ?? "") };
  const f = a / da;
  const out = {
    ...voce,
    qta: String(nuovaQta),
    kcal: Math.round((Number(voce.kcal) || 0) * f),
    carb: r1((Number(voce.carb) || 0) * f),
    prot: r1((Number(voce.prot) || 0) * f),
    gras: r1((Number(voce.gras) || 0) * f),
  };
  // Anche fibre, zuccheri, sale, vitamine e minerali seguono la quantità
  for (const id of MICRO_IDS) {
    const n = Number(voce?.[id]);
    if (Number.isFinite(n) && n > 0) out[id] = Math.round(n * f * 100) / 100;
  }
  return out;
}

// Vero se la quantità è riscalabile (contiene un numero maggiore di zero).
export function qtaScalabile(qta) {
  return numeroQta(qta) > 0;
}

// ─── MEDIA MOBILE DEL PESO ────────────────────────────────────────────────────
// Il peso giornaliero oscilla di 1-2 kg per acqua, glicogeno e sale: la media
// degli ultimi N giorni rende visibile la tendenza sotto il rumore.
// Ogni punto usa le pesate presenti nella finestra che lo precede, quindi
// funziona anche se non ti pesi tutti i giorni.
export function mediaMobilePeso(bwLog = {}, giorni = 7) {
  const punti = Object.keys(bwLog)
    .filter(k => Number(bwLog[k]?.kg) > 0)
    .sort()
    .map(k => ({ k, kg: Number(bwLog[k].kg) }));
  if (!punti.length) return [];

  return punti.map((p, i) => {
    const daKey = shiftKey(p.k, -(giorni - 1));
    const finestra = punti.slice(0, i + 1).filter(x => x.k >= daKey);
    const media = finestra.reduce((s, x) => s + x.kg, 0) / finestra.length;
    return { date: p.k, kg: p.kg, media: Math.round(media * 100) / 100, n: finestra.length };
  });
}

// ─── CALORIE RIMANENTI ────────────────────────────────────────────────────────
// Quanto resta per i pasti non ancora registrati: più azionabile del totale.
export function rimanentiPerPasto({ voci = [], obiettivoKcal = 0, pasti = PASTI_DEFAULT }) {
  const consumate = totaliVoci(voci).kcal;
  const rimanenti = Math.max(0, obiettivoKcal - consumate);
  const vuoti = pasti.filter(p => !voci.some(v => v.pasto === p));
  return {
    consumate,
    rimanenti,
    sforate: Math.max(0, consumate - obiettivoKcal),
    pastiVuoti: vuoti.length,
    perPasto: vuoti.length > 0 ? Math.round(rimanenti / vuoti.length) : 0,
    prossimoPasto: vuoti[0] || null,
  };
}

// ─── CIRCONFERENZA VITA ───────────────────────────────────────────────────────
// Soglie di rischio cardiometabolico indicate dall'OMS, distinte per sesso.
// Vanno lette come indicatori di popolazione: su un atleta molto muscoloso il
// girovita può essere alto senza che sia grasso viscerale.
export const SOGLIE_VITA = {
  M: { ok: 94, alto: 102 },
  F: { ok: 80, alto: 88 },
};

// Rapporto vita/altezza: sotto 0,5 è il riferimento più semplice e robusto,
// perché si adatta alla statura invece di usare una soglia fissa.
export function vitaAltezza(cm, altezzaCm) {
  const v = Number(cm) || 0, h = Number(altezzaCm) || 0;
  if (v <= 0 || h <= 0) return null;
  return Math.round((v / h) * 100) / 100;
}

export function livelloVita(cm, sesso = "M") {
  const s = SOGLIE_VITA[sesso] || SOGLIE_VITA.M;
  const v = Number(cm) || 0;
  if (v <= 0) return null;
  if (v < s.ok) return { id: "basso", label: "Nella norma", soglia: s.ok };
  if (v < s.alto) return { id: "medio", label: "Rischio aumentato", soglia: s.alto };
  return { id: "alto", label: "Rischio elevato", soglia: s.alto };
}

// ─── LETTURA INCROCIATA PESO / GIROVITA ───────────────────────────────────────
// È il quadrante che dà senso alla misura: il peso da solo non dice se stai
// guadagnando muscolo o grasso, il girovita da solo non dice se stai crescendo.
// Insieme distinguono i quattro casi.
export function incrocioPesoVita({ trendPesoKgSett, deltaVitaCm, settimane }) {
  if (trendPesoKgSett == null || deltaVitaCm == null || !(settimane > 0)) return null;

  // Soglie di "fermo": sotto queste la variazione è rumore di misura
  const pesoSu = trendPesoKgSett > 0.1;
  const pesoGiu = trendPesoKgSett < -0.1;
  const vitaSu = deltaVitaCm > 0.5;
  const vitaGiu = deltaVitaCm < -0.5;

  if (pesoSu && vitaSu) return {
    id: "massa_sporca", esito: "attenzione",
    titolo: "Peso e girovita salgono insieme",
    testo: "Parte dell'aumento è grasso. Se sei in massa riduci il surplus di 100-200 kcal e verifica fra due settimane.",
  };
  if (pesoSu && !vitaSu) return {
    id: "massa_pulita", esito: "buono",
    titolo: "Il peso sale, il girovita no",
    testo: "È il segnale che l'aumento sta andando dove deve: massa magra. Continua così.",
  };
  if (pesoGiu && vitaGiu) return {
    id: "cut_pulito", esito: "buono",
    titolo: "Peso e girovita scendono insieme",
    testo: "Stai perdendo grasso. Se i carichi in palestra tengono, il deficit è ben calibrato.",
  };
  if (pesoGiu && !vitaGiu) return {
    id: "cut_rischioso", esito: "attenzione",
    titolo: "Il peso scende ma il girovita è fermo",
    testo: "Potresti perdere massa magra invece di grasso. Alza le proteine e verifica che i carichi non calino.",
  };
  if (!pesoSu && !pesoGiu && vitaGiu) return {
    id: "ricomposizione", esito: "buono",
    titolo: "Peso fermo, girovita in calo",
    testo: "Ricomposizione in corso: stai sostituendo grasso con muscolo. È il risultato migliore possibile a peso costante.",
  };
  return {
    id: "stabile", esito: "neutro",
    titolo: "Peso e girovita stabili",
    testo: "Nessun cambiamento rilevante nel periodo. Se stai cercando un risultato, serve modificare le calorie.",
  };
}
