// ─── STANDARD DI FORZA ────────────────────────────────────────────────────────
// Fonte: tabella Protocollo 3 + fasce basse (50/57/60 kg) calcolate con stessi
// rapporti peso-corporeo della fascia 65 kg.
// Struttura: { lift: { ageBracket: { bwBracket: [Pr, In, Av, El] } } }
// ageBracket: "40"=≤40, "50"=≤50, "60"=>50
// bwBracket: peso corporeo in kg — classifyLift interpola linearmente tra le due fasce adiacenti
export const STRENGTH_STANDARDS = {
  bench: {
    "40": { 50:[44,61,80,102], 57:[50,69,91,116], 60:[53,73,96,122], 65:[57,79,104,132], 70:[63,86,112,141], 75:[68,92,120,149], 80:[74,99,127,158], 85:[79,105,134,166], 90:[85,111,141,173] },
    "50": { 50:[42,57,75,95],  57:[47,65,86,109], 60:[50,68,90,114], 65:[54,74,98,124],  70:[59,81,106,133], 75:[64,87,113,141], 80:[70,93,120,148], 85:[75,99,126,156],  90:[80,105,133,163] },
    "60": { 50:[36,50,66,84],  57:[41,57,75,96],  60:[43,60,79,101], 65:[47,65,86,109],  70:[52,70,92,116],  75:[56,76,98,123],  80:[61,81,104,130], 85:[65,86,110,136],  90:[70,91,116,142] },
  },
  squat: {
    "40": { 50:[58,80,105,133], 57:[67,91,120,152], 60:[70,96,126,160], 65:[76,104,137,173], 70:[84,113,147,198], 75:[91,122,157,195], 80:[98,130,166,205], 85:[105,138,176,216], 90:[112,146,184,225] },
    "50": { 50:[55,75,99,125],  57:[63,86,113,143], 60:[66,90,119,150], 65:[72,98,129,163],  70:[79,107,139,173], 75:[86,115,148,184], 80:[92,122,157,193], 85:[99,130,165,203],  90:[106,138,174,212] },
    "60": { 50:[48,66,87,109],  57:[55,75,99,125],  60:[58,79,104,131], 65:[63,86,113,142],  70:[69,93,121,152],  75:[75,100,129,161], 80:[81,107,137,169], 85:[87,114,145,178],  90:[92,120,152,186] },
  },
  dead: {
    "40": { 50:[71,95,124,154], 57:[81,109,141,175], 60:[85,114,149,185], 65:[92,124,161,200], 70:[100,133,171,212], 75:[108,143,182,224], 80:[116,152,192,235], 85:[124,160,202,246], 90:[131,169,212,257] },
    "50": { 50:[66,89,116,145], 57:[75,102,132,165], 60:[79,107,139,174], 65:[86,116,151,188], 70:[94,125,161,200],  75:[102,134,171,210], 80:[109,142,181,221], 85:[116,151,190,231], 90:[123,159,199,241] },
    "60": { 50:[58,78,102,127], 57:[67,89,116,145],  60:[70,94,122,152],  65:[76,102,132,165], 70:[82,110,141,175],  75:[89,117,150,184],  80:[96,125,158,194],  85:[102,132,166,203], 90:[108,139,174,211] },
  },
  military: {
    "40": { 50:[28,40,54,69], 57:[32,46,61,79], 60:[33,48,65,83], 65:[36,52,70,90],  70:[40,56,75,95],  75:[44,60,80,101], 80:[47,64,84,106], 85:[50,68,89,111], 90:[54,72,94,116] },
    "50": { 50:[26,38,51,65], 57:[30,43,58,75], 60:[31,45,61,78], 65:[34,49,66,85],  70:[38,53,71,90],  75:[41,57,75,95],  80:[44,61,80,100], 85:[48,65,84,105], 90:[51,68,88,110] },
    "60": { 50:[23,33,44,57], 57:[26,38,50,65], 60:[28,40,53,68], 65:[30,43,57,74],  70:[33,46,62,79],  75:[36,50,66,83],  80:[39,53,70,87],  85:[42,56,73,92],  90:[44,59,77,96]  },
  },
  pullupZav: {
    "40": { 50:[8,24,42,60], 57:[9,27,47,68], 60:[9,29,50,72], 65:[10,31,54,78], 70:[11,32,56,81], 75:[12,34,58,84], 80:[12,35,60,86], 85:[13,36,62,89], 90:[13,37,63,91] },
    "50": { 50:[7,20,35,52], 57:[8,23,40,59], 60:[8,24,42,62], 65:[9,26,46,67],  70:[9,28,48,70],  75:[10,29,50,72], 80:[11,30,52,75], 85:[11,31,53,77], 90:[11,32,55,78] },
    "60": { 50:[5,16,28,41], 57:[6,18,32,46], 60:[6,19,33,49], 65:[7,21,36,53],  70:[7,22,38,55],  75:[8,23,39,57],  80:[8,24,41,59],  85:[9,24,42,60],  90:[9,25,43,61]  },
  },
  dipZav: {
    "40": { 50:[13,33,55,79], 57:[15,38,63,90], 60:[16,40,66,95], 65:[17,43,72,103], 70:[19,46,76,113], 75:[21,49,80,113], 80:[23,52,83,117], 85:[25,54,87,121], 90:[26,57,90,125] },
    "50": { 50:[12,29,49,70], 57:[13,33,56,80], 60:[14,35,59,84], 65:[15,38,64,91],  70:[17,41,67,95],  75:[19,44,71,100], 80:[21,46,74,104], 85:[22,48,77,107], 90:[23,50,80,111] },
    "60": { 50:[9,23,39,56],  57:[11,26,45,64], 60:[11,28,47,67], 65:[12,30,51,73],  70:[14,33,54,77],  75:[15,35,57,80],  80:[17,37,59,83],  85:[18,39,62,86],  90:[19,40,64,89]  },
  },
};

