// ─── MICRONUTRIENTI E ALTRI VALORI ────────────────────────────────────────────
// Oltre a kcal e ai tre macro, un alimento può portare fibre, zuccheri, tipi di
// grassi, sale e micronutrienti. Sono tutti facoltativi: si compilano solo
// quelli che interessano, il resto resta vuoto e non viene conteggiato.
//
// I valori di riferimento sono le assunzioni giornaliere comunemente indicate
// per un adulto sano (EFSA / LARN / OMS). Servono da metro di paragone, non
// sono prescrizioni: variano con età, sesso, gravidanza, attività e condizioni
// cliniche. Dove esiste un limite superiore di sicurezza è riportato come `max`;
// dove il riferimento è un tetto da non superare (zuccheri, saturi, sale) il
// valore sta in `max` e `rif` resta assente.

export const GRUPPI_MICRO = [
  { id: "grassi",   label: "Tipi di grassi" },
  { id: "carbo",    label: "Carboidrati nel dettaglio" },
  { id: "minerali", label: "Minerali" },
  { id: "vitamine", label: "Vitamine" },
];

// rif = assunzione di riferimento · max = limite da non superare
// diffM/diffF = valori distinti per uomo e donna dove la differenza è rilevante
export const MICRONUTRIENTI = [
  // ── Grassi ────────────────────────────────────────────────────────────────
  { id: "saturi",       label: "Grassi saturi",   gruppo: "grassi", unita: "g",   max: 22,   nota: "Sotto il 10% delle calorie giornaliere" },
  { id: "trans",        label: "Grassi trans",    gruppo: "grassi", unita: "g",   max: 2,    nota: "Il più basso possibile" },
  { id: "monoinsaturi", label: "Monoinsaturi",    gruppo: "grassi", unita: "g" },
  { id: "polinsaturi",  label: "Polinsaturi",     gruppo: "grassi", unita: "g" },
  { id: "omega3",       label: "Omega 3",         gruppo: "grassi", unita: "g",   rif: 1.6 },
  { id: "colesterolo",  label: "Colesterolo",     gruppo: "grassi", unita: "mg",  max: 300 },

  // ── Carboidrati nel dettaglio ─────────────────────────────────────────────
  { id: "fibra",        label: "Fibra alimentare", gruppo: "carbo", unita: "g",   rif: 25,   nota: "Almeno 25 g al giorno" },
  { id: "zuccheri",     label: "Zuccheri",         gruppo: "carbo", unita: "g",   max: 50,   nota: "Sotto il 10% delle calorie; meglio sotto 25 g" },
  { id: "polioli",      label: "Alcoli di zucchero", gruppo: "carbo", unita: "g" },

  // ── Minerali ──────────────────────────────────────────────────────────────
  { id: "sale",       label: "Sale",       gruppo: "minerali", unita: "g",  max: 5,    nota: "Corrisponde a circa 2 g di sodio" },
  { id: "sodio",      label: "Sodio",      gruppo: "minerali", unita: "mg", max: 2000 },
  { id: "calcio",     label: "Calcio",     gruppo: "minerali", unita: "mg", rif: 1000, max: 2500 },
  { id: "ferro",      label: "Ferro",      gruppo: "minerali", unita: "mg", diffM: 8,   diffF: 18,  max: 45 },
  { id: "magnesio",   label: "Magnesio",   gruppo: "minerali", unita: "mg", diffM: 350, diffF: 300 },
  { id: "potassio",   label: "Potassio",   gruppo: "minerali", unita: "mg", rif: 3500 },
  { id: "fosforo",    label: "Fosforo",    gruppo: "minerali", unita: "mg", rif: 700 },
  { id: "zinco",      label: "Zinco",      gruppo: "minerali", unita: "mg", diffM: 11,  diffF: 8,   max: 40 },
  { id: "rame",       label: "Rame",       gruppo: "minerali", unita: "mg", rif: 0.9,  max: 5 },
  { id: "manganese",  label: "Manganese",  gruppo: "minerali", unita: "mg", diffM: 2.3, diffF: 1.8, max: 11 },
  { id: "selenio",    label: "Selenio",    gruppo: "minerali", unita: "mcg", rif: 55,  max: 400 },
  { id: "iodio",      label: "Iodio",      gruppo: "minerali", unita: "mcg", rif: 150, max: 600 },

  // ── Vitamine ──────────────────────────────────────────────────────────────
  { id: "vitA",  label: "Vitamina A",          gruppo: "vitamine", unita: "mcg", diffM: 900, diffF: 700, max: 3000 },
  { id: "vitB1", label: "B1 · Tiamina",        gruppo: "vitamine", unita: "mg",  diffM: 1.2, diffF: 1.1 },
  { id: "vitB2", label: "B2 · Riboflavina",    gruppo: "vitamine", unita: "mg",  diffM: 1.3, diffF: 1.1 },
  { id: "vitB3", label: "B3 · Niacina",        gruppo: "vitamine", unita: "mg",  diffM: 16,  diffF: 14,  max: 35 },
  { id: "vitB5", label: "B5 · Ac. pantotenico", gruppo: "vitamine", unita: "mg", rif: 5 },
  { id: "vitB6", label: "B6 · Piridossina",    gruppo: "vitamine", unita: "mg",  rif: 1.3,  max: 25 },
  { id: "vitB9", label: "B9 · Folati",         gruppo: "vitamine", unita: "mcg", rif: 400,  max: 1000 },
  { id: "vitB12",label: "B12 · Cobalamina",    gruppo: "vitamine", unita: "mcg", rif: 2.4 },
  { id: "vitC",  label: "Vitamina C",          gruppo: "vitamine", unita: "mg",  diffM: 90,  diffF: 75,  max: 2000 },
  { id: "vitD",  label: "Vitamina D",          gruppo: "vitamine", unita: "mcg", rif: 15,   max: 100 },
  { id: "vitE",  label: "Vitamina E",          gruppo: "vitamine", unita: "mg",  rif: 13,   max: 300 },
  { id: "vitK",  label: "Vitamina K",          gruppo: "vitamine", unita: "mcg", diffM: 120, diffF: 90 },
];

