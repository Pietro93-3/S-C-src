// ─── APPLICATION ──────────────────────────────────────────────────────────────
// Casi d'uso, DTO e mapper. Dipende dal dominio, mai dall'infrastruttura.
//
// Nota di progetto: RunWeeklyReview non sa che esiste un filtro di Kalman.
// Riceve una stima con la sua incertezza e applica le regole di dominio. Se
// domani lo stimatore diventa una rete neurale, questo file non cambia — e i
// suoi test, che sono quelli che proteggono l'utente dai target pericolosi,
// restano validi.

import {
  BasalMetabolism, Confidence, ConfidenceScorer, DailyFrame, DailyFrameRepository,
  EnergyDensity, EstimateRepository, EventPublisher, Goal, Kcal, MacroDistributor,
  MacroSplit, ModelStateRepository, NutritionTarget, ProfileRepository, Regime,
  RegimeClassifier, SafetyFloor, TargetRepository, TdeeEstimate, TdeeEstimator,
  UserProfile,
} from './domain';
import { StateSpaceTdeeEstimator } from './estimator';

// ─── DTO ──────────────────────────────────────────────────────────────────────

export interface NutritionStatusDto {
  estimated_tdee: number;
  confidence: number;
  recommended_calories: number;
  protein: number;
  fat: number;
  carbs: number;
  weekly_adjustment: number;
  trend_weight: number;
  estimated_fat_loss_rate: number;
  estimated_neat: number;
  predicted_weight_30_days: number;
  diagnostics?: DiagnosticsDto;
}

export interface DiagnosticsDto {
  asOf: string;
  regime: Regime;
  tdeeStdDev: number;
  predictionInterval30d: [number, number];
  metabolicAdaptationPct: number | null;
  dataCoverage: { weight21d: number; intake14d: number; steps14d: number };
  explanation: string;
  modelVersion: string;
  estimatorId: string;
}

// ─── Mapper ───────────────────────────────────────────────────────────────────

export class NutritionStatusMapper {
  static toDto(input: {
    estimate: TdeeEstimate;
    target: NutritionTarget;
    neat: number;
    fatLossRatePerWeek: number;
    predictedWeight30d: number;
    diagnostics?: DiagnosticsDto;
  }): NutritionStatusDto {
    const { estimate, target } = input;
    return {
      estimated_tdee: estimate.tdee.value,
      confidence: estimate.confidence.value,
      recommended_calories: target.calories.value,
      protein: target.macros.proteinG,
      fat: target.macros.fatG,
      carbs: target.macros.carbG,
      weekly_adjustment: target.deltaKcal,
      trend_weight: Number(estimate.trendWeight.value.toFixed(2)),
      estimated_fat_loss_rate: Number(input.fatLossRatePerWeek.toFixed(2)),
      estimated_neat: Math.round(input.neat),
      predicted_weight_30_days: Number(input.predictedWeight30d.toFixed(1)),
      ...(input.diagnostics ? { diagnostics: input.diagnostics } : {}),
    };
  }
}

// ─── Use Case: ricalcolo incrementale ─────────────────────────────────────────

export class RecomputeEstimate {
  constructor(
    private readonly frames: DailyFrameRepository,
    private readonly states: ModelStateRepository,
    private readonly estimates: EstimateRepository,
    private readonly profiles: ProfileRepository,
    private readonly estimator: TdeeEstimator,
    private readonly events: EventPublisher,
  ) {}

