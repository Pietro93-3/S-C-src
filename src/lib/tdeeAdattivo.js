// ─── DISPENDIO ADATTIVO ───────────────────────────────────────────────────────
// Stima del dispendio energetico giornaliero da peso e calorie registrate.
//
// PERCHÉ NON BASTA LA MEDIA SU UNA FINESTRA. `fabbisognoReale` in nutrizione.js
// fa la cosa più semplice: media delle kcal negli ultimi 21 giorni, meno la
// pendenza del peso moltiplicata per 7700. Funziona, ed è verificabile a mano.
// Ha però tre limiti che si pagano proprio quando la stima serve:
//
//   1. Non distingue il peso "vero" dall'acqua. Un fine settimana di carboidrati
//      alza il peso di un chilo e mezzo, la finestra lo legge come grasso e il
//      dispendio stimato crolla di 300 kcal.
//   2. Reagisce sempre alla stessa velocità. Se il metabolismo cambia davvero,
//      ci mette due settimane ad accorgersene; se non cambia, insegue comunque
//      il rumore.
//   3. Non sa quanto è sicura. "Alta/media/bassa" guarda quanti giorni hai
//      registrato, non quanto è precisa la stima.
//
// COSA FA QUESTO MODULO. Tratta il problema come tre grandezze nascoste che
// evolvono insieme, e le stima con un filtro di Kalman:
//
//   L = massa tissutale vera   — cambia SOLO per bilancio energetico
//   G = acqua e glicogeno      — si muove in fretta e torna da sola a zero
//   E = dispendio giornaliero  — deriva lentamente
//
// La bilancia legge L + G. È la separazione fra le due che permette di ignorare
// le oscillazioni senza ignorare i cambiamenti veri: L e G non si distinguono
// dal valore, si distinguono da COME si muovono nel tempo.
//
// Niente React qui dentro: è logica pura, testabile in ambiente node.

import { giorniPrima, giorniTra } from "./dateKeys.js";
import { totaliVoci, kcalGiorno, metabolismoBasale, LIVELLI_ATTIVITA } from "./nutrizione.js";

// ─── Costanti energetiche ─────────────────────────────────────────────────────

// Hall 2008: 39,5 e 7,6 MJ/kg. Il primo è grasso puro, perché è quello che la relazione
// di Forbes divide dal magro. Le famose 7700 kcal sono di un chilo di tessuto adiposo,
// acqua compresa: usarle qui faceva sembrare il consumo più basso durante un cut.
const KCAL_KG_GRASSO = 9440;
const KCAL_KG_MAGRO = 1816;

// Parametri di rumore del filtro. Tarati per ricerca a griglia su coorti
// simulate (vedi docs/nutrizione-adattiva/simulazione.mjs).
const SD_L = 0.05;      // kg/giorno — NON è rumore biologico: è l'incertezza
                        // sulle calorie riportate, che in un filtro di Kalman
                        // va sommata al rumore di processo. Metterlo piccolo
                        // ("la massa magra non cambia di 50 g al giorno")
                        // produce un filtro troppo sicuro di sé, che attribuisce
                        // a E ogni scostamento e oscilla di 300 kcal a settimana.
const SD_G = 0.20;      // kg/giorno — ampiezza delle escursioni idriche
const SD_E = 9;         // kcal/giorno — deriva del metabolismo (~49 kcal al mese)
const SD_Y = 0.13;      // kg — rumore di misura della bilancia
const PHI = 0.70;       // ritorno a zero dei fluidi: emivita ~2 giorni
const SD_IMPUTATA = 900; // kcal — un giorno non segnato è spesso una festa o una vacanza, non
                        // un giorno qualunque: se vale poco, quei chili diventano "consumo più basso"
const SD_E0 = 260;      // kcal — incertezza della formula predittiva iniziale

const HUBER_C = 2.5;    // oltre: l'osservazione pesa meno
const RIFIUTO_C = 6;    // oltre: errore grossolano, non si applica
const CUSUM_K = 0.30;
const CUSUM_H = 3.0;
const BOOST = 10;       // quanto si apre la banda di E a cambio rilevato
const BOOST_GIORNI = 7;

const BETA_CARB = 0.0015;   // kg di acqua per grammo di carboidrati in più

const MIN_GIORNI = 10;      // sotto questa storia non si espone una stima
const MAX_GIORNI = 180;     // oltre non serve: il filtro è ricorsivo

