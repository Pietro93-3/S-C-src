// ─── FASI NUTRIZIONALI ────────────────────────────────────────────────────────
// Preset basati sulle raccomandazioni condivise nella letteratura su atleti
// natural. Ogni fase parte dal fabbisogno (meglio se quello reale misurato,
// non quello teorico) e vi applica un delta, una quota proteica e una quota
// di grassi; i carboidrati sono ciò che resta.
//
// Tre principi applicati ovunque:
//  1. Il surplus utile si riduce con l'esperienza: un neofita costruisce
//     muscolo in fretta e regge un surplus ampio, un avanzato guadagnerebbe
//     soprattutto grasso.
//  2. Esiste un pavimento calorico sotto cui non si scende (25 kcal/kg per un
//     uomo giovane e attivo, 22 per una donna): sotto quella soglia calano
//     ormoni, prestazione e massa magra, senza vantaggi sul dimagrimento.
//  3. I grassi non scendono mai sotto ~0,5 g/kg: servono all'assetto ormonale.
//
// Sono riferimenti di popolazione, non prescrizioni individuali: la risposta
// varia da persona a persona e i dati vanno verificati sul campo.

export const LIVELLI_ESPERIENZA = [
  { id: "neofita",    label: "Neofita",    desc: "Meno di 1 anno di allenamento serio" },
  { id: "intermedio", label: "Intermedio", desc: "1-3 anni, progressi più lenti" },
  { id: "avanzato",   label: "Avanzato",   desc: "Oltre 3 anni, vicino al proprio potenziale" },
];

// Pavimento calorico per soggetti giovani e attivi (kcal per kg di peso)
export const LIMITE_KCAL_KG = { M: 25, F: 22 };
// Sotto questa quota di grassi l'assetto ormonale ne risente
export const MIN_GRASSI_G_KG = 0.5;

export const FASI = [
  {
    id: "massa",
    nome: "Massa",
    sommario: "Surplus controllato per costruire muscolo limitando il grasso",
    tipo: "surplus",
    // Il surplus si stringe con l'esperienza
    surplusPerLivello: { neofita: [300, 500], intermedio: [200, 300], avanzato: [100, 200] },
    protPerKg: 1.8,
    grassiPct: 25,
    durataSett: [12, 24],
    trendAtteso: { neofita: [0.25, 0.5], intermedio: [0.15, 0.3], avanzato: [0.1, 0.2] },
    note: "Se il peso sale più in fretta del previsto stai accumulando soprattutto grasso: riduci il surplus. Se non sale affatto dopo 2-3 settimane, alzalo.",
  },
  {
    id: "definizione",
    nome: "Definizione",
    sommario: "Deficit moderato e sostenibile, proteine alte per difendere il muscolo",
    tipo: "deficit",
    deficitPct: 20,             // 15-25% è l'intervallo usuale
    protPerKg: 2.3,             // più alte in deficit: proteggono la massa magra
    grassiPct: 25,
    durataSett: [8, 16],
    trendAttesoPctPeso: [0.5, 1.0],   // % del peso corporeo a settimana
    note: "Perdere più dell'1% del peso a settimana costa massa magra e prestazione. Le proteine restano alte proprio per limitare quella perdita.",
  },
  {
    id: "minicut",
    nome: "Minicut",
    sommario: "Deficit aggressivo ma breve, per rientrare in fretta dopo una massa",
    tipo: "deficit",
    deficitPct: 28,
    protPerKg: 2.6,
    grassiPct: 22,
    durataSett: [3, 6],
    trendAttesoPctPeso: [0.7, 1.2],
    note: "Va tenuto breve per definizione: oltre le 6 settimane la fatica si accumula e conviene passare a un deficit moderato. Non usarlo se sei già magro.",
    avvisoDurata: "Dopo un minicut torna al mantenimento per almeno 1-2 settimane prima di ripartire.",
  },
  {
    id: "dietbreak",
    nome: "Diet break",
    sommario: "Pausa al mantenimento durante una definizione lunga",
    tipo: "mantenimento",
    deficitPct: 0,
    protPerKg: 2.0,
    grassiPct: 27,
    durataSett: [1, 2],
    trendAttesoPctPeso: [-0.1, 0.3],
    note: "Riportare le calorie al mantenimento per 1-2 settimane allevia la fatica del deficit e rende la definizione più sostenibile. Il peso può salire di 0,5-1 kg per glicogeno e acqua: non è grasso.",
  },
  {
    id: "reverse",
    nome: "Reverse diet",
    sommario: "Risalita graduale dopo una definizione, per limitare il recupero di grasso",
    tipo: "risalita",
    // Si sale a scaglioni invece di tornare al mantenimento di colpo
    incrementoSettPct: 7,
    settimaneRisalita: 6,
    protPerKg: 2.1,
    grassiPct: 26,
    durataSett: [4, 10],
    trendAttesoPctPeso: [0, 0.25],
    note: "Si aggiungono circa il 5-10% di calorie a settimana finché non si torna al mantenimento. Serve a rientrare senza riprendere subito il grasso perso.",
  },
  {
    id: "mantenimento",
    nome: "Mantenimento",
    sommario: "Peso stabile: consolidare, recuperare, vivere normalmente",
    tipo: "mantenimento",
    deficitPct: 0,
    protPerKg: 1.8,
    grassiPct: 27,
    durataSett: [4, 52],
    trendAttesoPctPeso: [-0.15, 0.15],
    note: "Fase più utile di quanto sembri: recupera l'assetto ormonale dopo un deficit e consolida i risultati prima della fase successiva.",
  },
  {
    id: "ricomposizione",
    nome: "Ricomposizione",
    sommario: "Calorie al mantenimento, proteine alte: guadagnare muscolo perdendo grasso",
    tipo: "mantenimento",
    deficitPct: 0,
    protPerKg: 2.2,
    grassiPct: 25,
    durataSett: [12, 24],
    trendAttesoPctPeso: [-0.1, 0.1],
    note: "Funziona bene su chi riprende dopo uno stop, sui neofiti e su chi ha grasso da perdere. Su un avanzato magro i margini sono molto stretti. Il peso resta fermo: giudica dallo specchio e dai carichi, non dalla bilancia.",
  },
];

