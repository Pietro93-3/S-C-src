// ─── INFRASTRUCTURE / ESTIMATOR ───────────────────────────────────────────────
// Implementazione della porta TdeeEstimator con un modello a stati a tre
// componenti [L, G, E]. È l'unico file che conosce il filtro di Kalman.
//
// Riferimento matematico: README §4.

import 'dart:math' as math;
import 'domain.dart';

// ─── algebra minima 3×3 ───────────────────────────────────────────────────────

typedef Mat3 = List<List<double>>;
typedef Vec3 = List<double>;

Mat3 _matMul(Mat3 a, Mat3 b) => List.generate(
    3, (i) => List.generate(3, (j) {
      var s = 0.0;
      for (var k = 0; k < 3; k++) s += a[i][k] * b[k][j];
      return s;
    }));

Mat3 _transpose(Mat3 a) => List.generate(3, (i) => List.generate(3, (j) => a[j][i]));

Mat3 _matAdd(Mat3 a, Mat3 b) =>
    List.generate(3, (i) => List.generate(3, (j) => a[i][j] + b[i][j]));

Vec3 _matVec(Mat3 a, Vec3 x) => List.generate(3, (i) {
      var s = 0.0;
      for (var k = 0; k < 3; k++) s += a[i][k] * x[k];
      return s;
    });

/// Risimmetrizza la covarianza. Non è pedanteria: gli update di Kalman in
/// aritmetica a precisione finita perdono la simmetria dopo qualche migliaio di
/// iterazioni, e il guasto si manifesta dopo mesi, in produzione, su un utente
/// solo (README §21).
Mat3 _symmetrize(Mat3 p) =>
    List.generate(3, (i) => List.generate(3, (j) => (p[i][j] + p[j][i]) / 2));

// ─── parametri ────────────────────────────────────────────────────────────────

class FilterTuning {
  /// ritorno alla media del compartimento fluidi: 0,70 ≈ emivita 2 giorni
  final double phi;

  /// incertezza sul bilancio, assorbe l'errore di riporto delle calorie
  final double sdL;

  /// ampiezza delle escursioni idriche non spiegate
  final double sdG;

  /// deriva del metabolismo: 9 kcal/giorno ⇒ ~49 kcal al mese
  final double sdE;

  /// rumore di misura della bilancia
  final double sdY;

  final double huberC;

  /// soglia di rifiuto: alta di proposito, un cambio vero non va scartato
  final double rejectC;

  final double cusumK;
  final double cusumH;
  final double boostFactor;
  final int boostDays;

  const FilterTuning({
    this.phi = 0.70, this.sdL = 0.05, this.sdG = 0.20, this.sdE = 9, this.sdY = 0.13,
    this.huberC = 2.5, this.rejectC = 6,
    this.cusumK = 0.30, this.cusumH = 3.0, this.boostFactor = 30, this.boostDays = 7,
  });
}

class KalmanState implements EstimatorState {
  @override
  final int schemaVersion;
  @override
  String asOfDate;

  Vec3 x; // [L, G, E]
  Mat3 p;
  double fatMassKg;
  double cusumPos;
  double cusumNeg;
  int boostDaysLeft;
  double? stepsRef;
  int stepsSeen;
  double stepsSum;
  double? stepsEwma;
  double kappaKcalPerStep; // appreso (§12.2)
  double betaCarbKgPerG;   // appreso (§12.1)
  double balanceEwma;
  double intakeEwma;
  double carbEwma;
  List<double> innovations;

  KalmanState({
    this.schemaVersion = 1,
    this.asOfDate = '',
    required this.x,
    required this.p,
    required this.fatMassKg,
    this.cusumPos = 0,
    this.cusumNeg = 0,
    this.boostDaysLeft = 0,
    this.stepsRef,
    this.stepsSeen = 0,
    this.stepsSum = 0,
    this.stepsEwma,
    required this.kappaKcalPerStep,
    this.betaCarbKgPerG = 0.0015,
    this.balanceEwma = 0,
    required this.intakeEwma,
    this.carbEwma = 250,
    List<double>? innovations,
  }) : innovations = innovations ?? <double>[];