// ─── Densità energetica del tessuto ───────────────────────────────────────────

// Quota di grasso nella variazione di peso (relazione di Forbes): chi ha più
// massa grassa ne perde in proporzione di più, chi è già magro intacca il magro.
export function quotaGrasso(massaGrassaKg) {
  const fm = Math.max(Number(massaGrassaKg) || 1, 1);
  return fm / (fm + 10.4);
}

// kcal per kg di variazione di peso.
//
// Non è una costante, e non è 7700. Dipende da quanto della variazione è grasso
// e dalla DIREZIONE del bilancio: in surplus con allenamento contro resistenza
// si deposita più massa magra, quindi ρ scende. La transizione fra i due regimi
// è continua e non un `if`, altrimenti al cambio di segno la stima farebbe uno
// scalino visibile.
export function densitaEnergetica(massaGrassaKg, bilancioLevigato = 0) {
  const wSurplus = 1 / (1 + Math.exp(-(Number(bilancioLevigato) || 0) / 150));
  const p = quotaGrasso(massaGrassaKg);
  const pSurplus = Math.max(0.30, p * 0.80);
  const rhoDeficit = p * KCAL_KG_GRASSO + (1 - p) * KCAL_KG_MAGRO;
  const rhoSurplus = pSurplus * KCAL_KG_GRASSO + (1 - pSurplus) * KCAL_KG_MAGRO;
  const rho = (1 - wSurplus) * rhoDeficit + wSurplus * rhoSurplus;
  return Math.min(8800, Math.max(4000, rho));
}

// ─── Algebra 3×3 ──────────────────────────────────────────────────────────────

const mul3 = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, a, k) => s + a * B[k][j], 0)));
const trasp3 = A => A[0].map((_, j) => A.map(r => r[j]));
const somma3 = (A, B) => A.map((r, i) => r.map((v, j) => v + B[i][j]));
const matVec3 = (A, x) => A.map(r => r.reduce((s, a, k) => s + a * x[k], 0));

// Gli update di Kalman in virgola mobile perdono la simmetria dopo qualche
// migliaio di iterazioni, e il guasto salta fuori dopo mesi su un utente solo.
// Costa nulla rimetterla a posto a ogni passo.
const simmetrizza = P => P.map((r, i) => r.map((v, j) => (v + P[j][i]) / 2));

// ─── Ingressi: dal diario alla griglia giornaliera ────────────────────────────

// Costruisce la serie di giorni CONSECUTIVI fra due chiavi. I giorni senza dati
// esistono come voci con valori nulli: è ciò che permette al filtro di
// distinguere "non registrato" da "zero", che è la differenza fra un buco e un
// digiuno.
export function grigliaGiorni({ foodLog = {}, bwLog = {}, daKey, aKey }) {
  const n = giorniTra(daKey, aKey);
  if (!(n >= 0)) return [];
  const out = [];
  for (let i = 0; i <= n; i++) {
    const k = giorniPrima(aKey, n - i);
    const voci = foodLog[k] || [];
    // Un giorno senza pasti registrati è un dato MANCANTE, non un giorno da
    // zero calorie: contarlo come zero farebbe crollare la stima.
    // Un digiuno dichiarato invece è proprio zero.
    const haCibo = kcalGiorno(voci) != null;
    const t = haCibo ? totaliVoci(voci) : null;
    const kg = Number(bwLog[k]?.kg);
    out.push({
      key: k,
      kcal: haCibo ? t.kcal : null,
      carb: haCibo ? t.carb : null,
      peso: kg > 0 ? kg : null,
    });
  }
  return out;
}

// ─── Massa grassa iniziale ────────────────────────────────────────────────────

// Serve solo a dare un punto di partenza a ρ. Non è una misura: se non c'è la
// circonferenza vita si usa una percentuale tipica per sesso, e il filtro la
// aggiorna giorno per giorno seguendo la partizione di Forbes.
function massaGrassaIniziale({ pesoKg, sesso, percentualeGrasso }) {
  const pct = Number(percentualeGrasso);
  if (pct > 3 && pct < 60) return pesoKg * (pct / 100);
  return pesoKg * (sesso === "F" ? 0.28 : 0.20);
}

// ─── Prior: la formula come punto di partenza ─────────────────────────────────