export const getFase = (id) => FASI.find(f => f.id === id) || null;

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const arrotonda10 = v => Math.round(v / 10) * 10;

// Calcola calorie e macro di una fase, applicando i limiti di sicurezza.
// `tdee` è il fabbisogno di partenza: usare quello reale misurato quando c'è.
export function calcolaFase({ faseId, livello = "intermedio", tdee, pesoKg, sesso = "M", settimanaReverse = 1 }) {
  const f = getFase(faseId);
  const peso = Number(pesoKg) || 0;
  const base = Number(tdee) || 0;
  if (!f || base <= 0 || peso <= 0) return null;

  // 1. Calorie della fase
  let kcal, intervallo = null;
  if (f.tipo === "surplus") {
    const [min, max] = f.surplusPerLivello[livello] || f.surplusPerLivello.intermedio;
    kcal = base + (min + max) / 2;
    intervallo = [arrotonda10(base + min), arrotonda10(base + max)];
  } else if (f.tipo === "risalita") {
    // Risalita a scaglioni: ogni settimana una quota in più, fino al mantenimento
    const passo = base * (f.incrementoSettPct / 100);
    const partenza = base * 0.8;   // si arriva dal deficit
    kcal = Math.min(base, partenza + passo * Math.max(0, settimanaReverse - 1));
    intervallo = [arrotonda10(partenza), arrotonda10(base)];
  } else {
    kcal = base * (1 - (f.deficitPct || 0) / 100);
    if (f.deficitPct) intervallo = [arrotonda10(base * (1 - (f.deficitPct + 5) / 100)), arrotonda10(base * (1 - Math.max(0, f.deficitPct - 5) / 100))];
  }
  kcal = arrotonda10(kcal);

  // 2. Pavimento calorico: sotto questa soglia non si scende
  const limite = arrotonda10(peso * (LIMITE_KCAL_KG[sesso] ?? LIMITE_KCAL_KG.M));
  const avvisi = [];
  let corretta = false;
  if (kcal < limite) {
    avvisi.push({
      livello: "alto",
      testo: `Il calcolo dava ${kcal} kcal, sotto il limite di ${limite} kcal (${LIMITE_KCAL_KG[sesso] ?? 25} kcal per kg). L'obiettivo è stato alzato al limite: scendere oltre compromette ormoni, prestazione e massa magra senza accelerare il dimagrimento.`,
    });
    kcal = limite;
    corretta = true;
  }

  // 3. Macro: proteine per kg, grassi come quota delle kcal (con un minimo), resto carboidrati
  let prot = Math.round(peso * f.protPerKg);
  let gras = Math.round(kcal * (f.grassiPct / 100) / 9);
  const grasMin = Math.round(peso * MIN_GRASSI_G_KG);
  if (gras < grasMin) {
    gras = grasMin;
    avvisi.push({ livello: "medio", testo: `Grassi portati al minimo di ${grasMin} g (0,5 g per kg): sotto questa quota l'assetto ormonale ne risente.` });
  }

  let carb = Math.round((kcal - prot * 4 - gras * 9) / 4);
  if (carb < 0) {
    // Caso estremo: proteine e grassi da soli superano le calorie. Si riducono
    // le proteine, non i grassi, perché il minimo dei grassi è invalicabile.
    prot = Math.max(Math.round(peso * 1.6), Math.round((kcal - gras * 9) / 4));
    carb = Math.max(0, Math.round((kcal - prot * 4 - gras * 9) / 4));
    avvisi.push({ livello: "medio", testo: "Proteine ridotte per far quadrare i macro con le calorie disponibili." });
  }

  // 4. Andamento del peso atteso, in kg a settimana
  let trend = null;
  if (f.trendAtteso) {
    const [a, b] = f.trendAtteso[livello] || f.trendAtteso.intermedio;
    trend = [a, b];
  } else if (f.trendAttesoPctPeso) {
    const [a, b] = f.trendAttesoPctPeso;
    const segno = f.tipo === "deficit" ? -1 : 1;
    trend = segno < 0
      ? [-Math.round(peso * b / 100 * 100) / 100, -Math.round(peso * a / 100 * 100) / 100]
      : [Math.round(peso * a / 100 * 100) / 100, Math.round(peso * b / 100 * 100) / 100];
  }

  return {
    fase: f, livello, kcal, intervallo, limite, correttaAlLimite: corretta,
    macro: { carb, prot, gras },
    protPerKg: Math.round(prot / peso * 100) / 100,
    trendKgSett: trend,
    durataSett: f.durataSett,
    avvisi,
    scostamento: kcal - base,
  };
}

