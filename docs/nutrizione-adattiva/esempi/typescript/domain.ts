// ─── DOMAIN ───────────────────────────────────────────────────────────────────
// Nessuna dipendenza: né framework, né I/O, né data/ora di sistema.
// È lo strato che contiene le regole di sicurezza, e deve restare valido
// qualunque motore di stima venga collegato.

// ─── Value Object ─────────────────────────────────────────────────────────────

export class Kcal {
  private constructor(readonly value: number) {}
  static of(v: number): Kcal {
    if (!Number.isFinite(v) || v < 0 || v > 15000) throw new DomainError(`kcal fuori scala: ${v}`);
    return new Kcal(Math.round(v));
  }
  plus(d: number): Kcal { return Kcal.of(this.value + d); }
  clamp(min: number, max: number): Kcal { return Kcal.of(Math.min(max, Math.max(min, this.value))); }
}

export class Kilograms {
  private constructor(readonly value: number) {}
  static of(v: number): Kilograms {
    if (!Number.isFinite(v) || v < 25 || v > 400) throw new DomainError(`peso fuori scala: ${v}`);
    return new Kilograms(Math.round(v * 100) / 100);
  }
}

/** 0–100. Non è una probabilità: è un punteggio composito calibrato (§9). */
export class Confidence {
  private constructor(readonly value: number) {}
  static of(v: number): Confidence {
    return new Confidence(Math.max(0, Math.min(100, Math.round(v))));
  }
  get fraction(): number { return this.value / 100; }
  /** Fattore di contrazione del controller: mai zero, mai pieno. */
  get shrinkFactor(): number { return 0.30 + 0.70 * this.fraction; }
}

export interface MacroSplit {
  readonly proteinG: number;
  readonly fatG: number;
  readonly carbG: number;
}

export type Regime = 'cut' | 'bulk' | 'maintenance' | 'recomp' | 'activity_up' | 'activity_down';
export type Sex = 'M' | 'F';

export class DomainError extends Error {}

// ─── Entity ───────────────────────────────────────────────────────────────────

export interface UserProfile {
  readonly userId: string;
  readonly sex: Sex;
  readonly ageYears: number;
  readonly heightCm: number;
  readonly timezone: string;
  readonly experience: 'novice' | 'intermediate' | 'advanced';
  readonly medicalFlags: readonly string[];
}

export interface Goal {
  readonly kind: 'cut' | 'bulk' | 'maintain' | 'recomp';
  /** Percentuale del peso corporeo a settimana. Negativa in deficit. */
  readonly targetRatePctPerWeek: number;
  readonly minCalories?: number;
}

export interface DailyFrame {
  readonly date: string;              // 'YYYY-MM-DD' locale — mai toISOString()
  readonly dayIndex: number;
  readonly weightKg: number | null;
  readonly intakeKcal: number | null;
  readonly proteinG: number | null;
  readonly carbG: number | null;
  readonly fatG: number | null;
  readonly sodiumMg: number | null;
  readonly steps: number | null;
  readonly trainingLoad: number;      // 0 nei giorni di riposo, mai null
  readonly sleepMinutes: number | null;
}

export interface TdeeEstimate {
  readonly date: string;
  readonly tdee: Kcal;
  readonly tdeeStdDev: number;
  readonly trendWeight: Kilograms;
  readonly fluidOffsetKg: number;
  readonly fatMassKg: number;
  readonly confidence: Confidence;
}

export interface NutritionTarget {
  readonly effectiveFrom: string;
  readonly calories: Kcal;
  readonly macros: MacroSplit;
  readonly deltaKcal: number;
  readonly reason: string;            // mostrato all'utente: mai vuoto
  readonly confidence: Confidence;
}

// ─── Domain Service: densità energetica del tessuto ───────────────────────────

export const RHO_FAT = 7700;
export const RHO_LEAN = 1800;

export class EnergyDensity {
  /** Partizione di Forbes: quota di grasso nella variazione di massa. */
  static forbesFatFraction(fatMassKg: number): number {
    return Math.max(fatMassKg, 1) / (Math.max(fatMassKg, 1) + 10.4);
  }

