// ─── DOMAIN ───────────────────────────────────────────────────────────────────
// Dart puro: nessun import di Flutter, nessun I/O, nessun DateTime.now().
// È lo strato che contiene le regole di sicurezza e deve restare valido
// qualunque motore di stima venga collegato.

import 'dart:math' as math;

// ─── Value Object ─────────────────────────────────────────────────────────────

class DomainException implements Exception {
  final String message;
  const DomainException(this.message);
  @override
  String toString() => 'DomainException: $message';
}

class Kcal {
  final int value;
  const Kcal._(this.value);

  factory Kcal.of(num v) {
    if (v.isNaN || v < 0 || v > 15000) throw DomainException('kcal fuori scala: $v');
    return Kcal._(v.round());
  }

  Kcal plus(num d) => Kcal.of(value + d);
  Kcal clamp(num min, num max) => Kcal.of(math.min(max, math.max(min, value)));
}

class Kilograms {
  final double value;
  const Kilograms._(this.value);

  factory Kilograms.of(num v) {
    if (v.isNaN || v < 25 || v > 400) throw DomainException('peso fuori scala: $v');
    return Kilograms._((v * 100).round() / 100);
  }
}

/// 0–100. Non è una probabilità: è un punteggio composito calibrato (§9).
class Confidence {
  final int value;
  const Confidence._(this.value);

  factory Confidence.of(num v) => Confidence._(v.clamp(0, 100).round());

  double get fraction => value / 100;

  /// Fattore di contrazione del controller: mai zero, mai pieno.
  double get shrinkFactor => 0.30 + 0.70 * fraction;
}

class MacroSplit {
  final int proteinG;
  final int fatG;
  final int carbG;
  const MacroSplit({required this.proteinG, required this.fatG, required this.carbG});
}

enum Regime { cut, bulk, maintenance, recomp, activityUp, activityDown }
enum Sex { male, female }
enum GoalKind { cut, bulk, maintain, recomp }
enum Experience { novice, intermediate, advanced }

// ─── Entity ───────────────────────────────────────────────────────────────────

class UserProfile {
  final String userId;
  final Sex sex;
  final int ageYears;
  final double heightCm;
  final String timezone;
  final Experience experience;
  final List<String> medicalFlags;

  const UserProfile({
    required this.userId,
    required this.sex,
    required this.ageYears,
    required this.heightCm,
    required this.timezone,
    required this.experience,
    this.medicalFlags = const [],
  });
}

class Goal {
  final GoalKind kind;

  /// Percentuale del peso corporeo a settimana. Negativa in deficit.
  final double targetRatePctPerWeek;
  final int? minCalories;

  const Goal({required this.kind, required this.targetRatePctPerWeek, this.minCalories});
}

class DailyFrame {
  final String date; // 'YYYY-MM-DD' locale — mai toIso8601String()
  final int dayIndex;
  final double? weightKg;
  final double? intakeKcal;
  final double? proteinG;
  final double? carbG;
  final double? fatG;
  final double? sodiumMg;
  final int? steps;
  final double trainingLoad; // 0 nei giorni di riposo, mai null
  final int? sleepMinutes;

  const DailyFrame({
    required this.date,
    required this.dayIndex,
    this.weightKg,
    this.intakeKcal,
    this.proteinG,
    this.carbG,
    this.fatG,
    this.sodiumMg,
    this.steps,
    this.trainingLoad = 0,
    this.sleepMinutes,
  });
}

class TdeeEstimate {
  final String date;
  final Kcal tdee;
  final double tdeeStdDev;
  final Kilograms trendWeight;
  final double fluidOffsetKg;
  final double fatMassKg;
  final Confidence confidence;

  const TdeeEstimate({
    required this.date,
    required this.tdee,
    required this.tdeeStdDev,
    required this.trendWeight,
    required this.fluidOffsetKg,
    required this.fatMassKg,
    required this.confidence,
  });

  TdeeEstimate withConfidence(Confidence c) => TdeeEstimate(
        date: date, tdee: tdee, tdeeStdDev: tdeeStdDev, trendWeight: trendWeight,
        fluidOffsetKg: fluidOffsetKg, fatMassKg: fatMassKg, confidence: c,
      );
}