export const LEVEL_LABELS = ["Principiante", "Intermedio", "Avanzato", "Elite"];
export const LEVEL_COLORS = ["#A1A1AA", "#58A6FF", "#F0883E", "#CFEF32"];

// Interpola linearmente tra due fasce peso adiacenti.
// Esempio: bwKg=62 tra 60 e 65 → t = (62-60)/(65-60) = 0.4 → peso interpolato
function interpolateThresholds(ageData, bwKg) {
  const bwOptions = [50, 57, 60, 65, 70, 75, 80, 85, 90];
  // Clamp a ±5% fuori range: atleta <50 kg usa 50, >90 usa 90
  const clamped = Math.max(bwOptions[0], Math.min(bwOptions[bwOptions.length - 1], bwKg));

  // Trova le due fasce adiacenti
  let lo = bwOptions[0], hi = bwOptions[0];
  for (let i = 0; i < bwOptions.length - 1; i++) {
    if (clamped >= bwOptions[i] && clamped <= bwOptions[i + 1]) {
      lo = bwOptions[i]; hi = bwOptions[i + 1]; break;
    }
  }
  if (lo === hi) return ageData[lo]; // esatto
  const t = (clamped - lo) / (hi - lo);
  const tLo = ageData[lo], tHi = ageData[hi];
  return tLo.map((v, i) => Math.round(v + t * (tHi[i] - v)));
}

// Classifica un 1RM rispetto agli standard per fascia età/peso/sesso.
// Usa interpolazione lineare tra le fasce peso → equo per atleti leggeri (<65 kg).
export function classifyLift(kg, bwKg, sex, age, liftKey) {
  const tbl = STRENGTH_STANDARDS[liftKey];
  if (!tbl || !kg || kg <= 0) return { label: "—", idx: 0, pct: 0, color: "#555", ratio: 0, next: null };
  // Guardie su valori biologicamente impossibili: evitiamo classificazioni prive di senso.
  if (!age || age < 10 || age > 100) return { label: "—", idx: 0, pct: 0, color: "#555", ratio: 0, next: null };
  if (!bwKg || bwKg < 20 || bwKg > 400) return { label: "—", idx: 0, pct: 0, color: "#555", ratio: 0, next: null };

  const ageBracket = age <= 40 ? "40" : age <= 50 ? "50" : "60";
  const ageData = tbl[ageBracket];

  // Interpolazione lineare tra fasce peso adiacenti (invece di snap al più vicino)
  const thresholds = interpolateThresholds(ageData, bwKg);

  // Donne: ~75% degli standard maschili
  const sexFactor = (sex === "F" || sex === "f") ? 0.75 : 1;
  const scaled = thresholds.map(v => Math.round(v * sexFactor));

  let idx = 0;
  if (kg >= scaled[3]) idx = 3;
  else if (kg >= scaled[2]) idx = 2;
  else if (kg >= scaled[1]) idx = 1;

  const nextTarget = idx < 3 ? scaled[idx + 1] : null;
  // Quanta strada è fatta fra questo livello e il prossimo. Prima misurava il tratto
  // già superato, e la barra risultava sempre piena.
  const base = idx === 0 ? 0 : scaled[idx];
  const pct = idx >= 3 ? 100 : Math.min(100, Math.max(0, Math.round(((kg - base) / (nextTarget - base)) * 100)));

  return {
    label: LEVEL_LABELS[idx],
    idx,
    pct,
    color: LEVEL_COLORS[idx],
    ratio: bwKg > 0 ? Math.round((kg / bwKg) * 100) / 100 : 0,
    next: nextTarget,
    thresholds: scaled,
  };
}

