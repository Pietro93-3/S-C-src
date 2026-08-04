// ─── APPLICATION ──────────────────────────────────────────────────────────────
// Casi d'uso, DTO e mapper. Dipende dal dominio, mai dall'infrastruttura.
//
// RunWeeklyReview non sa che esiste un filtro di Kalman: riceve una stima con
// la sua incertezza e applica le regole di dominio. Se domani lo stimatore
// diventa una rete neurale, questo file non cambia — e i suoi test, che sono
// quelli che proteggono l'utente dai target pericolosi, restano validi.

import 'dart:math' as math;
import 'domain.dart';
import 'estimator.dart';

// ─── DTO ──────────────────────────────────────────────────────────────────────

class DataCoverageDto {
  final double weight21d;
  final double intake14d;
  final double steps14d;
  const DataCoverageDto(this.weight21d, this.intake14d, this.steps14d);

  Map<String, dynamic> toJson() =>
      {'weight21d': weight21d, 'intake14d': intake14d, 'steps14d': steps14d};
}

class DiagnosticsDto {
  final String asOf;
  final Regime regime;
  final int tdeeStdDev;
  final List<double> predictionInterval30d;
  final double? metabolicAdaptationPct;
  final DataCoverageDto dataCoverage;
  final String explanation;
  final String modelVersion;
  final String estimatorId;

  const DiagnosticsDto({
    required this.asOf,
    required this.regime,
    required this.tdeeStdDev,
    required this.predictionInterval30d,
    this.metabolicAdaptationPct,
    required this.dataCoverage,
    required this.explanation,
    required this.modelVersion,
    required this.estimatorId,
  });

  Map<String, dynamic> toJson() => {
        'asOf': asOf,
        'regime': regime.name,
        'tdeeStdDev': tdeeStdDev,
        'predictionInterval30d': predictionInterval30d,
        'metabolicAdaptationPct': metabolicAdaptationPct,
        'dataCoverage': dataCoverage.toJson(),
        'explanation': explanation,
        'modelVersion': modelVersion,
        'estimatorId': estimatorId,
      };
}

class NutritionStatusDto {
  final int estimatedTdee;
  final int confidence;
  final int recommendedCalories;
  final int protein;
  final int fat;
  final int carbs;
  final int weeklyAdjustment;
  final double trendWeight;
  final double estimatedFatLossRate;
  final int estimatedNeat;
  final double predictedWeight30Days;
  final DiagnosticsDto? diagnostics;

  const NutritionStatusDto({
    required this.estimatedTdee,
    required this.confidence,
    required this.recommendedCalories,
    required this.protein,
    required this.fat,
    required this.carbs,
    required this.weeklyAdjustment,
    required this.trendWeight,
    required this.estimatedFatLossRate,
    required this.estimatedNeat,
    required this.predictedWeight30Days,
    this.diagnostics,
  });

  /// Le chiavi snake_case sono il contratto pubblico (README §22).
  Map<String, dynamic> toJson() => {
        'estimated_tdee': estimatedTdee,
        'confidence': confidence,
        'recommended_calories': recommendedCalories,
        'protein': protein,
        'fat': fat,
        'carbs': carbs,
        'weekly_adjustment': weeklyAdjustment,
        'trend_weight': trendWeight,
        'estimated_fat_loss_rate': estimatedFatLossRate,
        'estimated_neat': estimatedNeat,
        'predicted_weight_30_days': predictedWeight30Days,
        if (diagnostics != null) 'diagnostics': diagnostics!.toJson(),
      };
}

// ─── Mapper ───────────────────────────────────────────────────────────────────

class NutritionStatusMapper {
  static NutritionStatusDto toDto({
    required TdeeEstimate estimate,
    required NutritionTarget target,
    required double neat,
    required double fatLossRatePerWeek,
    required double predictedWeight30d,
    DiagnosticsDto? diagnostics,
  }) =>
      NutritionStatusDto(
        estimatedTdee: estimate.tdee.value,
        confidence: estimate.confidence.value,
        recommendedCalories: target.calories.value,
        protein: target.macros.proteinG,
        fat: target.macros.fatG,
        carbs: target.macros.carbG,
        weeklyAdjustment: target.deltaKcal,
        trendWeight: double.parse(estimate.trendWeight.value.toStringAsFixed(2)),
        estimatedFatLossRate: double.parse(fatLossRatePerWeek.toStringAsFixed(2)),
        estimatedNeat: neat.round(),
        predictedWeight30Days: double.parse(predictedWeight30d.toStringAsFixed(1)),
        diagnostics: diagnostics,
      );
}

