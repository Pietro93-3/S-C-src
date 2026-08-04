// ─── INFRASTRUCTURE / ESTIMATOR ───────────────────────────────────────────────
// Implementazione della porta TdeeEstimator con un modello a stati a tre
// componenti [L, G, E]. È l'unico file che conosce il filtro di Kalman: il
// dominio e i casi d'uso vedono solo l'interfaccia.
//
// Riferimento matematico: README §4.

import {
  DailyFrame, EnergyDensity, EstimatorState, Kcal, Kilograms, PriorEstimate,
  Projection, StepResult, TdeeEstimator, UserProfile,
} from './domain';

// ─── algebra minima 3×3 ───────────────────────────────────────────────────────
type Mat3 = number[][];
type Vec3 = [number, number, number];

const matMul = (A: Mat3, B: Mat3): Mat3 =>
  A.map((row) => B[0].map((_, j) => row.reduce((s, a, k) => s + a * B[k][j], 0)));
const transpose = (A: Mat3): Mat3 => A[0].map((_, j) => A.map((r) => r[j]));
const matAdd = (A: Mat3, B: Mat3): Mat3 => A.map((r, i) => r.map((v, j) => v + B[i][j]));
const matVec = (A: Mat3, x: Vec3): Vec3 =>
  A.map((r) => r.reduce((s, a, k) => s + a * x[k], 0)) as Vec3;

/**
 * Risimmetrizza la covarianza. Non è pedanteria: gli update di Kalman in
 * aritmetica a precisione finita perdono la simmetria dopo qualche migliaio di
 * iterazioni, e il guasto si manifesta dopo mesi, in produzione, su un utente
 * solo (README §21).
 */
const symmetrize = (P: Mat3): Mat3 =>
  P.map((r, i) => r.map((v, j) => (v + P[j][i]) / 2));

// ─── parametri ────────────────────────────────────────────────────────────────

export interface FilterTuning {
  /** ritorno alla media del compartimento fluidi: 0,70 ≈ emivita 2 giorni */
  phi: number;
  /** incertezza sul bilancio, assorbe l'errore di riporto delle calorie */
  sdL: number;
  /** ampiezza delle escursioni idriche non spiegate */
  sdG: number;
  /** deriva del metabolismo: 9 kcal/giorno ⇒ ~49 kcal al mese */
  sdE: number;
  /** rumore di misura della bilancia */
  sdY: number;
  /** soglia di downweighting stile Huber */
  huberC: number;
  /** soglia di rifiuto: alta di proposito, un cambio vero non va scartato */
  rejectC: number;
  cusumK: number;
  cusumH: number;
  boostFactor: number;
  boostDays: number;
}

export const DEFAULT_TUNING: FilterTuning = {
  phi: 0.70, sdL: 0.05, sdG: 0.20, sdE: 9, sdY: 0.13,
  huberC: 2.5, rejectC: 6,
  cusumK: 0.30, cusumH: 3.0, boostFactor: 30, boostDays: 7,
};

interface KalmanState extends EstimatorState {
  schemaVersion: number;
  asOfDate: string;
  x: Vec3;                 // [L, G, E]
  P: Mat3;
  fatMassKg: number;
  cusumPos: number;
  cusumNeg: number;
  boostDaysLeft: number;
  stepsRef: number | null;
  stepsSeen: number;
  stepsSum: number;
  stepsEwma: number | null;
  kappaKcalPerStep: number;    // appreso (§12.2)
  betaCarbKgPerG: number;      // appreso (§12.1)
  balanceEwma: number;
  intakeEwma: number;
  carbEwma: number;
  innovations: number[];       // ultimi 30 z, per MAD e confidenza
}

export class StateSpaceTdeeEstimator implements TdeeEstimator {
  readonly id = 'state_space_v1';
  readonly version = 'kf-3s-1.2.0';

  constructor(private readonly tuning: FilterTuning = DEFAULT_TUNING) {}

