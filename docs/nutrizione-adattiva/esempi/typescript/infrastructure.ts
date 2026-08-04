// ─── INFRASTRUCTURE ───────────────────────────────────────────────────────────
// Adattatori concreti e composition root. È l'unico strato che conosce SQL,
// localStorage, scheduler e bus di eventi.

import {
  DailyFrame, DailyFrameRepository, EstimateRepository, EstimatorState,
  EventPublisher, Goal, Kcal, Kilograms, ModelStateRepository, NutritionTarget,
  ProfileRepository, TargetRepository, TdeeEstimate, UserProfile, Confidence,
} from './domain';
import { EstimatorRegistry, StateSpaceTdeeEstimator } from './estimator';
import { GetNutritionStatus, RecomputeEstimate, ReplayFrom, RunWeeklyReview, addDays } from './application';

// ─── Repository SQL ───────────────────────────────────────────────────────────

interface Sql {
  query<T>(text: string, params: unknown[]): Promise<T[]>;
}

export class SqlDailyFrameRepository implements DailyFrameRepository {
  constructor(private readonly sql: Sql) {}

  /**
   * La griglia non ha buchi: i giorni senza dati esistono come record con campi
   * nulli. È ciò che rende corretto il filtro in presenza di dati mancanti —
   * generate_series fa il lavoro nel database invece che in memoria.
   */
  async findRange(userId: string, from: string, to: string): Promise<DailyFrame[]> {
    const rows = await this.sql.query<Record<string, unknown>>(
      `WITH grid AS (
         SELECT generate_series($2::date, $3::date, '1 day')::date AS local_date
       )
       SELECT g.local_date,
              w.kg                                   AS weight_kg,
              n.kcal, n.protein_g, n.carb_g, n.fat_g, n.sodium_mg,
              n.completeness,
              a.steps, a.sleep_minutes,
              COALESCE(t.load, 0)                    AS training_load
         FROM grid g
         LEFT JOIN LATERAL (
                SELECT kg FROM weight_measurements
                 WHERE user_id = $1 AND local_date = g.local_date
                   AND superseded_by IS NULL
                 ORDER BY measured_at ASC LIMIT 1        -- la prima dopo il risveglio
              ) w ON true
         LEFT JOIN nutrition_logs n
                ON n.user_id = $1 AND n.local_date = g.local_date
         LEFT JOIN activity_days a
                ON a.user_id = $1 AND a.local_date = g.local_date
         LEFT JOIN LATERAL (
                SELECT SUM(duration_min * COALESCE(rpe, 5)) AS load
                  FROM workout_sessions
                 WHERE user_id = $1 AND local_date = g.local_date
              ) t ON true
        ORDER BY g.local_date`,
      [userId, from, to],
    );

    return rows.map((r, i) => ({
      date: String(r.local_date),
      dayIndex: i,
      weightKg: r.weight_kg === null ? null : Number(r.weight_kg),
      // un diario "parziale" non è un diario da 400 kcal: va trattato come
      // mancante, altrimenti il filtro legge un deficit che non esiste
      intakeKcal: r.completeness === 'complete' ? Number(r.kcal) : null,
      proteinG: r.protein_g === null ? null : Number(r.protein_g),
      carbG: r.carb_g === null ? null : Number(r.carb_g),
      fatG: r.fat_g === null ? null : Number(r.fat_g),
      sodiumMg: r.sodium_mg === null ? null : Number(r.sodium_mg),
      steps: r.steps === null ? null : Number(r.steps),
      trainingLoad: Number(r.training_load ?? 0),
      sleepMinutes: r.sleep_minutes === null ? null : Number(r.sleep_minutes),
    }));
  }

  async findLatestDate(userId: string): Promise<string | null> {
    const [row] = await this.sql.query<{ d: string }>(
      `SELECT MAX(local_date) AS d FROM weight_measurements
        WHERE user_id = $1 AND superseded_by IS NULL`, [userId]);
    return row?.d ?? null;
  }
}