  /**
   * kcal per kg di variazione di peso.
   * Dipende dalla direzione del bilancio: in surplus con allenamento contro
   * resistenza si deposita più massa magra, quindi ρ scende. La transizione è
   * continua per non creare discontinuità al cambio di segno (§4.3).
   */
  static of(fatMassKg: number, smoothedBalanceKcal: number): number {
    const wSurplus = 1 / (1 + Math.exp(-smoothedBalanceKcal / 150));
    const p = EnergyDensity.forbesFatFraction(fatMassKg);
    const pSurplus = Math.max(0.30, p * 0.80);
    const rhoDeficit = p * RHO_FAT + (1 - p) * RHO_LEAN;
    const rhoSurplus = pSurplus * RHO_FAT + (1 - pSurplus) * RHO_LEAN;
    const rho = (1 - wSurplus) * rhoDeficit + wSurplus * rhoSurplus;
    return Math.min(7700, Math.max(4000, rho));
  }
}

// ─── Domain Service: metabolismo di riferimento ───────────────────────────────

export class BasalMetabolism {
  /** Katch-McArdle — preferita quando la massa magra è nota. */
  static katchMcArdle(leanMassKg: number): number {
    return 370 + 21.6 * leanMassKg;
  }

  /** Mifflin-St Jeor — fallback senza composizione corporea. */
  static mifflinStJeor(p: { weightKg: number; heightCm: number; ageYears: number; sex: Sex }): number {
    const base = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.ageYears;
    return p.sex === 'F' ? base - 161 : base + 5;
  }

  /** Effetto termico degli alimenti, pesato per macronutriente. */
  static thermicEffect(m: MacroSplit): number {
    return 0.25 * (m.proteinG * 4) + 0.08 * (m.carbG * 4) + 0.02 * (m.fatG * 9);
  }
}

// ─── Domain Service: pavimenti di sicurezza ───────────────────────────────────
// Queste regole valgono qualunque cosa produca lo stimatore, incluso uno
// stimatore sperimentale in shadow mode. Vivono qui e in nessun altro posto.

export class SafetyFloor {
  static readonly KCAL_PER_KG: Record<Sex, number> = { M: 25, F: 22 };
  static readonly MIN_FAT_G_PER_KG = 0.5;

  static calories(profile: UserProfile, weightKg: number, bmr: number, goal: Goal): number {
    const byWeight = SafetyFloor.KCAL_PER_KG[profile.sex] * weightKg;
    const byBmr = bmr * 1.10;
    const floor = Math.max(byWeight, byBmr);
    return goal.minCalories ? Math.max(floor, goal.minCalories) : floor;
  }

  static ceiling(tdee: number): number {
    return tdee + 700;    // oltre, il surplus è quasi tutto grasso
  }

  /** Condizioni in cui il sistema non deve adattare nulla. */
  static adaptationDisabled(profile: UserProfile): boolean {
    return profile.medicalFlags.some((f) => f === 'pregnancy' || f === 'breastfeeding');
  }
}

// ─── Domain Service: distribuzione dei macronutrienti ─────────────────────────

