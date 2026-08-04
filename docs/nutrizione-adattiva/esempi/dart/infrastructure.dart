// ─── INFRASTRUCTURE ───────────────────────────────────────────────────────────
// Adattatori concreti e composition root per un'app Flutter.
// È l'unico strato che conosce SQLite, SharedPreferences e scheduler.

import 'dart:async';
import 'dart:convert';
import 'domain.dart';
import 'estimator.dart';
import 'application.dart';

// ─── Repository locale su SQLite ──────────────────────────────────────────────

/// Interfaccia minima per non legare l'esempio a un package specifico
/// (sqflite, drift, …).
abstract class Database {
  Future<List<Map<String, Object?>>> rawQuery(String sql, [List<Object?> args]);
  Future<void> execute(String sql, [List<Object?> args]);
}

class SqliteDailyFrameRepository implements DailyFrameRepository {
  final Database db;
  const SqliteDailyFrameRepository(this.db);

  /// La griglia non ha buchi: i giorni senza dati esistono come record con
  /// campi nulli. SQLite non ha generate_series, quindi la griglia si costruisce
  /// in Dart e i dati si innestano sopra.
  @override
  Future<List<DailyFrame>> findRange(String userId, String from, String to) async {
    final rows = await db.rawQuery('''
      SELECT d.local_date,
             (SELECT kg FROM weight_measurements w
               WHERE w.user_id = ?1 AND w.local_date = d.local_date
                 AND w.superseded_by IS NULL
               ORDER BY w.measured_at ASC LIMIT 1)          AS weight_kg,
             n.kcal, n.protein_g, n.carb_g, n.fat_g, n.sodium_mg, n.completeness,
             a.steps, a.sleep_minutes,
             COALESCE((SELECT SUM(duration_min * COALESCE(rpe, 5))
                         FROM workout_sessions s
                        WHERE s.user_id = ?1 AND s.local_date = d.local_date), 0)
                                                            AS training_load
        FROM (SELECT DISTINCT local_date FROM daily_dates
               WHERE local_date BETWEEN ?2 AND ?3) d
        LEFT JOIN nutrition_logs n ON n.user_id = ?1 AND n.local_date = d.local_date
        LEFT JOIN activity_days  a ON a.user_id = ?1 AND a.local_date = d.local_date
       ORDER BY d.local_date
    ''', [userId, from, to]);

    final byDate = {for (final r in rows) r['local_date'] as String: r};
    final frames = <DailyFrame>[];
    var cursor = from;
    var index = 0;

    while (cursor.compareTo(to) <= 0) {
      final r = byDate[cursor];
      frames.add(DailyFrame(
        date: cursor,
        dayIndex: index++,
        weightKg: (r?['weight_kg'] as num?)?.toDouble(),
        // un diario "parziale" non è un diario da 400 kcal: va trattato come
        // mancante, altrimenti il filtro legge un deficit che non esiste
        intakeKcal: r?['completeness'] == 'complete' ? (r?['kcal'] as num?)?.toDouble() : null,
        proteinG: (r?['protein_g'] as num?)?.toDouble(),
        carbG: (r?['carb_g'] as num?)?.toDouble(),
        fatG: (r?['fat_g'] as num?)?.toDouble(),
        sodiumMg: (r?['sodium_mg'] as num?)?.toDouble(),
        steps: (r?['steps'] as num?)?.toInt(),
        trainingLoad: (r?['training_load'] as num?)?.toDouble() ?? 0,
        sleepMinutes: (r?['sleep_minutes'] as num?)?.toInt(),
      ));
      cursor = addDays(cursor, 1);
    }
    return frames;
  }

  @override
  Future<String?> findLatestDate(String userId) async {
    final rows = await db.rawQuery(
      'SELECT MAX(local_date) AS d FROM weight_measurements '
      'WHERE user_id = ? AND superseded_by IS NULL',
      [userId],
    );
    return rows.isEmpty ? null : rows.first['d'] as String?;
  }
}

class SqliteModelStateRepository implements ModelStateRepository {
  final Database db;
  const SqliteModelStateRepository(this.db);

  @override
  Future<EstimatorState?> loadCurrent(String userId) async {
    final rows = await db.rawQuery(
      'SELECT state FROM model_states WHERE user_id = ? AND is_snapshot = 0 '
      'ORDER BY as_of_date DESC LIMIT 1',
      [userId],
    );
    if (rows.isEmpty) return null;
    return KalmanState.fromJson(jsonDecode(rows.first['state'] as String) as Map<String, dynamic>);
  }

  @override
  Future<EstimatorState?> loadSnapshotBefore(String userId, String date) async {
    final rows = await db.rawQuery(
      'SELECT state FROM model_states WHERE user_id = ? AND is_snapshot = 1 '
      'AND as_of_date < ? ORDER BY as_of_date DESC LIMIT 1',
      [userId, date],
    );
    if (rows.isEmpty) return null;
    return KalmanState.fromJson(jsonDecode(rows.first['state'] as String) as Map<String, dynamic>);
  }

  @override
  Future<void> save(String userId, EstimatorState state, {required bool isSnapshot}) =>
      db.execute(
        'INSERT INTO model_states (user_id, as_of_date, is_snapshot, schema_ver, state) '
        'VALUES (?, ?, ?, ?, ?) '
        'ON CONFLICT(user_id, as_of_date, is_snapshot) DO UPDATE SET state = excluded.state',
        [userId, state.asOfDate, isSnapshot ? 1 : 0, state.schemaVersion,
         jsonEncode(state.toJson())],
      );
}

// ─── Bus di eventi ────────────────────────────────────────────────────────────

class InMemoryEventPublisher implements EventPublisher {
  final Map<String, List<Future<void> Function(String, Map<String, dynamic>)>> _handlers = {};