// Verifica se l'andamento reale del peso è in linea con quello atteso dalla fase.
export function verificaAndamento({ calcolo, trendRealeKgSett }) {
  if (!calcolo?.trendKgSett || trendRealeKgSett == null) return null;
  const [min, max] = calcolo.trendKgSett;
  const t = trendRealeKgSett;
  const tolleranza = 0.1;
  if (t >= min - tolleranza && t <= max + tolleranza) {
    return { stato: "in linea", testo: `L'andamento del peso (${t > 0 ? "+" : ""}${t} kg a settimana) è in linea con la fase.` };
  }
  if (t > max + tolleranza) {
    return {
      stato: "sopra",
      testo: calcolo.fase.tipo === "deficit"
        ? `Stai perdendo meno del previsto (${t > 0 ? "+" : ""}${t} contro ${min}/${max} kg a settimana). Verifica l'accuratezza del diario prima di tagliare le calorie.`
        : `Stai salendo più in fretta del previsto (+${t} contro ${min}/${max} kg a settimana): parte del guadagno è grasso. Riduci il surplus di 100-200 kcal.`,
    };
  }
  return {
    stato: "sotto",
    testo: calcolo.fase.tipo === "deficit"
      ? `Stai perdendo più in fretta del previsto (${t} contro ${min}/${max} kg a settimana): rischi di intaccare la massa magra. Alza le calorie di 100-200.`
      : `Il peso non sale come previsto (${t > 0 ? "+" : ""}${t} contro ${min}/${max} kg a settimana). Aumenta le calorie di 100-200 e riverifica fra due settimane.`,
  };
}

// ─── ANDAMENTO DALLA PARTENZA DELLA FASE ──────────────────────────────────────
// Con una data d'inizio il confronto diventa concreto: quante settimane sono
// passate, quanto pesavi allora, quanto pesi ora e se sei nella traiettoria
// prevista. Senza data si potrebbe solo guardare una finestra mobile che non
// coincide con la fase.

const KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const giorniFra = (a, b) => Math.round((new Date(b + "T00:00:00") - new Date(a + "T00:00:00")) / 86400000);

// Pendenza (kg/giorno) sulle pesate dall'inizio della fase in poi.
function pendenzaDa(punti) {
  const n = punti.length;
  if (n < 2) return null;
  const mx = punti.reduce((s, p) => s + p.x, 0) / n;
  const my = punti.reduce((s, p) => s + p.y, 0) / n;
  let num = 0, den = 0;
  for (const p of punti) { num += (p.x - mx) * (p.y - my); den += (p.x - mx) ** 2; }
  return den === 0 ? null : num / den;
}