// Il passaggio da "formula" a "dati reali" non è una soglia da attraversare al
// giorno 21: è la varianza a posteriori che si contrae da sola man mano che i
// dati arrivano. Nessun peso di miscelazione da tarare, nessuno scalino visibile.
export function priorFormula(profile) {
  const mb = metabolismoBasale({
    pesoKg: profile?.weight,
    altezzaCm: profile?.heightCm,
    eta: profile?.age,
    sesso: profile?.sex,
  });
  if (!mb) return null;
  const liv = LIVELLI_ATTIVITA.find(l => l.id === (profile?.attivita || "moderato"));
  return Math.round(mb * (liv?.fattore || 1.55));
}

// ─── Il filtro ────────────────────────────────────────────────────────────────

function passoFiltro(stato, giorno) {
  const s = stato;

  // ── ingressi ────────────────────────────────────────────────────────────────
  // `giorno.kcal` è di IERI: la pesata del mattino non può sapere cosa si mangerà oggi
  const imputato = giorno.kcal == null;
  const I = imputato ? s.kcalEwma : giorno.kcal;
  if (!imputato) s.kcalEwma = 0.85 * s.kcalEwma + 0.15 * giorno.kcal;

  const carb = giorno.carb == null ? s.carbEwma : giorno.carb;
  const carbPrec = s.carbEwma;
  s.carbEwma = 0.97 * s.carbEwma + 0.03 * carb;

  const rho = densitaEnergetica(s.massaGrassa, s.bilancioEwma);

  // ── predizione ──────────────────────────────────────────────────────────────
  const F = [[1, 0, -1 / rho], [0, PHI, 0], [0, 0, 1]];
  const u = [I / rho, BETA_CARB * (carb - carbPrec), 0];

  // Quando le calorie sono imputate l'ingresso è molto più incerto: va detto al
  // filtro, altrimenti tratta un'invenzione come un dato.
  let qL = SD_L * SD_L + (imputato ? Math.pow(SD_IMPUTATA / rho, 2) : 0);
  let qE = imputato ? Math.pow(SD_E * 0.3, 2) : SD_E * SD_E;
  if (s.boost > 0) { qE *= BOOST; s.boost -= 1; }

  const Lprec = s.x[0];
  s.x = matVec3(F, s.x).map((v, i) => v + u[i]);
  s.P = simmetrizza(somma3(mul3(mul3(F, s.P), trasp3(F)),
    [[qL, 0, 0], [0, SD_G * SD_G, 0], [0, 0, qE]]));

  // ── correzione robusta ──────────────────────────────────────────────────────
  let z = null, rifiutata = false, cambio = false;

  if (giorno.peso != null) {
    const nu = giorno.peso - (s.x[0] + s.x[1]);
    const HP = [0, 1, 2].map(j => s.P[0][j] + s.P[1][j]);
    const base = HP[0] + HP[1];
    z = nu / Math.sqrt(base + SD_Y * SD_Y);

    if (Math.abs(z) > RIFIUTO_C) {
      // Errore grossolano (unità sbagliate, pesata di un'altra persona): si
      // registra e non si applica. La soglia è alta di proposito — un cambio
      // fisiologico rapido va rallentato, non buttato.
      rifiutata = true;
      s.anomalie.push(giorno.key);
      // Tre pesate di fila d'accordo fra loro non sono un errore: ha torto il filtro
      // (settimane senza dati, una bilancia nuova). Si riparte da lì.
      s.fuori.push(giorno.peso);
      if (s.fuori.length >= 3) {
        const ult = s.fuori.slice(-3);
        if (Math.max(...ult) - Math.min(...ult) < 2.5) {
          s.x = [ult[1], 0, s.x[2]];
          s.P = [[0.5, 0, 0], [0, 0.25, 0], [0, 0, Math.max(s.P[2][2], 150 * 150)]];
          s.fuori = [];
        }
      }
    } else {
      s.fuori = [];
      // Si riduce il peso dell'osservazione invece di tagliarne il valore:
      // tagliare introdurrebbe un bias sistematico, perché gli spike del peso
      // sono quasi sempre verso l'alto.
      let Reff = SD_Y * SD_Y;
      if (Math.abs(z) > HUBER_C) Reff *= Math.pow(Math.abs(z) / HUBER_C, 2);
      const S = base + Reff;
      const PHt = [0, 1, 2].map(i => s.P[i][0] + s.P[i][1]);
      const K = PHt.map(v => v / S);

      s.x = s.x.map((v, i) => v + K[i] * nu);
      s.P = simmetrizza(s.P.map((r, i) => r.map((v, j) => v - K[i] * HP[j])));

      // CUSUM: guarda la PERSISTENZA DEL SEGNO degli errori di predizione, non
      // la loro ampiezza. È così che si distingue un outlier (grande, isolato)
      // da un cambiamento vero che sta iniziando (piccolo, ripetuto).
      const zc = Math.max(-3, Math.min(3, z));
      s.cusumPos = Math.max(0, s.cusumPos + zc - CUSUM_K);
      s.cusumNeg = Math.max(0, s.cusumNeg - zc - CUSUM_K);
      if (s.cusumPos > CUSUM_H || s.cusumNeg > CUSUM_H) {
        s.boost = BOOST_GIORNI;
        s.cusumPos = 0; s.cusumNeg = 0;
        cambio = true;
        s.ultimoCambio = giorno.key;
      }
      s.innov.push(z);
      if (s.innov.length > 30) s.innov.shift();
      s.pesate += 1;
    }
  }

  // La massa grassa segue la partizione di Forbes invece di restare una
  // percentuale fissa: altrimenti ρ deriva proprio mentre il peso cambia.
  const dL = s.x[0] - Lprec;
  const inSurplus = s.bilancioEwma > 0;
  const pGrasso = Math.max(0.25, Math.min(0.95, quotaGrasso(s.massaGrassa) * (inSurplus ? 0.8 : 1)));
  s.massaGrassa = Math.max(3, s.massaGrassa + pGrasso * dL);
  s.bilancioEwma = 0.90 * s.bilancioEwma + 0.10 * (I - s.x[2]);

  // Saturazioni fisiologiche: se scattano, i dati in ingresso sono assurdi.
  s.x[2] = Math.max(800, Math.min(8000, s.x[2]));
  s.x[1] = Math.max(-5, Math.min(5, s.x[1]));
  for (let i = 0; i < 3; i++) if (s.P[i][i] < 0) s.P[i][i] = 1e-6;

  return { z, rifiutata, cambio, rho, imputato };
}