  KalmanState copy() => KalmanState(
        schemaVersion: schemaVersion, asOfDate: asOfDate,
        x: List<double>.from(x), p: p.map((r) => List<double>.from(r)).toList(),
        fatMassKg: fatMassKg, cusumPos: cusumPos, cusumNeg: cusumNeg,
        boostDaysLeft: boostDaysLeft, stepsRef: stepsRef, stepsSeen: stepsSeen,
        stepsSum: stepsSum, stepsEwma: stepsEwma, kappaKcalPerStep: kappaKcalPerStep,
        betaCarbKgPerG: betaCarbKgPerG, balanceEwma: balanceEwma,
        intakeEwma: intakeEwma, carbEwma: carbEwma,
        innovations: List<double>.from(innovations),
      );

  @override
  Map<String, dynamic> toJson() => {
        'schemaVersion': schemaVersion, 'asOfDate': asOfDate, 'x': x, 'P': p,
        'fatMassKg': fatMassKg, 'cusumPos': cusumPos, 'cusumNeg': cusumNeg,
        'boostDaysLeft': boostDaysLeft, 'stepsRef': stepsRef, 'stepsSeen': stepsSeen,
        'stepsSum': stepsSum, 'stepsEwma': stepsEwma,
        'kappaKcalPerStep': kappaKcalPerStep, 'betaCarbKgPerG': betaCarbKgPerG,
        'balanceEwma': balanceEwma, 'intakeEwma': intakeEwma, 'carbEwma': carbEwma,
        'innovations': innovations,
      };

  static KalmanState fromJson(Map<String, dynamic> j) => KalmanState(
        schemaVersion: j['schemaVersion'] as int,
        asOfDate: j['asOfDate'] as String,
        x: (j['x'] as List).map((e) => (e as num).toDouble()).toList(),
        p: (j['P'] as List)
            .map((r) => (r as List).map((e) => (e as num).toDouble()).toList())
            .toList(),
        fatMassKg: (j['fatMassKg'] as num).toDouble(),
        cusumPos: (j['cusumPos'] as num).toDouble(),
        cusumNeg: (j['cusumNeg'] as num).toDouble(),
        boostDaysLeft: j['boostDaysLeft'] as int,
        stepsRef: (j['stepsRef'] as num?)?.toDouble(),
        stepsSeen: j['stepsSeen'] as int,
        stepsSum: (j['stepsSum'] as num).toDouble(),
        stepsEwma: (j['stepsEwma'] as num?)?.toDouble(),
        kappaKcalPerStep: (j['kappaKcalPerStep'] as num).toDouble(),
        betaCarbKgPerG: (j['betaCarbKgPerG'] as num).toDouble(),
        balanceEwma: (j['balanceEwma'] as num).toDouble(),
        intakeEwma: (j['intakeEwma'] as num).toDouble(),
        carbEwma: (j['carbEwma'] as num).toDouble(),
        innovations: (j['innovations'] as List).map((e) => (e as num).toDouble()).toList(),
      );
}

class StateSpaceTdeeEstimator implements TdeeEstimator {
  @override
  final String id = 'state_space_v1';
  @override
  final String version = 'kf-3s-1.2.0';

  final FilterTuning tuning;
  const StateSpaceTdeeEstimator({this.tuning = const FilterTuning()});

  @override
  EstimatorState initialize(UserProfile profile, PriorEstimate prior) => KalmanState(
        x: [prior.weightKg, 0, prior.tdee],
        // la varianza iniziale su E è il prior della formula predittiva: il
        // passaggio a "data-driven" è la sua contrazione, non una soglia (§1)
        p: [
          [0.25, 0, 0],
          [0, 0.25, 0],
          [0, 0, prior.tdeeStdDev * prior.tdeeStdDev],
        ],
        fatMassKg: prior.fatMassKg,
        kappaKcalPerStep: 0.00055 * prior.weightKg,
        intakeEwma: prior.tdee,
      );