class NutritionTarget {
  final String effectiveFrom;
  final Kcal calories;
  final MacroSplit macros;
  final int deltaKcal;
  final String reason; // mostrato all'utente: mai vuoto
  final Confidence confidence;

  const NutritionTarget({
    required this.effectiveFrom,
    required this.calories,
    required this.macros,
    required this.deltaKcal,
    required this.reason,
    required this.confidence,
  });
}

// ─── Domain Service: densità energetica del tessuto ───────────────────────────

class EnergyDensity {
  static const double rhoFat = 7700;
  static const double rhoLean = 1800;

  /// Partizione di Forbes: quota di grasso nella variazione di massa.
  static double forbesFatFraction(double fatMassKg) {
    final fm = math.max(fatMassKg, 1.0);
    return fm / (fm + 10.4);
  }

  /// kcal per kg di variazione di peso.
  ///
  /// Dipende dalla direzione del bilancio: in surplus con allenamento contro
  /// resistenza si deposita più massa magra, quindi ρ scende. La transizione è
  /// continua per non creare discontinuità al cambio di segno (§4.3).
  static double of(double fatMassKg, double smoothedBalanceKcal) {
    final wSurplus = 1 / (1 + math.exp(-smoothedBalanceKcal / 150));
    final p = forbesFatFraction(fatMassKg);
    final pSurplus = math.max(0.30, p * 0.80);
    final rhoDeficit = p * rhoFat + (1 - p) * rhoLean;
    final rhoSurplus = pSurplus * rhoFat + (1 - pSurplus) * rhoLean;
    final rho = (1 - wSurplus) * rhoDeficit + wSurplus * rhoSurplus;
    return rho.clamp(4000.0, 7700.0);
  }
}

// ─── Domain Service: metabolismo di riferimento ───────────────────────────────

class BasalMetabolism {
  /// Katch-McArdle — preferita quando la massa magra è nota.
  static double katchMcArdle(double leanMassKg) => 370 + 21.6 * leanMassKg;

  /// Mifflin-St Jeor — fallback senza composizione corporea.
  static double mifflinStJeor({
    required double weightKg,
    required double heightCm,
    required int ageYears,
    required Sex sex,
  }) {
    final base = 10 * weightKg + 6.25 * heightCm - 5 * ageYears;
    return sex == Sex.female ? base - 161 : base + 5;
  }

  /// Effetto termico degli alimenti, pesato per macronutriente.
  static double thermicEffect(MacroSplit m) =>
      0.25 * (m.proteinG * 4) + 0.08 * (m.carbG * 4) + 0.02 * (m.fatG * 9);
}

// ─── Domain Service: pavimenti di sicurezza ───────────────────────────────────
// Queste regole valgono qualunque cosa produca lo stimatore, incluso uno
// stimatore sperimentale in shadow mode. Vivono qui e in nessun altro posto.

class SafetyFloor {
  static const Map<Sex, double> kcalPerKg = {Sex.male: 25, Sex.female: 22};
  static const double minFatGPerKg = 0.5;

  static double calories(UserProfile profile, double weightKg, double bmr, Goal goal) {
    final byWeight = kcalPerKg[profile.sex]! * weightKg;
    final byBmr = bmr * 1.10;
    final floor = math.max(byWeight, byBmr);
    return goal.minCalories != null ? math.max(floor, goal.minCalories!.toDouble()) : floor;
  }

  /// Oltre, il surplus è quasi tutto grasso.
  static double ceiling(double tdee) => tdee + 700;

  /// Condizioni in cui il sistema non deve adattare nulla.
  static bool adaptationDisabled(UserProfile p) =>
      p.medicalFlags.any((f) => f == 'pregnancy' || f == 'breastfeeding');
}

// ─── Domain Service: distribuzione dei macronutrienti ─────────────────────────