export class MacroDistributor {
  /**
   * Ordine: proteine, poi grassi, i carboidrati prendono il resto.
   *
   * `previous` non è un dettaglio: quando le calorie cambiano, proteine e
   * grassi restano fissi in grammi e il delta va tutto sui carboidrati. È ciò
   * che rende il piano riconoscibile da una settimana all'altra (§11).
   */
  static distribute(args: {
    calories: Kcal;
    weightKg: number;
    leanMassKg: number | null;
    goal: Goal;
    previous?: MacroSplit;
  }): MacroSplit {
    const { calories, weightKg, leanMassKg, goal, previous } = args;
    const kcal = calories.value;
    const ref = leanMassKg ?? weightKg * 0.80;

    const proteinPerKg = goal.kind === 'cut' ? 2.4 : goal.kind === 'bulk' ? 1.9 : 2.1;
    let proteinG = Math.round(ref * proteinPerKg);
    let fatG = Math.round(Math.max(0.6 * weightKg, (0.20 * kcal) / 9));

    if (previous) {
      // riuso i valori precedenti se restano dentro i vincoli: piano stabile
      const pOk = Math.abs(previous.proteinG - proteinG) < 0.25 * proteinG;
      const fOk = previous.fatG * 9 >= 0.15 * kcal && previous.fatG >= MacroDistributor.minFat(weightKg);
      if (pOk) proteinG = previous.proteinG;
      if (fOk) fatG = previous.fatG;
    }

    // saturazioni: le proteine non superano il 40% delle kcal, i grassi il 40%
    proteinG = Math.min(proteinG, Math.floor((0.40 * kcal) / 4));
    fatG = Math.min(fatG, Math.floor((0.40 * kcal) / 9));
    fatG = Math.max(fatG, MacroDistributor.minFat(weightKg));

    let carbG = Math.round((kcal - proteinG * 4 - fatG * 9) / 4);

    // se i carboidrati sono troppo bassi si scende sui grassi verso il pavimento
    const carbFloor = Math.round(1.5 * weightKg);
    if (carbG < carbFloor) {
      const deficitKcal = (carbFloor - carbG) * 4;
      const fatReducible = Math.max(0, fatG - MacroDistributor.minFat(weightKg));
      const fatCut = Math.min(fatReducible, Math.floor(deficitKcal / 9));
      fatG -= fatCut;
      carbG = Math.round((kcal - proteinG * 4 - fatG * 9) / 4);
    }

    return { proteinG, fatG, carbG: Math.max(0, carbG) };
  }

  private static minFat(weightKg: number): number {
    return Math.round(SafetyFloor.MIN_FAT_G_PER_KG * weightKg);
  }

  /** Invariante: le kcal dei macro devono coincidere col target entro il 2%. */
  static assertConsistent(calories: Kcal, m: MacroSplit): void {
    const fromMacros = m.proteinG * 4 + m.fatG * 9 + m.carbG * 4;
    if (Math.abs(fromMacros - calories.value) > 0.02 * calories.value) {
      throw new DomainError(`macro incoerenti: ${fromMacros} vs ${calories.value}`);
    }
  }
}

// ─── Domain Service: classificazione del regime ───────────────────────────────

export class RegimeClassifier {
  /**
   * `previous` serve per l'isteresi: un regime cambia solo se la condizione
   * persiste per due valutazioni. Senza, il sistema oscilla ogni settimana e
   * ogni messaggio all'utente contraddice il precedente (§8).
   */
  static classify(args: {
    slopePctPerWeek: number;
    balanceKcal: number;
    fatMassDelta: number | null;
    leanMassDelta: number | null;
    stepsZScore: number;
    previous: Regime | null;
    previousCandidate: Regime | null;
  }): { regime: Regime; candidate: Regime } {
    const { slopePctPerWeek: s, balanceKcal: b, fatMassDelta, leanMassDelta, stepsZScore } = args;

    let candidate: Regime;
    if (Math.abs(stepsZScore) > 2) {
      candidate = stepsZScore > 0 ? 'activity_up' : 'activity_down';
    } else if (s <= -0.25 && b < -150) {
      candidate = 'cut';
    } else if (s >= 0.15 && b > 150) {
      candidate = 'bulk';
    } else if (
      Math.abs(s) < 0.15 && fatMassDelta !== null && leanMassDelta !== null &&
      fatMassDelta < 0 && leanMassDelta > 0
    ) {
      // senza dati di composizione la recomp NON è distinguibile dal mantenimento:
      // dichiararla comunque significherebbe inventare
      candidate = 'recomp';
    } else {
      candidate = 'maintenance';
    }

    const confirmed = candidate === args.previousCandidate ? candidate : (args.previous ?? candidate);
    return { regime: confirmed, candidate };
  }
}