// ─── Use Case: ricalcolo incrementale ─────────────────────────────────────────

class RecomputeEstimate {
  final DailyFrameRepository frames;
  final ModelStateRepository states;
  final EstimateRepository estimates;
  final ProfileRepository profiles;
  final TdeeEstimator estimator;
  final EventPublisher events;

  const RecomputeEstimate({
    required this.frames,
    required this.states,
    required this.estimates,
    required this.profiles,
    required this.estimator,
    required this.events,
  });

  Future<void> execute(String userId, String fromDate, String toDate) async {
    final profile = await profiles.load(userId);
    var state = await states.loadSnapshotBefore(userId, fromDate);

    if (state == null) {
      // cold start: il prior è la formula predittiva, con la sua incertezza
      final initial = await frames.findRange(userId, fromDate, toDate);
      final firstWeight = initial
          .firstWhere((f) => f.weightKg != null, orElse: () => const DailyFrame(date: '', dayIndex: 0))
          .weightKg;
      if (firstWeight == null) return; // senza una pesata non si parte

      state = estimator.initialize(
        profile,
        PriorEstimate(
          tdee: BasalMetabolism.mifflinStJeor(
                weightKg: firstWeight,
                heightCm: profile.heightCm,
                ageYears: profile.ageYears,
                sex: profile.sex,
              ) * 1.55,
          tdeeStdDev: 260,
          weightKg: firstWeight,
          fatMassKg: firstWeight * 0.20,
        ),
      );
    }

    final window = await frames.findRange(
        userId, state.asOfDate.isEmpty ? fromDate : state.asOfDate, toDate);

    for (final frame in window) {
      final result = estimator.step(state!, frame);
      state = result.state;

      final upTo = window.where((f) => f.date.compareTo(frame.date) <= 0).toList();
      final last21 = upTo.length > 21 ? upTo.sublist(upTo.length - 21) : upTo;
      final last14 = upTo.length > 14 ? upTo.sublist(upTo.length - 14) : upTo;

      final confidence = ConfidenceScorer.score(
        tdeeStdDev: result.estimate.tdeeStdDev,
        weightCoverage21d: _ratio(last21, (f) => f.weightKg != null),
        intakeCoverage14d: _ratio(last14, (f) => f.intakeKcal != null),
        innovationMad: StateSpaceTdeeEstimator.innovationMad(state),
        daysOfHistory: upTo.length,
      );

      await estimates.save(userId, result.estimate.withConfidence(confidence));

      if (result.changeDetected) {
        await events.publish('regime.change_detected', userId, {'date': frame.date});
      }
      if (result.outlierRejected) {
        await events.publish('anomaly.detected', userId,
            {'date': frame.date, 'kind': 'weight_outlier', 'severity': 'warning'});
      }
    }

    if (state != null) {
      await states.save(userId, state, isSnapshot: false);
      if (_isSnapshotDay(toDate)) await states.save(userId, state, isSnapshot: true);
    }
  }

  bool _isSnapshotDay(String date) => DateTime.parse(date).weekday == DateTime.monday;
}

// ─── Use Case: revisione settimanale ──────────────────────────────────────────

class WeeklyReviewResult {
  final bool changed;
  final NutritionTarget target;
  final String reason;
  final Regime regime;
  const WeeklyReviewResult({
    required this.changed,
    required this.target,
    required this.reason,
    required this.regime,
  });
}

class RunWeeklyReview {
  static const double deadbandKcal = 60;
  static const double deadbandPct = 0.025;
  static const double slewKcal = 200;
  static const double slewPct = 0.08;
  static const double cumulative4w = 400;

  final EstimateRepository estimates;
  final TargetRepository targets;
  final ProfileRepository profiles;
  final EventPublisher events;

  const RunWeeklyReview({
    required this.estimates,
    required this.targets,
    required this.profiles,
    required this.events,
  });