// ─── Confidenza ───────────────────────────────────────────────────────────────

// Media geometrica pesata, non aritmetica. Con l'aritmetica quattro componenti
// buone mascherano una disastrosa: "nessuna pesata da due settimane" resterebbe
// confidenza 78%. Con la geometrica un componente vicino a zero trascina giù il
// totale, che è la semantica giusta.
export function confidenza({ sdE, coperturaPesate, coperturaKcal, madInnov, giorni }) {
  const c01 = v => Math.max(0, Math.min(1, v));
  const parti = [
    [c01(1 - (sdE - 40) / 210), 0.35],
    [c01(coperturaPesate / 0.70), 0.20],
    [c01(coperturaKcal / 0.80), 0.25],
    [1 - c01(madInnov / 2), 0.10],
    [c01(giorni / 28), 0.10],
  ];
  let punteggio = 100 * Math.exp(parti.reduce((s, [v, w]) => s + w * Math.log(Math.max(v, 1e-6)), 0));

  // Vincoli rigidi che scavalcano il calcolo
  if (coperturaKcal < 0.50) punteggio = Math.min(punteggio, 35);
  if (coperturaPesate < 0.10) punteggio = Math.min(punteggio, 25);
  if (giorni < 14) punteggio = Math.min(punteggio, 50);

  return Math.max(0, Math.min(100, Math.round(punteggio)));
}

function mad(zs) {
  if (zs.length < 5) return 0;
  const ord = [...zs].sort((a, b) => a - b);
  const med = ord[Math.floor(ord.length / 2)];
  const dev = zs.map(v => Math.abs(v - med)).sort((a, b) => a - b);
  return 1.4826 * dev[Math.floor(dev.length / 2)];
}

// ─── Regime ───────────────────────────────────────────────────────────────────

// Senza dati di composizione corporea la ricomposizione NON è distinguibile dal
// mantenimento: dichiararla comunque significherebbe inventare.
export function classificaRegime({ pendenzaPctSett, bilancio }) {
  if (pendenzaPctSett <= -0.25 && bilancio < -150) return "definizione";
  if (pendenzaPctSett >= 0.15 && bilancio > 150) return "massa";
  return "mantenimento";
}

// ─── Stima completa ───────────────────────────────────────────────────────────