// Ritorna null se manca la data d'inizio o se non ci sono abbastanza pesate.
export function progressoFase({ bwLog = {}, faseDal, oggiKey, calcolo }) {
  if (!faseDal || !KEY_RE.test(faseDal) || !oggiKey) return null;

  const chiavi = Object.keys(bwLog)
    .filter(k => k >= faseDal && k <= oggiKey && Number(bwLog[k]?.kg) > 0)
    .sort();

  const giorni = Math.max(0, giorniFra(faseDal, oggiKey));
  const settimane = Math.floor(giorni / 7) + 1;
  const base = { faseDal, giorni, settimane, pesate: chiavi.length };

  if (chiavi.length < 2) {
    return { ...base, pronto: false, motivo: chiavi.length === 0
      ? "nessuna pesata da quando è iniziata la fase"
      : "serve almeno una seconda pesata per vedere l'andamento" };
  }

  const pesoIniziale = Number(bwLog[chiavi[0]].kg);
  const pesoAttuale = Number(bwLog[chiavi[chiavi.length - 1]].kg);
  const deltaKg = Math.round((pesoAttuale - pesoIniziale) * 100) / 100;

  const punti = chiavi.map(k => ({ x: giorniFra(chiavi[0], k), y: Number(bwLog[k].kg) }));
  const kgGiorno = pendenzaDa(punti);
  const trendKgSett = kgGiorno == null ? null : Math.round(kgGiorno * 7 * 100) / 100;

  // Dove dovresti essere ora, secondo l'andamento atteso dalla fase
  let attesoOra = null;
  if (calcolo?.trendKgSett && giorni > 0) {
    const [min, max] = calcolo.trendKgSett;
    const sett = giorni / 7;
    attesoOra = [
      Math.round((pesoIniziale + min * sett) * 10) / 10,
      Math.round((pesoIniziale + max * sett) * 10) / 10,
    ];
  }

  // Quanto manca alla fine della durata consigliata
  let settimaneRimaste = null;
  if (calcolo?.durataSett) {
    const [, maxSett] = calcolo.durataSett;
    settimaneRimaste = Math.max(0, maxSett - settimane + 1);
  }

  return {
    ...base, pronto: true, motivo: null,
    pesoIniziale, pesoAttuale, deltaKg, trendKgSett, attesoOra, settimaneRimaste,
    oltreDurata: calcolo?.durataSett ? settimane > calcolo.durataSett[1] : false,
  };
}

// ─── AGGIUSTAMENTO DELLE CALORIE ──────────────────────────────────────────────
// Quando l'andamento reale si scosta da quello atteso, propone una correzione
// concreta invece di limitarsi a segnalare lo scostamento.
//
// Prudenza deliberata: si interviene solo dopo almeno due settimane di dati
// (prima il peso si muove per glicogeno e acqua, non per grasso o muscolo) e la
// correzione è di 100-200 kcal, mai di più: aggiustamenti bruschi fanno
// rincorrere il rumore invece della tendenza.

export const MIN_SETTIMANE_AGGIUSTAMENTO = 2;

export function suggerimentoAggiustamento({ calcolo, prog, kcalAttuali }) {
  if (!calcolo?.trendKgSett || !prog?.pronto || prog.trendKgSett == null) return null;
  const attuali = Number(kcalAttuali) || calcolo.kcal;
  if (attuali <= 0) return null;

  // Troppo presto per giudicare: le prime settimane il peso non è informativo
  if (prog.settimane < MIN_SETTIMANE_AGGIUSTAMENTO) {
    return {
      serve: false,
      motivo: `Servono almeno ${MIN_SETTIMANE_AGGIUSTAMENTO} settimane prima di correggere: all'inizio il peso si muove anche per glicogeno e acqua.`,
    };
  }

  const [min, max] = calcolo.trendKgSett;
  const t = prog.trendKgSett;
  const tolleranza = 0.1;
  if (t >= min - tolleranza && t <= max + tolleranza) {
    return { serve: false, motivo: "L'andamento è in linea con la fase: non serve correggere." };
  }

  // Quanto si è fuori decide se bastano 100 kcal o ne servono 200
  const scarto = t > max ? t - max : min - t;
  const delta = scarto > 0.25 ? 200 : 100;
  const deficit = calcolo.fase.tipo === "deficit";

  // La regola è unica: un peso che sale più dell'atteso significa troppe
  // calorie, sia che tu stia ingrassando troppo in massa, sia che tu stia
  // dimagrendo troppo poco in definizione. Sotto l'atteso, il contrario.
  const sopraAtteso = t > max;
  const segno = sopraAtteso ? -1 : +1;

  const nuove = Math.round((attuali + segno * delta) / 10) * 10;

  // Il pavimento calorico vale anche qui: non si scende sotto il limite
  if (nuove < calcolo.limite) {
    return {
      serve: false,
      motivo: `Le calorie andrebbero ridotte, ma sei già al limite di sicurezza di ${calcolo.limite} kcal. Meglio aumentare l'attività che scendere ancora.`,
    };
  }

  const verso = segno > 0 ? "Aumenta" : "Riduci";
  const perche = deficit
    ? (sopraAtteso ? "stai perdendo meno del previsto" : "stai perdendo troppo in fretta e rischi la massa magra")
    : (sopraAtteso ? "stai salendo troppo in fretta e parte del guadagno è grasso" : "il peso non sale come previsto");

  return {
    serve: true,
    delta: segno * delta,
    nuoveKcal: nuove,
    testo: `${verso} di ${delta} kcal: ${perche}.`,
    dettaglio: `Da ${attuali} a ${nuove} kcal. Riverifica fra due settimane.`,
  };
}