export class SqlModelStateRepository implements ModelStateRepository {
  constructor(private readonly sql: Sql) {}

  async loadCurrent(userId: string): Promise<EstimatorState | null> {
    const [row] = await this.sql.query<{ state: EstimatorState }>(
      `SELECT state FROM model_states
        WHERE user_id = $1 AND is_snapshot = false
        ORDER BY as_of_date DESC LIMIT 1`, [userId]);
    return row?.state ?? null;
  }

  async loadSnapshotBefore(userId: string, date: string): Promise<EstimatorState | null> {
    const [row] = await this.sql.query<{ state: EstimatorState }>(
      `SELECT state FROM model_states
        WHERE user_id = $1 AND is_snapshot = true AND as_of_date < $2
        ORDER BY as_of_date DESC LIMIT 1`, [userId, date]);
    return row?.state ?? null;
  }

  async save(userId: string, state: EstimatorState, isSnapshot: boolean): Promise<void> {
    await this.sql.query(
      `INSERT INTO model_states (user_id, as_of_date, is_snapshot, schema_ver, state)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id, as_of_date, is_snapshot)
       DO UPDATE SET state = EXCLUDED.state`,
      [userId, state.asOfDate, isSnapshot, state.schemaVersion, JSON.stringify(state)]);
  }
}

// ─── Repository locale (app offline, nessun server) ───────────────────────────

export class LocalStorageModelStateRepository implements ModelStateRepository {
  private readonly prefix = 'nutri_state_';
  constructor(private readonly storage: Storage) {}

  async loadCurrent(userId: string): Promise<EstimatorState | null> {
    const raw = this.storage.getItem(`${this.prefix}${userId}_current`);
    return raw ? (JSON.parse(raw) as EstimatorState) : null;
  }

  async loadSnapshotBefore(userId: string, date: string): Promise<EstimatorState | null> {
    const raw = this.storage.getItem(`${this.prefix}${userId}_snapshots`);
    if (!raw) return null;
    const snapshots = JSON.parse(raw) as EstimatorState[];
    const before = snapshots.filter((s) => s.asOfDate < date).sort((a, b) => a.asOfDate.localeCompare(b.asOfDate));
    return before.length ? before[before.length - 1] : null;
  }

  async save(userId: string, state: EstimatorState, isSnapshot: boolean): Promise<void> {
    this.storage.setItem(`${this.prefix}${userId}_current`, JSON.stringify(state));
    if (!isSnapshot) return;
    const raw = this.storage.getItem(`${this.prefix}${userId}_snapshots`);
    const snapshots = raw ? (JSON.parse(raw) as EstimatorState[]) : [];
    snapshots.push(state);
    // il replay costa al massimo sette passi: bastano ~26 settimane di storia
    this.storage.setItem(`${this.prefix}${userId}_snapshots`,
      JSON.stringify(snapshots.slice(-26)));
  }
}

// ─── Bus di eventi ────────────────────────────────────────────────────────────

export class InMemoryEventPublisher implements EventPublisher {
  private readonly handlers = new Map<string, Array<(p: unknown) => Promise<void>>>();

  on(type: string, handler: (payload: unknown) => Promise<void>): this {
    const list = this.handlers.get(type) ?? [];
    list.push(handler);
    this.handlers.set(type, list);
    return this;
  }

  async publish(event: { type: string; userId: string; payload: unknown }): Promise<void> {
    // consegna almeno-una-volta: i consumatori devono essere idempotenti
    for (const h of this.handlers.get(event.type) ?? []) {
      try {
        await h(event.payload);
      } catch (err) {
        console.error(`consumatore fallito per ${event.type}`, err);
      }
    }
  }
}

// ─── Scheduler ────────────────────────────────────────────────────────────────

export interface Clock {
  /** Data locale 'YYYY-MM-DD' nel fuso indicato — mai UTC. */
  localDate(timezone: string): string;
}

export class NutritionScheduler {
  /** Lock per utente: due scritture concorrenti sullo stato lo corrompono. */
  private readonly locks = new Set<string>();