// ─── Domain Service: punteggio di confidenza ──────────────────────────────────

export class ConfidenceScorer {
  /**
   * Media geometrica pesata, non aritmetica: un componente vicino a zero deve
   * trascinare giù il totale. Con la media aritmetica, "nessuna pesata da due
   * settimane" resterebbe confidenza 78% (§9).
   */
  static score(args: {
    tdeeStdDev: number;
    weightCoverage21d: number;
    intakeCoverage14d: number;
    innovationMad: number;
    daysOfHistory: number;
  }): Confidence {
    const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
    const parts: Array<[number, number]> = [
      [clamp01(1 - (args.tdeeStdDev - 40) / 210), 0.35],
      [clamp01(args.weightCoverage21d / 0.70), 0.20],
      [clamp01(args.intakeCoverage14d / 0.80), 0.25],
      [1 - clamp01(args.innovationMad / 2), 0.10],
      [clamp01(args.daysOfHistory / 28), 0.10],
    ];

    const logSum = parts.reduce((s, [v, w]) => s + w * Math.log(Math.max(v, 1e-6)), 0);
    let score = 100 * Math.exp(logSum);

    // vincoli rigidi che scavalcano il calcolo
    if (args.intakeCoverage14d < 0.50) score = Math.min(score, 35);
    if (args.weightCoverage21d < 0.10) score = Math.min(score, 25);
    if (args.daysOfHistory < 14) score = Math.min(score, 50);

    return Confidence.of(score);
  }
}

// ─── Port: lo stimatore è sostituibile ────────────────────────────────────────
// Tre firme che determinano se fra due anni si potrà cambiare motore senza
// riscrivere l'app. I casi d'uso dipendono da questa interfaccia, mai da una
// classe concreta.

export interface EstimatorState {
  readonly schemaVersion: number;
  readonly asOfDate: string;
  readonly [key: string]: unknown;
}

export interface PriorEstimate {
  readonly tdee: number;
  readonly tdeeStdDev: number;
  readonly weightKg: number;
  readonly fatMassKg: number;
}

export interface StepResult {
  readonly state: EstimatorState;
  readonly estimate: Omit<TdeeEstimate, 'confidence'>;
  readonly innovationZ: number | null;
  readonly outlierRejected: boolean;
  readonly changeDetected: boolean;
}

export interface Projection {
  readonly weightKg: number;
  readonly intervalKg: readonly [number, number];
  readonly path: readonly number[];
}

export interface TdeeEstimator {
  readonly id: string;
  readonly version: string;
  initialize(profile: UserProfile, prior: PriorEstimate): EstimatorState;
  step(state: EstimatorState, frame: DailyFrame): StepResult;
  project(state: EstimatorState, plannedKcal: Kcal, days: number): Projection;
}

// ─── Port: repository ─────────────────────────────────────────────────────────

export interface DailyFrameRepository {
  findRange(userId: string, from: string, to: string): Promise<DailyFrame[]>;
  findLatestDate(userId: string): Promise<string | null>;
}

export interface ModelStateRepository {
  loadCurrent(userId: string): Promise<EstimatorState | null>;
  loadSnapshotBefore(userId: string, date: string): Promise<EstimatorState | null>;
  save(userId: string, state: EstimatorState, isSnapshot: boolean): Promise<void>;
}

export interface EstimateRepository {
  save(userId: string, estimate: TdeeEstimate): Promise<void>;
  findRange(userId: string, from: string, to: string): Promise<TdeeEstimate[]>;
}

export interface TargetRepository {
  loadCurrent(userId: string): Promise<NutritionTarget | null>;
  loadHistory(userId: string, weeks: number): Promise<NutritionTarget[]>;
  save(userId: string, target: NutritionTarget): Promise<void>;
}

export interface ProfileRepository {
  load(userId: string): Promise<UserProfile>;
  loadGoal(userId: string): Promise<Goal>;
}

export interface EventPublisher {
  publish(event: { type: string; userId: string; payload: unknown }): Promise<void>;
}