class MacroDistributor {
  /// Ordine: proteine, poi grassi, i carboidrati prendono il resto.
  ///
  /// [previous] non è un dettaglio: quando le calorie cambiano, proteine e
  /// grassi restano fissi in grammi e il delta va tutto sui carboidrati. È ciò
  /// che rende il piano riconoscibile da una settimana all'altra (§11).
  static MacroSplit distribute({
    required Kcal calories,
    required double weightKg,
    double? leanMassKg,
    required Goal goal,
    MacroSplit? previous,
  }) {
    final kcal = calories.value;
    final ref = leanMassKg ?? weightKg * 0.80;

    final proteinPerKg = switch (goal.kind) {
      GoalKind.cut => 2.4,
      GoalKind.bulk => 1.9,
      _ => 2.1,
    };

    var proteinG = (ref * proteinPerKg).round();
    var fatG = math.max(0.6 * weightKg, (0.20 * kcal) / 9).round();

    if (previous != null) {
      final pOk = (previous.proteinG - proteinG).abs() < 0.25 * proteinG;
      final fOk = previous.fatG * 9 >= 0.15 * kcal && previous.fatG >= _minFat(weightKg);
      if (pOk) proteinG = previous.proteinG;
      if (fOk) fatG = previous.fatG;
    }

    proteinG = math.min(proteinG, (0.40 * kcal / 4).floor());
    fatG = math.min(fatG, (0.40 * kcal / 9).floor());
    fatG = math.max(fatG, _minFat(weightKg));

    var carbG = ((kcal - proteinG * 4 - fatG * 9) / 4).round();

    final carbFloor = (1.5 * weightKg).round();
    if (carbG < carbFloor) {
      final deficitKcal = (carbFloor - carbG) * 4;
      final reducible = math.max(0, fatG - _minFat(weightKg));
      final cut = math.min(reducible, (deficitKcal / 9).floor());
      fatG -= cut;
      carbG = ((kcal - proteinG * 4 - fatG * 9) / 4).round();
    }

    return MacroSplit(proteinG: proteinG, fatG: fatG, carbG: math.max(0, carbG));
  }

  static int _minFat(double weightKg) => (SafetyFloor.minFatGPerKg * weightKg).round();

  /// Invariante: le kcal dei macro devono coincidere col target entro il 2%.
  static void assertConsistent(Kcal calories, MacroSplit m) {
    final fromMacros = m.proteinG * 4 + m.fatG * 9 + m.carbG * 4;
    if ((fromMacros - calories.value).abs() > 0.02 * calories.value) {
      throw DomainException('macro incoerenti: $fromMacros vs ${calories.value}');
    }
  }
}

// ─── Domain Service: classificazione del regime ───────────────────────────────

class RegimeResult {
  final Regime regime;
  final Regime candidate;
  const RegimeResult(this.regime, this.candidate);
}

class RegimeClassifier {
  /// [previousCandidate] serve per l'isteresi: un regime cambia solo se la
  /// condizione persiste per due valutazioni. Senza, il sistema oscilla ogni
  /// settimana e ogni messaggio all'utente contraddice il precedente (§8).
  static RegimeResult classify({
    required double slopePctPerWeek,
    required double balanceKcal,
    double? fatMassDelta,
    double? leanMassDelta,
    required double stepsZScore,
    Regime? previous,
    Regime? previousCandidate,
  }) {
    final Regime candidate;
    if (stepsZScore.abs() > 2) {
      candidate = stepsZScore > 0 ? Regime.activityUp : Regime.activityDown;
    } else if (slopePctPerWeek <= -0.25 && balanceKcal < -150) {
      candidate = Regime.cut;
    } else if (slopePctPerWeek >= 0.15 && balanceKcal > 150) {
      candidate = Regime.bulk;
    } else if (slopePctPerWeek.abs() < 0.15 &&
        fatMassDelta != null && leanMassDelta != null &&
        fatMassDelta < 0 && leanMassDelta > 0) {
      // senza dati di composizione la recomp NON è distinguibile dal
      // mantenimento: dichiararla comunque significherebbe inventare
      candidate = Regime.recomp;
    } else {
      candidate = Regime.maintenance;
    }

    final confirmed = candidate == previousCandidate ? candidate : (previous ?? candidate);
    return RegimeResult(confirmed, candidate);
  }
}