  @override
  StepResult step(EstimatorState state, DailyFrame frame) {
    final t = tuning;
    final s = (state as KalmanState).copy();

    // ── ingressi ──────────────────────────────────────────────────────────────
    final intakeImputed = frame.intakeKcal == null;
    final intake = intakeImputed ? s.intakeEwma : frame.intakeKcal!;
    if (!intakeImputed) s.intakeEwma = 0.85 * s.intakeEwma + 0.15 * intake;

    final carbs = frame.carbG ?? s.carbEwma;
    final carbPrev = s.carbEwma;
    s.carbEwma = 0.97 * s.carbEwma + 0.03 * carbs;

    // riferimento passi: media dei primi 14 giorni, poi congelato. Se seguisse
    // i passi correnti, la covariata si annullerebbe proprio quando serve.
    if (frame.steps != null) {
      s.stepsSeen += 1;
      s.stepsSum += frame.steps!;
      s.stepsEwma = s.stepsEwma == null
          ? frame.steps!.toDouble()
          : 0.8 * s.stepsEwma! + 0.2 * frame.steps!;
      if (s.stepsRef == null && s.stepsSeen >= 14) s.stepsRef = s.stepsSum / s.stepsSeen;
    }
    final activityDev = (s.stepsRef != null && frame.steps != null)
        ? s.kappaKcalPerStep * (frame.steps! - s.stepsRef!)
        : 0.0;

    // ── densità energetica, dipendente dalla direzione del bilancio ───────────
    final rho = EnergyDensity.of(s.fatMassKg, s.balanceEwma);

    // ── predizione ────────────────────────────────────────────────────────────
    final f = <List<double>>[
      [1, 0, -1 / rho],
      [0, t.phi, 0],
      [0, 0, 1],
    ];
    final u = <double>[
      (intake - activityDev) / rho,
      s.betaCarbKgPerG * (carbs - carbPrev),
      0,
    ];

    // l'incertezza sull'ingresso va in Q: le calorie riportate hanno un errore
    // di 150-250 kcal/giorno, e ignorarlo produce un filtro troppo sicuro di sé
    var qL = t.sdL * t.sdL;
    if (intakeImputed) qL += math.pow(350 / rho, 2).toDouble();
    if (frame.steps == null && s.stepsRef != null) qL += math.pow(120 / rho, 2).toDouble();

    var qE = intakeImputed ? math.pow(t.sdE * 0.3, 2).toDouble() : t.sdE * t.sdE;
    if (s.boostDaysLeft > 0) {
      qE *= t.boostFactor;
      s.boostDaysLeft -= 1;
    }

    final lPrev = s.x[0];
    final predicted = _matVec(f, s.x);
    s.x = [predicted[0] + u[0], predicted[1] + u[1], predicted[2] + u[2]];
    s.p = _symmetrize(_matAdd(_matMul(_matMul(f, s.p), _transpose(f)), [
      [qL, 0, 0],
      [0, t.sdG * t.sdG, 0],
      [0, 0, qE],
    ]));

    // ── correzione robusta ────────────────────────────────────────────────────
    double? z;
    var rejected = false;
    var changeDetected = false;

    if (frame.weightKg != null) {
      final nu = frame.weightKg! - (s.x[0] + s.x[1]);
      final hp = List<double>.generate(3, (j) => s.p[0][j] + s.p[1][j]);
      final base = hp[0] + hp[1];
      z = nu / math.sqrt(base + t.sdY * t.sdY);

      if (z.abs() > t.rejectC) {
        rejected = true; // errore grossolano: si registra, non si applica
      } else {
        // downweighting invece di clipping del valore: evita il bias
        // sistematico quando gli outlier sono unilaterali, e nel peso lo sono
        var rEff = t.sdY * t.sdY;
        if (z.abs() > t.huberC) rEff *= math.pow(z.abs() / t.huberC, 2).toDouble();
        final sInn = base + rEff;
        final pHt = <double>[
          s.p[0][0] + s.p[0][1],
          s.p[1][0] + s.p[1][1],
          s.p[2][0] + s.p[2][1],
        ];
        final k = pHt.map((v) => v / sInn).toList();

        s.x = [s.x[0] + k[0] * nu, s.x[1] + k[1] * nu, s.x[2] + k[2] * nu];
        s.p = _symmetrize(List.generate(
            3, (i) => List.generate(3, (j) => s.p[i][j] - k[i] * hp[j])));

        changeDetected = _updateCusum(s, z.clamp(-3.0, 3.0));
        s.innovations.add(z);
        if (s.innovations.length > 30) s.innovations.removeAt(0);
      }
    }

    // ── propagazione della massa grassa ───────────────────────────────────────
    // seguire la partizione di Forbes invece di assumere una percentuale fissa:
    // altrimenti ρ deriva proprio mentre il peso cambia (§4.3)
    final dL = s.x[0] - lPrev;
    final inSurplus = s.balanceEwma > 0;
    final pFat = (EnergyDensity.forbesFatFraction(s.fatMassKg) * (inSurplus ? 0.8 : 1.0))
        .clamp(0.25, 0.95);
    s.fatMassKg = math.max(3, s.fatMassKg + pFat * dL);
    s.balanceEwma = 0.90 * s.balanceEwma + 0.10 * (intake - activityDev - s.x[2]);
    s.asOfDate = frame.date;

    _assertHealthy(s);

    final currentActivityDev = (s.stepsRef != null && s.stepsEwma != null)
        ? s.kappaKcalPerStep * (s.stepsEwma! - s.stepsRef!)
        : 0.0;

    return StepResult(
      state: s,
      estimate: TdeeEstimate(
        date: frame.date,
        tdee: Kcal.of(s.x[2] + currentActivityDev),
        tdeeStdDev: math.sqrt(s.p[2][2]),
        trendWeight: Kilograms.of(s.x[0]),
        fluidOffsetKg: s.x[1],
        fatMassKg: s.fatMassKg,
        confidence: Confidence.of(50), // assegnata dal caso d'uso
      ),
      innovationZ: z,
      outlierRejected: rejected,
      changeDetected: changeDetected,
    );
  }