  Future<WeeklyReviewResult> execute(String userId, String asOf) async {
    final profile = await profiles.load(userId);
    final goal = await profiles.loadGoal(userId);
    final current = await targets.loadCurrent(userId);
    final history = await targets.loadHistory(userId, 4);
    final recent = await estimates.findRange(userId, addDays(asOf, -7), asOf);

    if (current == null || recent.isEmpty) {
      throw StateError('dati insufficienti per una revisione');
    }
    if (SafetyFloor.adaptationDisabled(profile)) {
      return _unchanged(current, 'adattamento disattivato per il profilo medico');
    }

    final latest = recent.last;
    final confidence = latest.confidence;

    if (confidence.value < 35) {
      await events.publish('targets.unchanged', userId, {'reason': 'low_confidence'});
      return _unchanged(current, 'confidenza troppo bassa: servono più giorni loggati');
    }

    // ── feedforward: dispendio stimato + bilancio richiesto dall'obiettivo ────
    final tdee = recent.map((e) => e.tdee.value).reduce((a, b) => a + b) / recent.length;
    final weight = latest.trendWeight.value;
    final rho = EnergyDensity.of(latest.fatMassKg, 0);
    final targetRateKgPerWeek = (goal.targetRatePctPerWeek / 100) * weight;
    final requiredBalance = (targetRateKgPerWeek * rho) / 7;

    var delta = tdee + requiredBalance - current.calories.value;

    // ── contrazione, zona morta, limite di pendenza ──────────────────────────
    delta *= confidence.shrinkFactor;

    final deadband = math.max(deadbandKcal, deadbandPct * current.calories.value);
    if (delta.abs() < deadband) {
      await events.publish('targets.unchanged', userId, {'reason': 'within_deadband'});
      return _unchanged(current, 'il piano sta funzionando: nessuna modifica necessaria');
    }

    final slew = math.min(slewKcal, slewPct * current.calories.value);
    delta = delta.clamp(-slew, slew);

    // limite cumulativo su 4 settimane: protegge dalle derive lente
    final cumulative = history.fold<int>(0, (s, t) => s + t.deltaKcal);
    if ((cumulative + delta).abs() > cumulative4w) {
      delta = delta.sign * math.max(0, cumulative4w - cumulative.abs());
    }

    // ── pavimenti di sicurezza: applicati sempre, mai in silenzio ────────────
    final bmr = BasalMetabolism.mifflinStJeor(
      weightKg: weight, heightCm: profile.heightCm,
      ageYears: profile.ageYears, sex: profile.sex,
    );
    final floor = SafetyFloor.calories(profile, weight, bmr, goal);
    final ceiling = SafetyFloor.ceiling(tdee);

    final rawTarget = current.calories.value + delta;
    final finalCalories = Kcal.of(math.min(ceiling, math.max(floor, rawTarget)));
    final saturated = (finalCalories.value - rawTarget).abs() > 1;

    final macros = MacroDistributor.distribute(
      calories: finalCalories,
      weightKg: weight,
      leanMassKg: weight - latest.fatMassKg,
      goal: goal,
      previous: current.macros,
    );
    MacroDistributor.assertConsistent(finalCalories, macros);

    final appliedDelta = finalCalories.value - current.calories.value;
    final reason = _explain(appliedDelta, tdee, current.calories.value, saturated, floor);

    final target = NutritionTarget(
      effectiveFrom: asOf,
      calories: finalCalories,
      macros: macros,
      deltaKcal: appliedDelta,
      reason: reason,
      confidence: confidence,
    );

    await targets.save(userId, target);
    await events.publish('targets.updated', userId, {
      'from': current.calories.value,
      'to': finalCalories.value,
      'delta': appliedDelta,
      'reason': reason,
    });

    return WeeklyReviewResult(
        changed: appliedDelta != 0, target: target, reason: reason, regime: Regime.cut);
  }

  WeeklyReviewResult _unchanged(NutritionTarget current, String reason) =>
      WeeklyReviewResult(
        changed: false,
        target: NutritionTarget(
          effectiveFrom: current.effectiveFrom, calories: current.calories,
          macros: current.macros, deltaKcal: 0, reason: reason,
          confidence: current.confidence,
        ),
        reason: reason,
        regime: Regime.maintenance,
      );

  /// Il campo `reason` non è decorativo: senza, l'utente vede numeri cambiare
  /// senza motivo apparente ed è il modo più rapido per fargli disinstallare
  /// l'app (README §22).
  String _explain(int delta, double tdee, int prev, bool saturated, double floor) {
    if (saturated) {
      return 'Il target si ferma a ${floor.round()} kcal: è il minimo di sicurezza '
          'per il tuo peso. Per andare più veloce conviene aumentare il '
          'movimento, non tagliare ancora.';
    }
    final dir = delta < 0 ? 'scende' : 'sale';
    return 'Il target $dir di ${delta.abs()} kcal: il dispendio stimato è '
        '${tdee.round()} kcal e il piano precedente era di $prev.';
  }
}

