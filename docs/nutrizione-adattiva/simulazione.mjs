// ─── BANCO DI PROVA ───────────────────────────────────────────────────────────
//
//   node simulazione.mjs
//
// Nessuna dipendenza. Genera coorti sintetiche con TDEE noto per costruzione e
// confronta tre stimatori. È il "binario 1" della validazione descritta nel
// README §24: sui dati reali il TDEE non è osservabile, in simulazione sì.
//
// I numeri riportati nel README vengono da qui. Il seed è fisso: rieseguendolo
// si ottengono gli stessi valori, ed è la ragione per cui può fare da test di
// regressione dell'algoritmo.

// ─── generatore deterministico ────────────────────────────────────────────────

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussFactory(rnd) {
  return (mu = 0, sd = 1) => {
    const u = Math.max(rnd(), 1e-12), v = rnd();
    return mu + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
}

// ─── energetica condivisa ─────────────────────────────────────────────────────

const RHO_FAT = 7700, RHO_LEAN = 1800;
const forbesP = (fm) => Math.max(fm, 1) / (Math.max(fm, 1) + 10.4);

function rhoOf(fm, surplus) {
  let p = forbesP(fm);
  if (surplus) p = Math.max(0.30, p * 0.80);
  return Math.min(7700, Math.max(4000, p * RHO_FAT + (1 - p) * RHO_LEAN));
}

// algebra 3×3
const mul = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, a, k) => s + a * B[k][j], 0)));
const T = (A) => A[0].map((_, j) => A.map((r) => r[j]));
const add = (A, B) => A.map((r, i) => r.map((v, j) => v + B[i][j]));
const mv = (A, x) => A.map((r) => r.reduce((s, a, k) => s + a * x[k], 0));

// ─── SIMULATORE ───────────────────────────────────────────────────────────────
// Condizioni deliberatamente ostili: più sporche di quelle di un utente
// diligente, meno di quelle di un utente distratto.

const KAPPA_TRUE = 0.050;    // kcal per passo — verità
const KAPPA_PRIOR = 0.043;   // prior del filtro: sbagliato del 14% di proposito

function simulate(N = 180, seed = 7) {
  const rnd = mulberry32(seed), g = gaussFactory(rnd);
  let L = 85.0, FM = 17.0, G = 0, cumDef = 0;
  const days = [];
  const stepsBaseline = 9000;

  for (let t = 0; t < N; t++) {
    // gradino di attività al giorno 60: 9000 → 5400 passi
    const stepsTrue = Math.max(1500, (t >= 60 ? 5400 : 9000) + g(0, 1400));

    // adattamento metabolico che satura col deficit cumulato
    const adapt = 160 * (1 - Math.exp(-Math.max(cumDef, 0) / 45000));

    const Etrue = 2900
      + KAPPA_TRUE * (stepsTrue - stepsBaseline)
      - adapt
      - 22 * (85.0 - L)              // il dispendio segue la massa
      - (t >= 60 ? 70 : 0);          // calo NEAT NON spiegato dai passi

    // cambio di regime al giorno 90: da deficit a surplus
    const plan = t < 90 ? 2400 : 2750;
    const weekend = (t % 7 === 5 || t % 7 === 6) ? 260 : 0;
    const Itrue = Math.max(1200, plan + weekend + g(0, 220));
    const Irep = Itrue * 0.93 + g(0, 80);      // sotto-riporto sistematico del 7%

    const carbs = (0.45 * Itrue) / 4;
    cumDef += Math.max(0, Etrue - Itrue);

    // dinamica del tessuto: ρ dipende dalla direzione del bilancio
    const rho = rhoOf(FM, Itrue > Etrue);
    const dL = (Itrue - Etrue) / rho;
    const p = Math.max(0.30, forbesP(FM) * (Itrue > Etrue ? 0.8 : 1));
    L += dL;
    FM = Math.max(3, FM + p * dL);

    // compartimento fluidi: ritorno alla media guidato dai carboidrati
    G = 0.70 * G + 0.0015 * (carbs - 275) + g(0, 0.28);

    // osservazione della bilancia, con outlier unilaterali
    let y = L + G + g(0, 0.12);
    if (rnd() < 0.05) y += 0.6 + rnd() * 1.4;

    days.push({
      t,
      Etrue,
      EtrueApparent: Etrue * 0.93,   // ciò che il sistema PUÒ stimare (README §1)
      L, FM, G,
      intake: rnd() < 0.12 ? null : Irep,
      carbs: rnd() < 0.12 ? null : carbs,
      steps: rnd() < 0.08 ? null : Math.round(stepsTrue),
      weight: rnd() < 0.30 ? null : y,
    });
  }
  return days;
}