  async execute(userId: string, fromDate: string, toDate: string): Promise<void> {
    const profile = await this.profiles.load(userId);
    let state = await this.states.loadSnapshotBefore(userId, fromDate);

    if (!state) {
      // cold start: il prior è la formula predittiva, con la sua incertezza
      const firstFrames = await this.frames.findRange(userId, fromDate, toDate);
      const firstWeight = firstFrames.find((f) => f.weightKg !== null)?.weightKg;
      if (!firstWeight) return;                     // senza una pesata non si parte
      state = this.estimator.initialize(profile, {
        tdee: BasalMetabolism.mifflinStJeor({
          weightKg: firstWeight, heightCm: profile.heightCm,
          ageYears: profile.ageYears, sex: profile.sex,
        }) * 1.55,
        tdeeStdDev: 260,
        weightKg: firstWeight,
        fatMassKg: firstWeight * 0.20,
      });
    }

    const frames = await this.frames.findRange(userId, state.asOfDate || fromDate, toDate);
    for (const frame of frames) {
      const result = this.estimator.step(state, frame);
      state = result.state;

      const confidence = await this.scoreConfidence(userId, frames, frame, result.estimate.tdeeStdDev, state);
      await this.estimates.save(userId, { ...result.estimate, confidence });

      if (result.changeDetected) {
        await this.events.publish({
          type: 'regime.change_detected', userId,
          payload: { date: frame.date },
        });
      }
      if (result.outlierRejected) {
        await this.events.publish({
          type: 'anomaly.detected', userId,
          payload: { date: frame.date, kind: 'weight_outlier', severity: 'warning' },
        });
      }
    }

    await this.states.save(userId, state, false);
    if (this.isSnapshotDay(toDate)) await this.states.save(userId, state, true);
  }

  private async scoreConfidence(
    _userId: string, all: DailyFrame[], current: DailyFrame,
    sd: number, state: unknown,
  ): Promise<Confidence> {
    const upTo = all.filter((f) => f.date <= current.date);
    const last21 = upTo.slice(-21);
    const last14 = upTo.slice(-14);
    return ConfidenceScorer.score({
      tdeeStdDev: sd,
      weightCoverage21d: last21.filter((f) => f.weightKg !== null).length / Math.max(last21.length, 1),
      intakeCoverage14d: last14.filter((f) => f.intakeKcal !== null).length / Math.max(last14.length, 1),
      innovationMad: StateSpaceTdeeEstimator.innovationMad(state as never),
      daysOfHistory: upTo.length,
    });
  }

  private isSnapshotDay(date: string): boolean {
    return new Date(date + 'T00:00:00').getDay() === 1;   // lunedì
  }
}

// ─── Use Case: revisione settimanale ──────────────────────────────────────────

export interface WeeklyReviewResult {
  changed: boolean;
  target: NutritionTarget;
  reason: string;
  regime: Regime;
}

export class RunWeeklyReview {
  private static readonly DEADBAND_KCAL = 60;
  private static readonly DEADBAND_PCT = 0.025;
  private static readonly SLEW_KCAL = 200;
  private static readonly SLEW_PCT = 0.08;
  private static readonly CUMULATIVE_4W = 400;

  constructor(
    private readonly estimates: EstimateRepository,
    private readonly targets: TargetRepository,
    private readonly profiles: ProfileRepository,
    private readonly events: EventPublisher,
  ) {}