  void on(String type, Future<void> Function(String userId, Map<String, dynamic>) handler) {
    _handlers.putIfAbsent(type, () => []).add(handler);
  }

  @override
  Future<void> publish(String type, String userId, Map<String, dynamic> payload) async {
    // consegna almeno-una-volta: i consumatori devono essere idempotenti
    for (final h in _handlers[type] ?? const []) {
      try {
        await h(userId, payload);
      } catch (e) {
        // un consumatore rotto non deve fermare la pipeline
        // ignore: avoid_print
        print('consumatore fallito per $type: $e');
      }
    }
  }
}

// ─── Scheduler ────────────────────────────────────────────────────────────────

abstract class Clock {
  /// Data locale 'YYYY-MM-DD' nel fuso indicato — mai UTC.
  String localDate(String timezone);
}

class SystemClock implements Clock {
  const SystemClock();

  @override
  String localDate(String timezone) {
    // In produzione: package:timezone per rispettare il fuso del profilo,
    // non quello del dispositivo (l'utente in viaggio non cambia giornata).
    final now = DateTime.now();
    final two = (int n) => n.toString().padLeft(2, '0');
    return '${now.year}-${two(now.month)}-${two(now.day)}';
  }
}

class NutritionScheduler {
  final RecomputeEstimate recompute;
  final RunWeeklyReview weekly;
  final ProfileRepository profiles;
  final DailyFrameRepository frames;
  final Clock clock;

  /// Lock per utente: due scritture concorrenti sullo stato lo corrompono.
  final Set<String> _locks = {};
  final Map<String, Timer> _pendingReplays = {};
  final Map<String, String> _replayFrom = {};

  NutritionScheduler({
    required this.recompute,
    required this.weekly,
    required this.profiles,
    required this.frames,
    required this.clock,
  });

  /// 03:00 locali: margine per i diari compilati a tarda sera.
  Future<void> dayClose(String userId) => _withLock(userId, () async {
        final profile = await profiles.load(userId);
        final today = clock.localDate(profile.timezone);
        final yesterday = addDays(today, -1);
        // recupero: se il job non è girato, si eseguono i giorni saltati in
        // ordine invece di ignorarli
        final last = await frames.findLatestDate(userId);
        final from = (last != null && last.compareTo(yesterday) < 0) ? last : yesterday;
        await recompute.execute(userId, from, yesterday);
      });

  Future<void> weeklyReview(String userId) => _withLock(userId, () async {
        final profile = await profiles.load(userId);
        await weekly.execute(userId, clock.localDate(profile.timezone));
      });

  /// Debounce: chi corregge tre giorni non deve innescare tre replay.
  void requestReplay(String userId, String fromDate,
      {Duration debounce = const Duration(minutes: 15)}) {
    final existing = _replayFrom[userId];
    _replayFrom[userId] =
        existing == null || fromDate.compareTo(existing) < 0 ? fromDate : existing;

    _pendingReplays[userId]?.cancel();
    _pendingReplays[userId] = Timer(debounce, () async {
      final from = _replayFrom.remove(userId);
      _pendingReplays.remove(userId);
      if (from == null) return;
      await _withLock(userId, () async {
        final profile = await profiles.load(userId);
        await recompute.execute(userId, from, clock.localDate(profile.timezone));
      });
    });
  }

  Future<void> _withLock(String userId, Future<void> Function() fn) async {
    if (_locks.contains(userId)) return;
    _locks.add(userId);
    try {
      await fn();
    } finally {
      _locks.remove(userId);
    }
  }

  void dispose() {
    for (final t in _pendingReplays.values) {
      t.cancel();
    }
    _pendingReplays.clear();
  }
}

// ─── Composition root ─────────────────────────────────────────────────────────

class NutritionContainer {
  final RecomputeEstimate recompute;
  final RunWeeklyReview weeklyReview;
  final GetNutritionStatus status;
  final ReplayFrom replay;
  final NutritionScheduler scheduler;
  final InMemoryEventPublisher events;

  const NutritionContainer({
    required this.recompute,
    required this.weeklyReview,
    required this.status,
    required this.replay,
    required this.scheduler,
    required this.events,
  });

  static NutritionContainer build({
    required Database db,
    required EstimateRepository estimates,
    required TargetRepository targets,
    required ProfileRepository profiles,
    Clock clock = const SystemClock(),
    String estimatorId = 'state_space_v1',
  }) {
    final registry = EstimatorRegistry()..register(const StateSpaceTdeeEstimator());
    final estimator = registry.resolve(estimatorId);

    final frames = SqliteDailyFrameRepository(db);
    final states = SqliteModelStateRepository(db);
    final events = InMemoryEventPublisher();

    final recompute = RecomputeEstimate(
      frames: frames, states: states, estimates: estimates,
      profiles: profiles, estimator: estimator, events: events,
    );
    final weeklyReview = RunWeeklyReview(
      estimates: estimates, targets: targets, profiles: profiles, events: events,
    );
    final status = GetNutritionStatus(
      estimates: estimates, targets: targets, states: states,
      frames: frames, estimator: estimator,
    );
    final scheduler = NutritionScheduler(
      recompute: recompute, weekly: weeklyReview,
      profiles: profiles, frames: frames, clock: clock,
    );

    // un dato arrivato in ritardo innesca un replay, non un update in avanti
    events.on('weight.logged', (userId, payload) async {
      final date = payload['date'] as String;
      if (date.compareTo(clock.localDate('Europe/Rome')) < 0) {
        scheduler.requestReplay(userId, date);
      }
    });

    return NutritionContainer(
      recompute: recompute, weeklyReview: weeklyReview, status: status,
      replay: ReplayFrom(recompute), scheduler: scheduler, events: events,
    );
  }
}