export const MICRO_IDS = MICRONUTRIENTI.map(m => m.id);
// I soli micronutrienti valorizzati di una voce, da portare dietro copiandola
export const soloMicro = v => Object.fromEntries(MICRO_IDS.filter(id => Number(v?.[id]) > 0).map(id => [id, Number(v[id])]));
export const getMicro = id => MICRONUTRIENTI.find(m => m.id === id) || null;
export const microDelGruppo = g => MICRONUTRIENTI.filter(m => m.gruppo === g);

// Riferimento giornaliero per un dato micronutriente, tenendo conto del sesso.
// Ritorna { rif, max } — uno dei due può essere assente.
export function riferimento(micro, sesso = "M") {
  if (!micro) return { rif: null, max: null };
  const rif = micro.diffM != null
    ? (sesso === "F" ? micro.diffF : micro.diffM)
    : (micro.rif ?? null);
  return { rif, max: micro.max ?? null };
}

// Somma i micronutrienti di una lista di voci. Solo quelli valorizzati.
export function totaliMicro(voci = []) {
  const out = {};
  for (const v of voci) {
    for (const id of MICRO_IDS) {
      const n = Number(v?.[id]);
      if (Number.isFinite(n) && n > 0) out[id] = (out[id] || 0) + n;
    }
  }
  // arrotonda per la lettura: un decimale basta a tutti
  for (const k of Object.keys(out)) out[k] = Math.round(out[k] * 10) / 10;
  return out;
}

// Stato di un valore rispetto al riferimento: serve a colorare la barra.
//   "sotto"   → sotto il riferimento consigliato
//   "ok"      → dentro l'intervallo
//   "oltre"   → sopra il limite da non superare
export function statoMicro(id, valore, sesso = "M") {
  const m = getMicro(id);
  if (!m) return null;
  const { rif, max } = riferimento(m, sesso);
  const v = Number(valore) || 0;
  if (max != null && v > max) return "oltre";
  if (rif != null && v < rif) return "sotto";
  return "ok";
}

// Percentuale di copertura rispetto al riferimento (o al tetto, se è un limite).
export function percentualeMicro(id, valore, sesso = "M") {
  const m = getMicro(id);
  if (!m) return 0;
  const { rif, max } = riferimento(m, sesso);
  const base = rif ?? max;
  if (!base) return 0;
  return Math.min(200, Math.round((Number(valore) || 0) / base * 100));
}