// ─── Domain Service: punteggio di confidenza ──────────────────────────────────

class ConfidenceScorer {
  /// Media geometrica pesata, non aritmetica: un componente vicino a zero deve
  /// trascinare giù il totale. Con la media aritmetica, "nessuna pesata da due
  /// settimane" resterebbe confidenza 78% (§9).
  static Confidence score({
    required double tdeeStdDev,
    required double weightCoverage21d,
    required double intakeCoverage14d,
    required double innovationMad,
    required int daysOfHistory,
  }) {
    double clamp01(double v) => v.clamp(0.0, 1.0);

    final parts = <List<double>>[
      [clamp01(1 - (tdeeStdDev - 40) / 210), 0.35],
      [clamp01(weightCoverage21d / 0.70), 0.20],
      [clamp01(intakeCoverage14d / 0.80), 0.25],
      [1 - clamp01(innovationMad / 2), 0.10],
      [clamp01(daysOfHistory / 28), 0.10],
    ];

    var logSum = 0.0;
    for (final p in parts) {
      logSum += p[1] * math.log(math.max(p[0], 1e-6));
    }
    var score = 100 * math.exp(logSum);

    // vincoli rigidi che scavalcano il calcolo
    if (intakeCoverage14d < 0.50) score = math.min(score, 35);
    if (weightCoverage21d < 0.10) score = math.min(score, 25);
    if (daysOfHistory < 14) score = math.min(score, 50);

    return Confidence.of(score);
  }
}

// ─── Port: lo stimatore è sostituibile ────────────────────────────────────────

abstract class EstimatorState {
  int get schemaVersion;
  String get asOfDate;
  Map<String, dynamic> toJson();
}

class PriorEstimate {
  final double tdee;
  final double tdeeStdDev;
  final double weightKg;
  final double fatMassKg;
  const PriorEstimate({
    required this.tdee,
    required this.tdeeStdDev,
    required this.weightKg,
    required this.fatMassKg,
  });
}

class StepResult {
  final EstimatorState state;
  final TdeeEstimate estimate; // confidence provvisoria, assegnata dal caso d'uso
  final double? innovationZ;
  final bool outlierRejected;
  final bool changeDetected;
  const StepResult({
    required this.state,
    required this.estimate,
    this.innovationZ,
    this.outlierRejected = false,
    this.changeDetected = false,
  });
}

class Projection {
  final double weightKg;
  final List<double> intervalKg;
  final List<double> path;
  const Projection({required this.weightKg, required this.intervalKg, required this.path});
}

/// Tre firme che determinano se fra due anni si potrà cambiare motore senza
/// riscrivere l'app. I casi d'uso dipendono da questa interfaccia, mai da una
/// classe concreta.
abstract class TdeeEstimator {
  String get id;
  String get version;
  EstimatorState initialize(UserProfile profile, PriorEstimate prior);
  StepResult step(EstimatorState state, DailyFrame frame);
  Projection project(EstimatorState state, Kcal plannedKcal, int days);
}

// ─── Port: repository ─────────────────────────────────────────────────────────

abstract class DailyFrameRepository {
  Future<List<DailyFrame>> findRange(String userId, String from, String to);
  Future<String?> findLatestDate(String userId);
}

abstract class ModelStateRepository {
  Future<EstimatorState?> loadCurrent(String userId);
  Future<EstimatorState?> loadSnapshotBefore(String userId, String date);
  Future<void> save(String userId, EstimatorState state, {required bool isSnapshot});
}

abstract class EstimateRepository {
  Future<void> save(String userId, TdeeEstimate estimate);
  Future<List<TdeeEstimate>> findRange(String userId, String from, String to);
}

abstract class TargetRepository {
  Future<NutritionTarget?> loadCurrent(String userId);
  Future<List<NutritionTarget>> loadHistory(String userId, int weeks);
  Future<void> save(String userId, NutritionTarget target);
}

abstract class ProfileRepository {
  Future<UserProfile> load(String userId);
  Future<Goal> loadGoal(String userId);
}

abstract class EventPublisher {
  Future<void> publish(String type, String userId, Map<String, dynamic> payload);
}