// ─── A: baseline EWMA + regressione a finestra mobile ─────────────────────────
// Il metodo classico: liscia il peso, poi ricava il TDEE dal bilancio su 28
// giorni. Non ha un posto dove mettere la covariata dei passi.

function baseline(days, { alpha = 0.12, W = 28 } = {}) {
  let trend = null;
  const hist = [], out = [];

  for (const d of days) {
    if (d.weight != null) {
      if (trend == null) trend = d.weight;
      else trend += alpha * Math.max(-0.9, Math.min(0.9, d.weight - trend));
    }
    hist.push({ trend, intake: d.intake });

    let E = null;
    if (hist.length > W && trend != null) {
      const win = hist.slice(-W);
      const ints = win.map((h) => h.intake).filter((v) => v != null);
      if (ints.length >= 10 && win[0].trend != null) {
        const meanI = ints.reduce((a, b) => a + b, 0) / ints.length;
        E = meanI - ((trend - win[0].trend) * rhoOf(17, false)) / W;
      }
    }
    out.push({ t: d.t, L: trend, E, sdE: null });
  }
  return out;
}

// ─── B/C: modello a stati [L, G, E] ───────────────────────────────────────────
// Implementazione di riferimento del README §4.

function stateSpace(days, cfg = {}) {
  const {
    phi = 0.70, sdL = 0.05, sdG = 0.20, sdE = 9, sdY = 0.13,
    huberC = 2.5, rejectC = 6, bfInit = 0.20,
    E0 = 2837, sdE0 = 260, betaCarb = 0.0015,
    cusumK = 0.30, cusumH = 3.0, boost = 30, boostDays = 7,
    kappa = KAPPA_PRIOR, useSteps = true,
  } = cfg;

  let x = [days.find((d) => d.weight != null).weight, 0, E0];
  let P = [[0.25, 0, 0], [0, 0.25, 0], [0, 0, sdE0 ** 2]];
  let fm = x[0] * bfInit, carbMean = 275, intakeEwma = 2400, balEwma = 0;
  let sPos = 0, sNeg = 0, boostLeft = 0;
  let stepsRef = null, stepsSeen = [], stepsEwma = null;
  const out = [];

  for (const d of days) {
    // ρ dipende dalla direzione del bilancio, con transizione continua
    const wSurplus = 1 / (1 + Math.exp(-balEwma / 150));
    const rho = rhoOf(fm, false) * (1 - wSurplus) + rhoOf(fm, true) * wSurplus;

    const imputed = d.intake == null;
    const I = imputed ? intakeEwma : d.intake;
    if (!imputed) intakeEwma = 0.85 * intakeEwma + 0.15 * d.intake;

    const carbs = d.carbs ?? carbMean;
    const carbPrev = carbMean;
    carbMean = 0.97 * carbMean + 0.03 * carbs;

    // riferimento passi congelato dopo 14 giorni: se seguisse i passi correnti,
    // la covariata si annullerebbe proprio quando serve
    if (d.steps != null) {
      stepsSeen.push(d.steps);
      stepsEwma = stepsEwma == null ? d.steps : 0.8 * stepsEwma + 0.2 * d.steps;
    }
    if (stepsRef == null && stepsSeen.length >= 14) {
      stepsRef = stepsSeen.reduce((a, b) => a + b, 0) / stepsSeen.length;
    }
    const dev = (useSteps && stepsRef != null && d.steps != null)
      ? kappa * (d.steps - stepsRef) : 0;

    // ── predizione ────────────────────────────────────────────────────────────
    const Lprev = x[0];
    const F = [[1, 0, -1 / rho], [0, phi, 0], [0, 0, 1]];
    const u = [(I - dev) / rho, betaCarb * (carbs - carbPrev), 0];

    // l'incertezza sull'ingresso va in Q, non ignorata
    const qL = sdL ** 2
      + (imputed ? (350 / rho) ** 2 : 0)
      + ((useSteps && d.steps == null) ? (120 / rho) ** 2 : 0);
    let qE = imputed ? (sdE * 0.3) ** 2 : sdE ** 2;
    if (boostLeft > 0) { qE *= boost; boostLeft--; }

    x = mv(F, x).map((v, i) => v + u[i]);
    P = add(mul(mul(F, P), T(F)), [[qL, 0, 0], [0, sdG ** 2, 0], [0, 0, qE]]);

    // ── correzione robusta ────────────────────────────────────────────────────
    if (d.weight != null) {
      const H = [1, 1, 0];
      const nu = d.weight - (x[0] + x[1]);
      const HP = H.map((_, j) => H.reduce((s, h, k) => s + h * P[k][j], 0));
      const base = HP.reduce((s, v, j) => s + v * H[j], 0);
      const z = nu / Math.sqrt(base + sdY ** 2);

      if (Math.abs(z) <= rejectC) {
        let Reff = sdY ** 2;
        if (Math.abs(z) > huberC) Reff *= (Math.abs(z) / huberC) ** 2;
        const S = base + Reff;
        const PHt = [0, 1, 2].map((i) => H.reduce((s, h, k) => s + P[i][k] * h, 0));
        const K = PHt.map((v) => v / S);
        x = x.map((v, i) => v + K[i] * nu);
        P = P.map((r, i) => r.map((v, j) => v - K[i] * HP[j]));

        // CUSUM: guarda la persistenza del segno, non l'ampiezza
        const zc = Math.max(-3, Math.min(3, z));
        sPos = Math.max(0, sPos + zc - cusumK);
        sNeg = Math.max(0, sNeg - zc - cusumK);
        if (sPos > cusumH || sNeg > cusumH) { boostLeft = boostDays; sPos = 0; sNeg = 0; }
      }
      // |z| > rejectC: errore grossolano, si registra e non si applica
    }

    // la massa grassa segue la partizione di Forbes, non una percentuale fissa
    const dL = x[0] - Lprev;
    const pFat = Math.max(0.25, Math.min(0.95, forbesP(fm) * (wSurplus > 0.5 ? 0.8 : 1)));
    fm = Math.max(3, fm + pFat * dL);
    balEwma = 0.90 * balEwma + 0.10 * (I - dev - x[2]);

    const devNow = (useSteps && stepsRef != null && stepsEwma != null)
      ? kappa * (stepsEwma - stepsRef) : 0;
    out.push({ t: d.t, L: x[0], G: x[1], E: x[2] + devNow, sdE: Math.sqrt(P[2][2]) });
  }
  return out;
}