  async execute(userId: string, asOf: string): Promise<WeeklyReviewResult> {
    const profile = await this.profiles.load(userId);
    const goal = await this.profiles.loadGoal(userId);
    const current = await this.targets.loadCurrent(userId);
    const history = await this.targets.loadHistory(userId, 4);
    const recent = await this.estimates.findRange(userId, addDays(asOf, -7), asOf);

    if (SafetyFloor.adaptationDisabled(profile)) {
      return this.unchanged(current!, 'adattamento disattivato per il profilo medico', 'maintenance');
    }
    if (recent.length === 0 || !current) {
      return this.unchanged(current!, 'dati insufficienti per una revisione', 'maintenance');
    }

    const latest = recent[recent.length - 1];
    const confidence = latest.confidence;

    if (confidence.value < 35) {
      await this.events.publish({ type: 'targets.unchanged', userId, payload: { reason: 'low_confidence' } });
      return this.unchanged(current, 'confidenza troppo bassa: servono più giorni loggati', 'maintenance');
    }

    // ── feedforward: dispendio stimato + bilancio richiesto dall'obiettivo ────
    const tdee = mean(recent.map((e) => e.tdee.value));
    const weight = latest.trendWeight.value;
    const rho = EnergyDensity.of(latest.fatMassKg, 0);
    const targetRateKgPerWeek = (goal.targetRatePctPerWeek / 100) * weight;
    const requiredBalance = (targetRateKgPerWeek * rho) / 7;

    let delta = tdee + requiredBalance - current.calories.value;

    // ── contrazione, zona morta, limite di pendenza ──────────────────────────
    delta *= confidence.shrinkFactor;

    const deadband = Math.max(RunWeeklyReview.DEADBAND_KCAL,
      RunWeeklyReview.DEADBAND_PCT * current.calories.value);
    if (Math.abs(delta) < deadband) {
      await this.events.publish({ type: 'targets.unchanged', userId, payload: { reason: 'within_deadband' } });
      return this.unchanged(current, 'il piano sta funzionando: nessuna modifica necessaria', 'maintenance');
    }

    const slew = Math.min(RunWeeklyReview.SLEW_KCAL,
      RunWeeklyReview.SLEW_PCT * current.calories.value);
    delta = Math.max(-slew, Math.min(slew, delta));

    // limite cumulativo su 4 settimane: protegge dalle derive lente
    const cumulative = history.reduce((s, t) => s + t.deltaKcal, 0);
    if (Math.abs(cumulative + delta) > RunWeeklyReview.CUMULATIVE_4W) {
      delta = Math.sign(delta) * Math.max(0, RunWeeklyReview.CUMULATIVE_4W - Math.abs(cumulative));
    }

    // ── pavimenti di sicurezza: applicati sempre, mai in silenzio ────────────
    const bmr = BasalMetabolism.mifflinStJeor({
      weightKg: weight, heightCm: profile.heightCm,
      ageYears: profile.ageYears, sex: profile.sex,
    });
    const floor = SafetyFloor.calories(profile, weight, bmr, goal);
    const ceiling = SafetyFloor.ceiling(tdee);

    const rawTarget = current.calories.value + delta;
    const finalCalories = Kcal.of(Math.min(ceiling, Math.max(floor, rawTarget)));
    const saturated = Math.abs(finalCalories.value - rawTarget) > 1;

    const macros = MacroDistributor.distribute({
      calories: finalCalories,
      weightKg: weight,
      leanMassKg: weight - latest.fatMassKg,
      goal,
      previous: current.macros,
    });
    MacroDistributor.assertConsistent(finalCalories, macros);

    const appliedDelta = finalCalories.value - current.calories.value;
    const reason = this.explain(appliedDelta, tdee, current.calories.value, saturated, floor);

    const target: NutritionTarget = {
      effectiveFrom: asOf,
      calories: finalCalories,
      macros,
      deltaKcal: appliedDelta,
      reason,
      confidence,
    };

    await this.targets.save(userId, target);
    await this.events.publish({
      type: 'targets.updated', userId,
      payload: { from: current.calories.value, to: finalCalories.value, delta: appliedDelta, reason },
    });

    return { changed: appliedDelta !== 0, target, reason, regime: 'cut' };
  }

  private unchanged(current: NutritionTarget, reason: string, regime: Regime): WeeklyReviewResult {
    return { changed: false, target: { ...current, deltaKcal: 0, reason }, reason, regime };
  }

  /** Il campo `reason` non è decorativo: senza, l'utente vede numeri cambiare
   *  senza motivo apparente ed è il modo più rapido per fargli disinstallare
   *  l'app (README §22). */
  private explain(delta: number, tdee: number, prev: number, saturated: boolean, floor: number): string {
    if (saturated) {
      return `Il target si ferma a ${Math.round(floor)} kcal: è il minimo di sicurezza per il tuo peso. ` +
        `Per andare più veloce conviene aumentare il movimento, non tagliare ancora.`;
    }
    const dir = delta < 0 ? 'scende' : 'sale';
    return `Il target ${dir} di ${Math.abs(Math.round(delta))} kcal: il dispendio stimato è ` +
      `${Math.round(tdee)} kcal e il piano precedente era di ${Math.round(prev)}.`;
  }
}

// ─── Use Case: stato corrente per la UI ───────────────────────────────────────