  initialize(profile: UserProfile, prior: PriorEstimate): KalmanState {
    return {
      schemaVersion: 1,
      asOfDate: '',
      x: [prior.weightKg, 0, prior.tdee],
      // la varianza iniziale su E è il prior della formula predittiva: il
      // passaggio a "data-driven" è la sua contrazione, non una soglia (§1)
      P: [[0.25, 0, 0], [0, 0.25, 0], [0, 0, prior.tdeeStdDev ** 2]],
      fatMassKg: prior.fatMassKg,
      cusumPos: 0, cusumNeg: 0, boostDaysLeft: 0,
      stepsRef: null, stepsSeen: 0, stepsSum: 0, stepsEwma: null,
      kappaKcalPerStep: 0.00055 * prior.weightKg,
      betaCarbKgPerG: 0.0015,
      balanceEwma: 0,
      intakeEwma: prior.tdee,
      carbEwma: 250,
      innovations: [],
    };
  }

  step(prev: EstimatorState, frame: DailyFrame): StepResult {
    const t = this.tuning;
    const s = { ...(prev as KalmanState) };
    s.x = [...s.x] as Vec3;
    s.P = s.P.map((r) => [...r]);
    s.innovations = [...s.innovations];

    // ── ingressi ──────────────────────────────────────────────────────────────
    const intakeImputed = frame.intakeKcal === null;
    const intake = intakeImputed ? s.intakeEwma : frame.intakeKcal!;
    if (!intakeImputed) s.intakeEwma = 0.85 * s.intakeEwma + 0.15 * intake;

    const carbs = frame.carbG ?? s.carbEwma;
    const carbPrev = s.carbEwma;
    s.carbEwma = 0.97 * s.carbEwma + 0.03 * carbs;

    // riferimento passi: media dei primi 14 giorni, poi congelato. Se seguisse
    // i passi correnti, la covariata si annullerebbe proprio quando serve.
    if (frame.steps !== null) {
      s.stepsSeen += 1;
      s.stepsSum += frame.steps;
      s.stepsEwma = s.stepsEwma === null ? frame.steps : 0.8 * s.stepsEwma + 0.2 * frame.steps;
      if (s.stepsRef === null && s.stepsSeen >= 14) s.stepsRef = s.stepsSum / s.stepsSeen;
    }
    const activityDev =
      s.stepsRef !== null && frame.steps !== null
        ? s.kappaKcalPerStep * (frame.steps - s.stepsRef)
        : 0;

    // ── densità energetica, dipendente dalla direzione del bilancio ───────────
    const rho = EnergyDensity.of(s.fatMassKg, s.balanceEwma);

    // ── predizione ────────────────────────────────────────────────────────────
    const F: Mat3 = [[1, 0, -1 / rho], [0, t.phi, 0], [0, 0, 1]];
    const u: Vec3 = [
      (intake - activityDev) / rho,
      s.betaCarbKgPerG * (carbs - carbPrev),
      0,
    ];

    // l'incertezza sull'ingresso va in Q: le calorie riportate hanno un errore
    // di 150-250 kcal/giorno, e ignorarlo produce un filtro troppo sicuro di sé
    let qL = t.sdL ** 2;
    if (intakeImputed) qL += (350 / rho) ** 2;
    if (frame.steps === null && s.stepsRef !== null) qL += (120 / rho) ** 2;

    let qE = intakeImputed ? (t.sdE * 0.3) ** 2 : t.sdE ** 2;
    if (s.boostDaysLeft > 0) {
      qE *= t.boostFactor;
      s.boostDaysLeft -= 1;
    }

    const Lprev = s.x[0];
    s.x = matVec(F, s.x);
    s.x = [s.x[0] + u[0], s.x[1] + u[1], s.x[2] + u[2]];
    s.P = symmetrize(matAdd(matMul(matMul(F, s.P), transpose(F)),
      [[qL, 0, 0], [0, t.sdG ** 2, 0], [0, 0, qE]]));

    // ── correzione robusta ────────────────────────────────────────────────────
    let z: number | null = null;
    let rejected = false;
    let changeDetected = false;

    if (frame.weightKg !== null) {
      const nu = frame.weightKg - (s.x[0] + s.x[1]);
      const HP = [0, 1, 2].map((j) => s.P[0][j] + s.P[1][j]);
      const base = HP[0] + HP[1];
      z = nu / Math.sqrt(base + t.sdY ** 2);

      if (Math.abs(z) > t.rejectC) {
        rejected = true;              // errore grossolano: si registra, non si applica
      } else {
        // downweighting invece di clipping del valore: evita il bias
        // sistematico quando gli outlier sono unilaterali, e nel peso lo sono
        let rEff = t.sdY ** 2;
        if (Math.abs(z) > t.huberC) rEff *= (Math.abs(z) / t.huberC) ** 2;
        const S = base + rEff;
        const PHt: Vec3 = [s.P[0][0] + s.P[0][1], s.P[1][0] + s.P[1][1], s.P[2][0] + s.P[2][1]];
        const K: Vec3 = [PHt[0] / S, PHt[1] / S, PHt[2] / S];

        s.x = [s.x[0] + K[0] * nu, s.x[1] + K[1] * nu, s.x[2] + K[2] * nu];
        s.P = symmetrize(s.P.map((r, i) => r.map((v, j) => v - K[i] * HP[j])));

        changeDetected = this.updateCusum(s, Math.max(-3, Math.min(3, z)));
        s.innovations.push(z);
        if (s.innovations.length > 30) s.innovations.shift();
      }
    }

    // ── propagazione della massa grassa ───────────────────────────────────────
    // seguire la partizione di Forbes invece di assumere una percentuale fissa:
    // altrimenti ρ deriva proprio mentre il peso cambia (§4.3)
    const dL = s.x[0] - Lprev;
    const inSurplus = s.balanceEwma > 0;
    const pFat = Math.max(0.25, Math.min(0.95,
      EnergyDensity.forbesFatFraction(s.fatMassKg) * (inSurplus ? 0.8 : 1)));
    s.fatMassKg = Math.max(3, s.fatMassKg + pFat * dL);
    s.balanceEwma = 0.90 * s.balanceEwma + 0.10 * (intake - activityDev - s.x[2]);
    s.asOfDate = frame.date;

    this.assertHealthy(s);

    const currentActivityDev =
      s.stepsRef !== null && s.stepsEwma !== null
        ? s.kappaKcalPerStep * (s.stepsEwma - s.stepsRef)
        : 0;

    return {
      state: s,
      estimate: {
        date: frame.date,
        tdee: Kcal.of(s.x[2] + currentActivityDev),
        tdeeStdDev: Math.sqrt(s.P[2][2]),
        trendWeight: Kilograms.of(s.x[0]),
        fluidOffsetKg: s.x[1],
        fatMassKg: s.fatMassKg,
      },
      innovationZ: z,
      outlierRejected: rejected,
      changeDetected,
    };
  }