// ─── controller settimanale ───────────────────────────────────────────────────

function controller(est, days, { deadband = 60, slew = 200 } = {}) {
  let target = 2400;
  const ch = [];

  for (let t = 7; t < days.length; t += 7) {
    const e = est[t];
    if (e?.E == null) continue;
    const conf = e.sdE ? Math.max(0, Math.min(1, 1 - (e.sdE - 40) / 210)) : 0.7;
    const goal = t < 90 ? -0.45 : 0.20;                    // kg/settimana
    const raw = e.E + (goal * rhoOf(17, goal > 0)) / 7 - target;

    let d = raw * (0.3 + 0.7 * conf);                      // contrazione
    if (Math.abs(d) < Math.max(deadband, 0.025 * target)) d = 0;   // zona morta
    d = Math.max(-slew, Math.min(slew, d));                // limite di pendenza
    target = Math.max(1500, target + d);
    ch.push(d);
  }

  const nz = ch.filter((v) => v !== 0);
  let flips = 0;
  for (let i = 1; i < nz.length; i++) if (Math.sign(nz[i]) !== Math.sign(nz[i - 1])) flips++;
  return {
    meanAbs: ch.reduce((a, b) => a + Math.abs(b), 0) / ch.length,
    still: ch.filter((v) => v === 0).length / ch.length,
    flips: nz.length > 1 ? flips / (nz.length - 1) : 0,
    maxAbs: Math.max(...ch.map(Math.abs)),
  };
}

// ─── metriche ─────────────────────────────────────────────────────────────────

function stats(est, days, from = 28) {
  let n = 0, mae = 0, mape = 0, bias = 0, maeL = 0, cover = 0, nc = 0;
  for (let t = from; t < days.length; t++) {
    const E = est[t]?.E;
    if (E == null) continue;
    const truth = days[t].EtrueApparent;
    mae += Math.abs(E - truth);
    mape += Math.abs(E - truth) / truth;
    bias += E - truth;
    if (est[t].L != null) maeL += Math.abs(est[t].L - days[t].L);
    if (est[t].sdE != null) { if (Math.abs(E - truth) <= 1.96 * est[t].sdE) cover++; nc++; }
    n++;
  }
  return {
    mae: mae / n, mape: 100 * mape / n, bias: bias / n,
    trend: maeL / n, cover: nc ? 100 * cover / nc : null,
  };
}

// ─── esecuzione ───────────────────────────────────────────────────────────────

const seeds = Array.from({ length: 30 }, (_, i) => i + 1);
const cohorts = seeds.map((s) => simulate(180, s));
const avg = (a, k) => a.reduce((x, y) => x + (y[k] ?? 0), 0) / a.length;