// Livello complessivo dell'atleta (media dei 3 fondamentali) + guida di coaching.
export function overallLevel(rms, bwKg, sex, age) {
  const lifts = ["squat", "bench", "dead"];
  const results = lifts
    .map(k => rms[k] > 0 ? classifyLift(rms[k], bwKg, sex, age, k) : null)
    .filter(Boolean);
  if (!results.length) return { label: "—", idx: 0, color: "#555", guide: null };
  const avgIdx = Math.round(results.reduce((a, r) => a + r.idx, 0) / results.length);
  const guides = [
    {
      titolo: "Fase di apprendimento",
      focus: "Tecnica prima di tutto. Non hai bisogno di percentuali del massimale — hai bisogno di ripetizioni pulite.",
      punti: [
        "Allena con un peso con cui riesci a completare ogni ripetizione con tecnica impeccabile.",
        "Usa RIR 3-4: deve essere faticoso ma non al limite. Imparerai a sentirti sotto carico.",
        "Recupero 2-3 minuti tra le serie principali. La fatica nasconde gli errori tecnici.",
        "Frequenza > intensità: meglio 3 volte a settimana che una volta con tutto al massimo.",
      ],
    },
    {
      titolo: "Fase di sviluppo",
      focus: "Ora sai muoverti — è il momento di accumulare volume e imparare a spingere.",
      punti: [
        "Usa RIR 1-2 sulle serie principali. Devi sentire lo sforzo, non solo fare le reps.",
        "Progressione sistematica: +2,5 kg ogni 1-2 settimane se le reps sono pulite.",
        "Volume settimanale: 3-4 serie per gruppo muscolare per sessione. Reggi di più, ma non subito.",
        "Recupero 2-3 minuti. Puoi ridurlo a 90'' sugli accessori per aumentare la densità.",
      ],
    },
    {
      titolo: "Fase di specializzazione",
      focus: "Il guadagno richiede programmazione. Non puoi improvvisare ogni settimana.",
      punti: [
        "Periodizza: blocchi da 3-4 settimane con intensità crescente, poi deload.",
        "RIR 0-1 nelle settimane di picco. L'ultima serie deve essere dura sul serio.",
        "Monitorizza il carico: se stalli per 3 settimane, cambia variante o riduci il volume.",
        "Il recupero è allenamento: sonno 7-9h, proteine ≥1.6g/kg, gestione dello stress.",
      ],
    },
    {
      titolo: "Fase avanzata",
      focus: "Hai già costruito la base. La progressione è lenta — va gestita con precisione.",
      punti: [
        "Pianifica in mesocicli (8-16 settimane) con obiettivi specifici.",
        "Testa la specificità: se vuoi migliorare il massimale, allena vicino al massimale.",
        "RIR 0 nelle settimane di peaking. Conosci il tuo corpo — fidati dei segnali.",
        "La variazione è il tuo strumento: cambia angolo, grip, variante ogni 4-6 settimane per rompere l'adattamento.",
      ],
    },
  ];
  return {
    label: LEVEL_LABELS[Math.min(avgIdx, 3)],
    idx: avgIdx,
    color: LEVEL_COLORS[Math.min(avgIdx, 3)],
    guide: guides[Math.min(avgIdx, 3)],
  };
}