  /**
   * CUSUM bilaterale: guarda la *persistenza del segno* delle innovazioni, non
   * la loro ampiezza. È ciò che distingue un outlier (grande, isolato) da un
   * cambiamento vero che inizia (piccolo, ripetuto) — README §6.
   */
  private updateCusum(s: KalmanState, z: number): boolean {
    const t = this.tuning;
    s.cusumPos = Math.max(0, s.cusumPos + z - t.cusumK);
    s.cusumNeg = Math.max(0, s.cusumNeg - z - t.cusumK);
    if (s.cusumPos > t.cusumH || s.cusumNeg > t.cusumH) {
      s.boostDaysLeft = t.boostDays;
      s.cusumPos = 0;
      s.cusumNeg = 0;
      return true;
    }
    return false;
  }

  /** Saturazioni fisiologiche: se scattano, lo stato è corrotto (§21). */
  private assertHealthy(s: KalmanState): void {
    if (!Number.isFinite(s.x[0]) || !Number.isFinite(s.x[2])) {
      throw new Error('stato del filtro non finito');
    }
    s.x[2] = Math.max(800, Math.min(8000, s.x[2]));
    s.x[1] = Math.max(-5, Math.min(5, s.x[1]));
    for (let i = 0; i < 3; i++) if (s.P[i][i] < 0) s.P[i][i] = 1e-6;
  }