  constructor(
    private readonly recompute: RecomputeEstimate,
    private readonly weekly: RunWeeklyReview,
    private readonly profiles: ProfileRepository,
    private readonly frames: DailyFrameRepository,
    private readonly clock: Clock,
  ) {}

  /** 03:00 locali: margine per i diari compilati a tarda sera. */
  async dayClose(userId: string): Promise<void> {
    await this.withLock(userId, async () => {
      const profile = await this.profiles.load(userId);
      const today = this.clock.localDate(profile.timezone);
      const yesterday = addDays(today, -1);
      // recupero: se il job non è girato, si eseguono i giorni saltati in
      // ordine invece di ignorarli
      const last = await this.frames.findLatestDate(userId);
      const from = last && last < yesterday ? last : yesterday;
      await this.recompute.execute(userId, from, yesterday);
    });
  }

  async weeklyReview(userId: string): Promise<void> {
    await this.withLock(userId, async () => {
      const profile = await this.profiles.load(userId);
      await this.weekly.execute(userId, this.clock.localDate(profile.timezone));
    });
  }

  /** Debounce: chi corregge tre giorni non deve innescare tre replay. */
  async requestReplay(userId: string, fromDate: string, debounceMs = 15 * 60 * 1000): Promise<void> {
    const key = `replay:${userId}`;
    if (this.pendingReplays.has(key)) {
      const p = this.pendingReplays.get(key)!;
      p.fromDate = p.fromDate < fromDate ? p.fromDate : fromDate;
      return;
    }
    this.pendingReplays.set(key, { fromDate });
    setTimeout(async () => {
      const pending = this.pendingReplays.get(key);
      this.pendingReplays.delete(key);
      if (!pending) return;
      await this.withLock(userId, async () => {
        const profile = await this.profiles.load(userId);
        await this.recompute.execute(userId, pending.fromDate, this.clock.localDate(profile.timezone));
      });
    }, debounceMs);
  }

  private readonly pendingReplays = new Map<string, { fromDate: string }>();

  private async withLock(userId: string, fn: () => Promise<void>): Promise<void> {
    if (this.locks.has(userId)) return;
    this.locks.add(userId);
    try { await fn(); } finally { this.locks.delete(userId); }
  }
}

// ─── Composition root ─────────────────────────────────────────────────────────

export interface Container {
  recompute: RecomputeEstimate;
  weeklyReview: RunWeeklyReview;
  status: GetNutritionStatus;
  replay: ReplayFrom;
  scheduler: NutritionScheduler;
}

export function buildContainer(deps: {
  sql: Sql;
  clock: Clock;
  estimatorId?: string;
  estimates: EstimateRepository;
  targets: TargetRepository;
  profiles: ProfileRepository;
}): Container {
  const registry = new EstimatorRegistry().register(new StateSpaceTdeeEstimator());
  const estimator = registry.resolve(deps.estimatorId ?? 'state_space_v1');

  const frames = new SqlDailyFrameRepository(deps.sql);
  const states = new SqlModelStateRepository(deps.sql);
  const events = new InMemoryEventPublisher();

  const recompute = new RecomputeEstimate(frames, states, deps.estimates, deps.profiles, estimator, events);
  const weeklyReview = new RunWeeklyReview(deps.estimates, deps.targets, deps.profiles, events);
  const status = new GetNutritionStatus(deps.estimates, deps.targets, states, frames, deps.profiles, estimator);
  const replay = new ReplayFrom(recompute);
  const scheduler = new NutritionScheduler(recompute, weeklyReview, deps.profiles, frames, deps.clock);

  // un dato arrivato in ritardo innesca un replay, non un update in avanti
  events.on('weight.logged', async (p) => {
    const { userId, date } = p as { userId: string; date: string };
    const today = deps.clock.localDate('Europe/Rome');
    if (date < today) await scheduler.requestReplay(userId, date);
  });

  return { recompute, weeklyReview, status, replay, scheduler };
}