  /// CUSUM bilaterale: guarda la *persistenza del segno* delle innovazioni, non
  /// la loro ampiezza. È ciò che distingue un outlier (grande, isolato) da un
  /// cambiamento vero che inizia (piccolo, ripetuto) — README §6.
  bool _updateCusum(KalmanState s, double z) {
    s.cusumPos = math.max(0, s.cusumPos + z - tuning.cusumK);
    s.cusumNeg = math.max(0, s.cusumNeg - z - tuning.cusumK);
    if (s.cusumPos > tuning.cusumH || s.cusumNeg > tuning.cusumH) {
      s.boostDaysLeft = tuning.boostDays;
      s.cusumPos = 0;
      s.cusumNeg = 0;
      return true;
    }
    return false;
  }

  /// Saturazioni fisiologiche: se scattano, lo stato è corrotto (§21).
  void _assertHealthy(KalmanState s) {
    if (!s.x[0].isFinite || !s.x[2].isFinite) {
      throw StateError('stato del filtro non finito');
    }
    s.x[2] = s.x[2].clamp(800.0, 8000.0);
    s.x[1] = s.x[1].clamp(-5.0, 5.0);
    for (var i = 0; i < 3; i++) {
      if (s.p[i][i] < 0) s.p[i][i] = 1e-6;
    }
  }