/**
 * Stima adattiva del dispendio.
 *
 * Ritorna sempre un oggetto: `pronto: false` con un `motivo` leggibile quando i
 * dati non bastano, così la UI non deve indovinare perché manca il numero.
 */
export function stimaAdattiva({
  foodLog = {},
  bwLog = {},
  profile = {},
  oggiKey,
  percentualeGrasso = null,
  giorniMax = MAX_GIORNI,
} = {}) {
  const vuoto = {
    pronto: false, tdee: 0, sd: 0, confidenza: 0,
    pesoTrend: 0, bandaKg: 0, fluidiKg: 0, massaGrassa: 0,
    pendenzaKgSett: 0, regime: null, serie: [], anomalie: [],
    giorni: 0, pesate: 0, giorniKcal: 0, ultimoCambio: null, prior: null,
  };
  if (!oggiKey) return { ...vuoto, motivo: "nessuna data" };

  const chiaviPeso = Object.keys(bwLog).filter(k => Number(bwLog[k]?.kg) > 0).sort();
  if (!chiaviPeso.length) return { ...vuoto, motivo: "registra almeno una pesata per iniziare" };

  // Si parte dalla prima pesata, ma non si va indietro oltre il tetto: il filtro
  // è ricorsivo, la storia remota è già dentro lo stato.
  const primaPesata = chiaviPeso[0];
  const limite = giorniPrima(oggiKey, giorniMax - 1);
  const daKey = primaPesata > limite ? primaPesata : limite;

  const griglia = grigliaGiorni({ foodLog, bwLog, daKey, aKey: oggiKey });
  if (griglia.length < MIN_GIORNI) {
    return { ...vuoto, giorni: griglia.length, motivo: `servono almeno ${MIN_GIORNI} giorni di storia` };
  }

  const giorniKcal = griglia.filter(g => g.kcal != null).length;
  const pesate = griglia.filter(g => g.peso != null).length;
  if (giorniKcal < 5) {
    return { ...vuoto, giorni: griglia.length, pesate, giorniKcal,
      motivo: "servono almeno 5 giorni con i pasti registrati" };
  }

  const prior = priorFormula(profile);
  // La prima pesata DELLA FINESTRA, non la prima di sempre: dopo sei mesi quella può
  // stare a dieci chili da qui, e il filtro scartava tutte le pesate vere.
  const prime = griglia.slice(0, 10).map(g => g.peso).filter(v => v != null).slice(0, 5).sort((a, b) => a - b);
  const pesoIniziale = prime.length ? prime[Math.floor(prime.length / 2)] : griglia.find(g => g.peso != null)?.peso ?? Number(bwLog[chiaviPeso.at(-1)].kg);
  const kcalIniziale = prior || 2200;

  const stato = {
    x: [pesoIniziale, 0, kcalIniziale],
    P: [[0.25, 0, 0], [0, 0.25, 0], [0, 0, SD_E0 * SD_E0]],
    massaGrassa: massaGrassaIniziale({
      pesoKg: pesoIniziale, sesso: profile?.sex, percentualeGrasso,
    }),
    kcalEwma: kcalIniziale,
    carbEwma: 250,
    bilancioEwma: 0,
    cusumPos: 0, cusumNeg: 0, boost: 0, fuori: [],
    innov: [], anomalie: [], pesate: 0, ultimoCambio: null,
  };

  const serie = [];
  for (const [i, giorno] of griglia.entries()) {
    // Il cibo entra il giorno dopo: così quello di oggi, segnato a metà, non conta mai
    const ieri = griglia[i - 1];
    const r = passoFiltro(stato, { ...giorno, kcal: ieri?.kcal ?? null, carb: ieri?.carb ?? null });
    serie.push({
      key: giorno.key,
      pesoTrend: Math.round(stato.x[0] * 100) / 100,
      fluidi: Math.round(stato.x[1] * 100) / 100,
      tdee: Math.round(stato.x[2]),
      sd: Math.round(Math.sqrt(stato.P[2][2])),
      pesoGrezzo: giorno.peso,
      kcal: giorno.kcal,
      rifiutata: r.rifiutata,
      cambio: r.cambio,
    });
  }

  const sdE = Math.sqrt(stato.P[2][2]);
  // La copertura si guarda sull'ultimo mese: un diario smesso da tempo non rassicura.
  // Oggi non conta, può essere ancora vuoto.
  const mese = griglia.slice(-29, -1);
  const conf = confidenza({
    sdE,
    coperturaPesate: mese.filter(g => g.peso != null).length / mese.length,
    coperturaKcal: mese.filter(g => g.kcal != null).length / mese.length,
    madInnov: mad(stato.innov),
    giorni: griglia.length,
  });

  // Pendenza del trend sulle ultime due settimane: è quella che l'utente vede
  // muoversi, e quella che serve per classificare il regime.
  const coda = serie.slice(-14);
  const pendenzaKgSett = coda.length > 1
    ? ((coda[coda.length - 1].pesoTrend - coda[0].pesoTrend) / (coda.length - 1)) * 7
    : 0;

  const pesoTrend = stato.x[0];
  const regime = classificaRegime({
    pendenzaPctSett: pesoTrend > 0 ? (pendenzaKgSett / pesoTrend) * 100 : 0,
    bilancio: stato.bilancioEwma,
  });

  return {
    pronto: true,
    tdee: Math.round(stato.x[2]),
    sd: Math.round(sdE),
    confidenza: conf,
    pesoTrend: Math.round(pesoTrend * 100) / 100,
    bandaKg: Math.round(Math.sqrt(stato.P[0][0]) * 100) / 100,
    fluidiKg: Math.round(stato.x[1] * 100) / 100,
    massaGrassa: Math.round(stato.massaGrassa * 10) / 10,
    pendenzaKgSett: Math.round(pendenzaKgSett * 100) / 100,
    regime,
    serie,
    anomalie: stato.anomalie,
    giorni: griglia.length,
    pesate,
    giorniKcal,
    ultimoCambio: stato.ultimoCambio,
    prior,
    motivo: null,
  };
}