const wins = [[7, 28], [28, 56], [56, 90], [90, 180]];
function win(est, days, a, b) {
  let n = 0, m = 0, bi = 0;
  for (let t = a; t < Math.min(b, days.length); t++) {
    const E = est[t]?.E;
    if (E == null) continue;
    m += Math.abs(E - days[t].EtrueApparent);
    bi += E - days[t].EtrueApparent;
    n++;
  }
  return n ? { n, mae: m / n, bias: bi / n } : { n: 0 };
}

function row(label, mk) {
  const cells = wins.map(([a, b]) => {
    const ms = cohorts.map((d) => win(mk(d), d, a, b)).filter((m) => m.n > 0);
    if (!ms.length) return '—';
    const mae = ms.reduce((s, m) => s + m.mae, 0) / ms.length;
    const bias = ms.reduce((s, m) => s + m.bias, 0) / ms.length;
    return `${mae.toFixed(0).padStart(4)}/${bias.toFixed(0).padStart(5)}`;
  });
  const g = cohorts.map((d) => stats(mk(d), d));
  console.log(label.padEnd(34) + cells.map((c) => c.padStart(12)).join('') +
    `  | ${avg(g, 'mae').toFixed(0).padStart(4)}  ${avg(g, 'mape').toFixed(2)}%  ${avg(g, 'trend').toFixed(3)}kg`);
}

console.log('30 coorti x 180 giorni — 30% pesate mancanti, 12% intake, 8% passi, 5% outlier, sotto-riporto 7%');
console.log('celle: MAE/bias in kcal sul TDEE apparente\n');
console.log(''.padEnd(34) + ['g.7-27', 'g.28-55', 'g.56-89', 'g.90-179'].map((s) => s.padStart(12)).join('') + '  |  MAE  MAPE  trend');
row('A. EWMA + finestra 28g', (d) => baseline(d));
row('B. modello a stati (no passi)', (d) => stateSpace(d, { useSteps: false }));
row('C. modello a stati + passi', (d) => stateSpace(d));
row('C senza CUSUM', (d) => stateSpace(d, { cusumH: 1e9 }));
row('C senza update robusto', (d) => stateSpace(d, { huberC: 1e9, rejectC: 1e9 }));
row('C senza compartimento G', (d) => stateSpace(d, { sdG: 0.001, betaCarb: 0 }));

// tempo di risposta al gradino di attività
function stepResponse(mk) {
  const out = [];
  for (const d of cohorts) {
    const e = mk(d);
    const pre = [];
    for (let t = 45; t < 60; t++) if (e[t]?.E != null) pre.push(e[t].E - d[t].EtrueApparent);
    const base = pre.reduce((a, b) => a + b, 0) / pre.length;
    const gap = e[60].E - d[60].EtrueApparent - base;
    for (let t = 60; t < 180; t++) {
      if (e[t]?.E == null) continue;
      if (Math.abs(e[t].E - d[t].EtrueApparent - base) < 0.37 * Math.abs(gap)) {
        out.push(t - 60);
        break;
      }
    }
  }
  return out.length ? out.reduce((a, b) => a + b, 0) / out.length : NaN;
}

console.log('\ntempo di risposta al calo di attivita del g.60 (63% del gap recuperato):');
console.log(`  A. EWMA + finestra    ${stepResponse((d) => baseline(d)).toFixed(1)} giorni`);
console.log(`  B. stati senza passi  ${stepResponse((d) => stateSpace(d, { useSteps: false })).toFixed(1)} giorni`);
console.log(`  C. stati + passi      ${stepResponse((d) => stateSpace(d)).toFixed(1)} giorni`);

const gc = cohorts.map((d) => stats(stateSpace(d), d));
console.log(`\ncopertura dell'intervallo al 95% dichiarato dal modello C: ${avg(gc, 'cover').toFixed(1)}%`);
console.log('(atteso 95% se ben calibrato — il filtro e leggermente troppo sicuro di se, README §9)');

const ctlC = cohorts.map((d) => controller(stateSpace(d), d));
const ctlA = cohorts.map((d) => controller(baseline(d), d));
console.log('\nstabilita del controller:');
console.log(`  su C: |Δ| medio ${avg(ctlC, 'meanAbs').toFixed(0)} kcal/sett, max ${avg(ctlC, 'maxAbs').toFixed(0)}, settimane ferme ${(100 * avg(ctlC, 'still')).toFixed(0)}%, inversioni ${(100 * avg(ctlC, 'flips')).toFixed(0)}%`);
console.log(`  su A: |Δ| medio ${avg(ctlA, 'meanAbs').toFixed(0)} kcal/sett, max ${avg(ctlA, 'maxAbs').toFixed(0)}, settimane ferme ${(100 * avg(ctlA, 'still')).toFixed(0)}%, inversioni ${(100 * avg(ctlA, 'flips')).toFixed(0)}%`);