  project(state: EstimatorState, plannedKcal: Kcal, days: number): Projection {
    const s = state as KalmanState;
    let w = s.x[0];
    let e = s.x[2];
    let fm = s.fatMassKg;
    let balance = s.balanceEwma;
    const path: number[] = [];

    for (let i = 1; i <= days; i++) {
      const rho = EnergyDensity.of(fm, balance);
      const dW = (plannedKcal.value - e) / rho;
      w += dW;
      fm = Math.max(3, fm + EnergyDensity.forbesFatFraction(fm) * dW);
      // il dispendio segue la massa: ~22 kcal/giorno per kg
      e += 22 * dW;
      // adattamento atteso in deficit prolungato: satura all'8% con τ ≈ 60 giorni
      if (plannedKcal.value < e) e -= (0.08 * e) * (1 / 60) * Math.exp(-i / 60);
      balance = 0.9 * balance + 0.1 * (plannedKcal.value - e);
      path.push(w);
    }

    // l'incertezza sul peso futuro cresce con √giorni attraverso quella su E
    const sdW = (Math.sqrt(days) * Math.sqrt(s.P[2][2])) / 5500;
    return {
      weightKg: w,
      intervalKg: [w - 1.28 * sdW, w + 1.28 * sdW],   // 80%
      path,
    };
  }

  /** MAD delle innovazioni: alimenta il punteggio di confidenza (§9). */
  static innovationMad(state: EstimatorState): number {
    const zs = (state as KalmanState).innovations;
    if (zs.length < 5) return 0;
    const sorted = [...zs].sort((a, b) => a - b);
    const med = sorted[Math.floor(sorted.length / 2)];
    const dev = zs.map((v) => Math.abs(v - med)).sort((a, b) => a - b);
    return 1.4826 * dev[Math.floor(dev.length / 2)];
  }
}

// ─── Registro: sostituire il motore senza toccare i casi d'uso ────────────────

export class EstimatorRegistry {
  private readonly estimators = new Map<string, TdeeEstimator>();

  register(e: TdeeEstimator): this {
    this.estimators.set(e.id, e);
    return this;
  }

  resolve(id: string): TdeeEstimator {
    const e = this.estimators.get(id);
    if (!e) throw new Error(`stimatore sconosciuto: ${id}`);
    return e;
  }
}

// ─── Punto di innesto per il machine learning ─────────────────────────────────
//
// Il modello a stati resta il motore; il modello ML predice il *residuo* che la
// fisica non spiega (sonno, ciclo, stagionalità). La saturazione a ±150 kcal
// non è negoziabile: garantisce che un modello mal addestrato possa degradare
// la stima, non renderla pericolosa (README §23.4).

export interface ResidualModel {
  predict(features: Record<string, number>): number;
}

export class HybridMlTdeeEstimator implements TdeeEstimator {
  readonly id = 'hybrid_ml_v1';
  readonly version = 'kf-3s+residual-0.1.0';
  private static readonly MAX_CORRECTION = 150;

  constructor(
    private readonly base: StateSpaceTdeeEstimator,
    private readonly residual: ResidualModel,
  ) {}

  initialize(profile: UserProfile, prior: PriorEstimate): EstimatorState {
    return this.base.initialize(profile, prior);
  }

  step(state: EstimatorState, frame: DailyFrame): StepResult {
    const r = this.base.step(state, frame);
    const correction = Math.max(
      -HybridMlTdeeEstimator.MAX_CORRECTION,
      Math.min(HybridMlTdeeEstimator.MAX_CORRECTION, this.residual.predict({
        sleepMinutes: frame.sleepMinutes ?? 0,
        trainingLoad: frame.trainingLoad,
        steps: frame.steps ?? 0,
        dayOfWeek: new Date(frame.date + 'T00:00:00').getDay(),
      })),
    );
    return {
      ...r,
      estimate: { ...r.estimate, tdee: r.estimate.tdee.plus(correction) },
    };
  }

  project(state: EstimatorState, plannedKcal: Kcal, days: number): Projection {
    return this.base.project(state, plannedKcal, days);
  }
}