// ─── Suggerimento calorico ────────────────────────────────────────────────────

// Il controller è progettato per STARE FERMO. Un sistema che ritocca le calorie
// ogni settimana non sta adattando: sta inseguendo il rumore, e insegna
// all'utente a non fidarsi.
//
// Quattro freni, ognuno con un compito diverso:
//   contrazione     → prudenza quando il sistema SA di non sapere
//   zona morta      → elimina il ritocco insignificante
//   limite di passo → protegge dagli errori grossolani della stima
//   pavimento       → protegge l'utente dal proprio obiettivo
const ZONA_MORTA_KCAL = 100;    // la stima stessa ha ±100: sotto, si inseguirebbe il rumore
const ZONA_MORTA_PCT = 0.045;
const PASSO_MAX_KCAL = 200;
const PASSO_MAX_PCT = 0.08;
// Quando la stima è solida il salto è voluto (da massa a definizione): farlo a pezzi
// da 200 voleva dire premere lo stesso tasto tre volte.
const CONF_SOLIDA = 60;
const PASSO_SOLIDO_PCT = 0.30;

// ─── Pavimento calorico ───────────────────────────────────────────────────────

// Sotto non si scende. 25 kcal per kg (22 per una donna) vanno bene per chi è giovane,
// attivo e normopeso; su 130 kg facevano 3250 kcal, più di quante se ne consumano, e
// la "definizione" faceva ingrassare. Due correzioni: conta la massa magra (31 kcal/kg,
// che a corporature normali dà lo stesso numero) e un deficit del 25% resta sempre
// possibile, ma mai sotto 1500/1200 kcal.
export function pavimentoCalorico({ pesoKg, sesso = "M", massaGrassa = null, tdee = 0 }) {
  const f = sesso === "F", peso = Number(pesoKg) || 0;
  let min = (f ? 22 : 25) * peso;
  if (massaGrassa > 0 && massaGrassa < peso) min = Math.min(min, 31 * (peso - massaGrassa));
  if (tdee > 0) min = Math.min(min, 0.75 * tdee);
  return Math.round(Math.max(f ? 1200 : 1500, min));
}