export class GetNutritionStatus {
  constructor(
    private readonly estimates: EstimateRepository,
    private readonly targets: TargetRepository,
    private readonly states: ModelStateRepository,
    private readonly frames: DailyFrameRepository,
    private readonly profiles: ProfileRepository,
    private readonly estimator: TdeeEstimator,
  ) {}

  async execute(userId: string, asOf: string): Promise<NutritionStatusDto> {
    const [estimate] = (await this.estimates.findRange(userId, asOf, asOf));
    const target = await this.targets.loadCurrent(userId);
    const state = await this.states.loadCurrent(userId);
    const profile = await this.profiles.load(userId);
    if (!estimate || !target || !state) throw new Error('stato non disponibile');

    const projection = this.estimator.project(state, target.calories, 30);
    const window = await this.estimates.findRange(userId, addDays(asOf, -14), asOf);
    const slopeKgPerWeek = window.length > 1
      ? ((window[window.length - 1].trendWeight.value - window[0].trendWeight.value) / window.length) * 7
      : 0;

    const neat = this.estimateNeat(estimate, target.macros, profile);
    const fatLossRate = Math.abs(slopeKgPerWeek) *
      EnergyDensity.forbesFatFraction(estimate.fatMassKg);

    const last21 = await this.frames.findRange(userId, addDays(asOf, -21), asOf);
    const last14 = last21.slice(-14);

    return NutritionStatusMapper.toDto({
      estimate,
      target,
      neat,
      fatLossRatePerWeek: slopeKgPerWeek < 0 ? fatLossRate : -fatLossRate,
      predictedWeight30d: projection.weightKg,
      diagnostics: {
        asOf,
        regime: 'cut',
        tdeeStdDev: Math.round(estimate.tdeeStdDev),
        predictionInterval30d: [
          Number(projection.intervalKg[0].toFixed(1)),
          Number(projection.intervalKg[1].toFixed(1)),
        ],
        metabolicAdaptationPct: null,
        dataCoverage: {
          weight21d: ratio(last21, (f) => f.weightKg !== null),
          intake14d: ratio(last14, (f) => f.intakeKcal !== null),
          steps14d: ratio(last14, (f) => f.steps !== null),
        },
        explanation: target.reason,
        modelVersion: this.estimator.version,
        estimatorId: this.estimator.id,
      },
    });
  }

  /** NEAT per differenza: assorbe TUTTI gli errori degli altri termini più il
   *  bias di riporto. Barra d'errore ±250 kcal, va presentato come
   *  scomposizione plausibile e non come misura (README §7). */
  private estimateNeat(estimate: TdeeEstimate, macros: MacroSplit, profile: UserProfile): number {
    const leanMass = estimate.trendWeight.value - estimate.fatMassKg;
    const bmr = BasalMetabolism.katchMcArdle(leanMass);
    const tef = BasalMetabolism.thermicEffect(macros);
    const eat = 350;                        // segnaposto: viene dal log allenamenti
    return Math.max(100, estimate.tdee.value - bmr - tef - eat);
  }
}

// ─── Use Case: replay dopo un dato arrivato in ritardo ────────────────────────

export class ReplayFrom {
  constructor(private readonly recompute: RecomputeEstimate) {}

  /**
   * Un dato inserito in ritardo non può essere applicato allo stato corrente:
   * violerebbe l'ordine temporale del filtro. Si ricarica lo snapshot
   * precedente e si riesegue in avanti (README §14.3).
   */
  async execute(userId: string, fromDate: string, toDate: string): Promise<void> {
    await this.recompute.execute(userId, fromDate, toDate);
  }
}

// ─── utility ──────────────────────────────────────────────────────────────────

/** Aritmetica su date locali 'YYYY-MM-DD'. Mai toISOString(): a mezzanotte
 *  italiana sposterebbe la data al giorno prima. */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
}

const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;
const ratio = <T>(xs: T[], p: (x: T) => boolean): number =>
  xs.length === 0 ? 0 : Number((xs.filter(p).length / xs.length).toFixed(2));