  @override
  Projection project(EstimatorState state, Kcal plannedKcal, int days) {
    final s = state as KalmanState;
    var w = s.x[0];
    var e = s.x[2];
    var fm = s.fatMassKg;
    var balance = s.balanceEwma;
    final path = <double>[];

    for (var i = 1; i <= days; i++) {
      final rho = EnergyDensity.of(fm, balance);
      final dW = (plannedKcal.value - e) / rho;
      w += dW;
      fm = math.max(3, fm + EnergyDensity.forbesFatFraction(fm) * dW);
      // il dispendio segue la massa: ~22 kcal/giorno per kg
      e += 22 * dW;
      // adattamento atteso in deficit prolungato: satura all'8% con τ ≈ 60 giorni
      if (plannedKcal.value < e) e -= (0.08 * e) * (1 / 60) * math.exp(-i / 60);
      balance = 0.9 * balance + 0.1 * (plannedKcal.value - e);
      path.add(w);
    }

    // l'incertezza sul peso futuro cresce con √giorni attraverso quella su E
    final sdW = (math.sqrt(days) * math.sqrt(s.p[2][2])) / 5500;
    return Projection(
      weightKg: w,
      intervalKg: [w - 1.28 * sdW, w + 1.28 * sdW], // 80%
      path: path,
    );
  }

  /// MAD delle innovazioni: alimenta il punteggio di confidenza (§9).
  static double innovationMad(EstimatorState state) {
    final zs = (state as KalmanState).innovations;
    if (zs.length < 5) return 0;
    final sorted = List<double>.from(zs)..sort();
    final med = sorted[sorted.length ~/ 2];
    final dev = zs.map((v) => (v - med).abs()).toList()..sort();
    return 1.4826 * dev[dev.length ~/ 2];
  }
}

// ─── Registro: sostituire il motore senza toccare i casi d'uso ────────────────

class EstimatorRegistry {
  final Map<String, TdeeEstimator> _estimators = {};

  EstimatorRegistry register(TdeeEstimator e) {
    _estimators[e.id] = e;
    return this;
  }

  TdeeEstimator resolve(String id) {
    final e = _estimators[id];
    if (e == null) throw StateError('stimatore sconosciuto: $id');
    return e;
  }
}

// ─── Punto di innesto per il machine learning ─────────────────────────────────
//
// Il modello a stati resta il motore; il modello ML predice il *residuo* che la
// fisica non spiega (sonno, ciclo, stagionalità). La saturazione a ±150 kcal
// non è negoziabile: garantisce che un modello mal addestrato possa degradare
// la stima, non renderla pericolosa (README §23.4).

abstract class ResidualModel {
  double predict(Map<String, double> features);
}

class HybridMlTdeeEstimator implements TdeeEstimator {
  @override
  final String id = 'hybrid_ml_v1';
  @override
  final String version = 'kf-3s+residual-0.1.0';

  static const double maxCorrection = 150;

  final StateSpaceTdeeEstimator base;
  final ResidualModel residual;
  const HybridMlTdeeEstimator(this.base, this.residual);

  @override
  EstimatorState initialize(UserProfile profile, PriorEstimate prior) =>
      base.initialize(profile, prior);

  @override
  StepResult step(EstimatorState state, DailyFrame frame) {
    final r = base.step(state, frame);
    final correction = residual.predict({
      'sleepMinutes': (frame.sleepMinutes ?? 0).toDouble(),
      'trainingLoad': frame.trainingLoad,
      'steps': (frame.steps ?? 0).toDouble(),
    }).clamp(-maxCorrection, maxCorrection);

    final e = r.estimate;
    return StepResult(
      state: r.state,
      estimate: TdeeEstimate(
        date: e.date, tdee: e.tdee.plus(correction), tdeeStdDev: e.tdeeStdDev,
        trendWeight: e.trendWeight, fluidOffsetKg: e.fluidOffsetKg,
        fatMassKg: e.fatMassKg, confidence: e.confidence,
      ),
      innovationZ: r.innovationZ,
      outlierRejected: r.outlierRejected,
      changeDetected: r.changeDetected,
    );
  }

  @override
  Projection project(EstimatorState state, Kcal plannedKcal, int days) =>
      base.project(state, plannedKcal, days);
}