export function suggerimentoCalorie({
  stima,
  targetAttuale,
  ritmoPctSett = 0,
  profile = {},
}) {
  if (!stima?.pronto) return { cambia: false, target: targetAttuale, delta: 0, motivo: stima?.motivo || "stima non disponibile" };
  if (stima.confidenza < 35) {
    return { cambia: false, target: targetAttuale, delta: 0,
      motivo: "confidenza troppo bassa: registra qualche giorno in più prima di cambiare" };
  }

  const peso = stima.pesoTrend;
  const rho = densitaEnergetica(stima.massaGrassa, 0);
  const ritmoKgSett = (Number(ritmoPctSett) || 0) / 100 * peso;
  const bilancioRichiesto = (ritmoKgSett * rho) / 7;

  let delta = stima.tdee + bilancioRichiesto - targetAttuale;
  delta *= Math.min(1, 0.30 + 0.70 * (stima.confidenza / CONF_SOLIDA));

  const zonaMorta = Math.max(ZONA_MORTA_KCAL, ZONA_MORTA_PCT * targetAttuale);
  if (Math.abs(delta) < zonaMorta) {
    return { cambia: false, target: targetAttuale, delta: 0,
      motivo: "il piano sta funzionando: nessuna modifica necessaria" };
  }

  const passoMax = stima.confidenza >= CONF_SOLIDA
    ? PASSO_SOLIDO_PCT * targetAttuale
    : Math.min(PASSO_MAX_KCAL, PASSO_MAX_PCT * targetAttuale);
  delta = Math.max(-passoMax, Math.min(passoMax, delta));

  // Lo stesso pavimento delle fasi nutrizionali
  const pavimento = pavimentoCalorico({ pesoKg: peso, sesso: profile?.sex, massaGrassa: stima.massaGrassa, tdee: stima.tdee });
  const tetto = stima.tdee + 700;

  const grezzo = targetAttuale + delta;
  const target = Math.round(Math.min(tetto, Math.max(pavimento, grezzo)) / 10) * 10;
  const saturato = Math.abs(target - grezzo) > 10;
  const deltaFinale = target - targetAttuale;

  if (deltaFinale === 0) {
    return { cambia: false, target: targetAttuale, delta: 0,
      motivo: "il piano sta funzionando: nessuna modifica necessaria" };
  }

  return {
    cambia: true,
    target,
    delta: deltaFinale,
    saturato,
    motivo: saturato
      ? `Il target si ferma a ${target} kcal: è il minimo di sicurezza per il tuo peso. Per andare più veloce conviene muoversi di più, non tagliare ancora.`
      : `Il dispendio stimato è ${stima.tdee} kcal: il target ${deltaFinale < 0 ? "scende" : "sale"} di ${Math.abs(deltaFinale)} kcal.`,
  };
}

// ─── Proiezione ───────────────────────────────────────────────────────────────

// Il dispendio segue la massa (~22 kcal/giorno per kg): una proiezione lineare
// che lo ignora promette cali che non arrivano mai.
export function proiezionePeso({ stima, kcalTarget, giorni = 30 }) {
  if (!stima?.pronto) return null;
  let peso = stima.pesoTrend;
  let e = stima.tdee;
  let fm = stima.massaGrassa;
  let bilancio = 0;

  for (let i = 1; i <= giorni; i++) {
    const rho = densitaEnergetica(fm, bilancio);
    const d = (kcalTarget - e) / rho;
    peso += d;
    fm = Math.max(3, fm + quotaGrasso(fm) * d);
    e += 22 * d;
    bilancio = 0.9 * bilancio + 0.1 * (kcalTarget - e);
  }

  // Incertezza della proiezione. Due sorgenti che NON si sommano allo stesso
  // modo, ed è l'errore che rende ridicole molte previsioni di peso:
  //
  //   - l'errore sulla stima del dispendio è un BIAS PERSISTENTE: se sbagliamo
  //     di 130 kcal al giorno, dopo 30 giorni l'errore accumulato è 130×30,
  //     non 130×√30. Cresce in modo lineare.
  //   - lo scostamento giornaliero dal target è invece rumore che si
  //     compensa: quello sì cresce con la radice dei giorni.
  //
  // Trattare il primo come rumore dava intervalli di ±0,2 kg a un mese, cioè
  // una precisione che nessuno possiede.
  const rhoMedio = densitaEnergetica(stima.massaGrassa, 0);
  const daBias = (stima.sd * giorni) / rhoMedio;
  const daAderenza = (200 * Math.sqrt(giorni)) / rhoMedio;   // ±200 kcal/giorno
  const sdPeso = Math.sqrt(daBias * daBias + daAderenza * daAderenza);

  return {
    peso: Math.round(peso * 10) / 10,
    min: Math.round((peso - 1.28 * sdPeso) * 10) / 10,
    max: Math.round((peso + 1.28 * sdPeso) * 10) / 10,
  };
}