// ─── Use Case: stato corrente per la UI ───────────────────────────────────────

class GetNutritionStatus {
  final EstimateRepository estimates;
  final TargetRepository targets;
  final ModelStateRepository states;
  final DailyFrameRepository frames;
  final TdeeEstimator estimator;

  const GetNutritionStatus({
    required this.estimates,
    required this.targets,
    required this.states,
    required this.frames,
    required this.estimator,
  });

  Future<NutritionStatusDto> execute(String userId, String asOf) async {
    final todays = await estimates.findRange(userId, asOf, asOf);
    final target = await targets.loadCurrent(userId);
    final state = await states.loadCurrent(userId);
    if (todays.isEmpty || target == null || state == null) {
      throw StateError('stato non disponibile');
    }
    final estimate = todays.first;

    final projection = estimator.project(state, target.calories, 30);
    final window = await estimates.findRange(userId, addDays(asOf, -14), asOf);
    final slopeKgPerWeek = window.length > 1
        ? ((window.last.trendWeight.value - window.first.trendWeight.value) / window.length) * 7
        : 0.0;

    final neat = _estimateNeat(estimate, target.macros);
    final fatLossRate =
        slopeKgPerWeek.abs() * EnergyDensity.forbesFatFraction(estimate.fatMassKg);

    final last21 = await frames.findRange(userId, addDays(asOf, -21), asOf);
    final last14 = last21.length > 14 ? last21.sublist(last21.length - 14) : last21;

    return NutritionStatusMapper.toDto(
      estimate: estimate,
      target: target,
      neat: neat,
      fatLossRatePerWeek: slopeKgPerWeek < 0 ? fatLossRate : -fatLossRate,
      predictedWeight30d: projection.weightKg,
      diagnostics: DiagnosticsDto(
        asOf: asOf,
        regime: Regime.cut,
        tdeeStdDev: estimate.tdeeStdDev.round(),
        predictionInterval30d: [
          double.parse(projection.intervalKg[0].toStringAsFixed(1)),
          double.parse(projection.intervalKg[1].toStringAsFixed(1)),
        ],
        dataCoverage: DataCoverageDto(
          _ratio(last21, (f) => f.weightKg != null),
          _ratio(last14, (f) => f.intakeKcal != null),
          _ratio(last14, (f) => f.steps != null),
        ),
        explanation: target.reason,
        modelVersion: estimator.version,
        estimatorId: estimator.id,
      ),
    );
  }

  /// NEAT per differenza: assorbe TUTTI gli errori degli altri termini più il
  /// bias di riporto. Barra d'errore ±250 kcal, va presentato come
  /// scomposizione plausibile e non come misura (README §7).
  double _estimateNeat(TdeeEstimate estimate, MacroSplit macros) {
    final leanMass = estimate.trendWeight.value - estimate.fatMassKg;
    final bmr = BasalMetabolism.katchMcArdle(leanMass);
    final tef = BasalMetabolism.thermicEffect(macros);
    const eat = 350.0; // segnaposto: viene dal log allenamenti
    return math.max(100, estimate.tdee.value - bmr - tef - eat);
  }
}

// ─── Use Case: replay dopo un dato arrivato in ritardo ────────────────────────

class ReplayFrom {
  final RecomputeEstimate recompute;
  const ReplayFrom(this.recompute);

  /// Un dato inserito in ritardo non può essere applicato allo stato corrente:
  /// violerebbe l'ordine temporale del filtro. Si ricarica lo snapshot
  /// precedente e si riesegue in avanti (README §14.3).
  Future<void> execute(String userId, String fromDate, String toDate) =>
      recompute.execute(userId, fromDate, toDate);
}

// ─── utility ──────────────────────────────────────────────────────────────────

/// Aritmetica su date locali 'YYYY-MM-DD'. Mai toIso8601String() su un
/// DateTime UTC: a mezzanotte italiana sposterebbe la data al giorno prima.
String addDays(String date, int days) {
  final parts = date.split('-').map(int.parse).toList();
  final dt = DateTime(parts[0], parts[1], parts[2] + days);
  final two = (int n) => n.toString().padLeft(2, '0');
  return '${dt.year}-${two(dt.month)}-${two(dt.day)}';
}

double _ratio<T>(List<T> xs, bool Function(T) p) {
  if (xs.isEmpty) return 0;
  return double.parse((xs.where(p).length / xs.length).toStringAsFixed(2));
}
