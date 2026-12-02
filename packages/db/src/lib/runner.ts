import pg from 'pg';
import { MigrationLockTimeoutError, SchemaNotReadyError } from './errors.js';
import type { Backup, BackupResult } from './pg-dump.js';
import {
  consoleLogger,
  type MigrationLogger,
  type MigrationStep,
  type MigrationStepStatus,
} from './steps.js';

/**
 * Session-level advisory lock key (two-int form: 'VXOS', 1). The two-int key space never
 * overlaps the bigint one, so pg-boss's own locks cannot collide with it.
 */
const LOCK_KEY = [0x5658_4f53, 1] as const;

export interface RunMigrationsOptions {
  databaseUrl: string;
  /** Applied in this order, all under one lock. */
  steps: MigrationStep[];
  /** `null` turns the pre-migration backup off (VECTORA_MIGRATE_BACKUP=off). */
  backup: Backup | null;
  /** How long to wait for another process holding the lock. Default 10 min. */
  lockTimeoutMs?: number;
  lockPollMs?: number;
  /** How often to repeat "still waiting" while the lock is held elsewhere. Default 15 s. */
  progressIntervalMs?: number;
  logger?: MigrationLogger;
}

export interface MigrationReport {
  /** Status of every step before this run. */
  before: MigrationStepStatus[];
  applied: string[];
  backup: BackupResult | null;
  lockWaitMs: number;
  migrateMs: number;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const PROGRESS_INTERVAL_MS = 15_000;

/**
 * "still waiting (N s of M s)" once every `intervalMs` of a wait that started at `started`, so a
 * long wait shows up in the logs instead of looking like a hang; `null` between reports.
 */
function waitProgress(
  started: number,
  timeoutMs: number,
  intervalMs: number,
): () => string | null {
  const interval = Math.max(1, intervalMs);
  let next = interval;
  return () => {
    const elapsed = Date.now() - started;
    if (elapsed < next) return null;
    next = (Math.floor(elapsed / interval) + 1) * interval;
    return `still waiting (${Math.round(elapsed / 1000)} s of ${Math.round(timeoutMs / 1000)} s)`;
  };
}

function describe(status: MigrationStepStatus): string {
  return `${status.step} ${status.current ?? 'none'} → ${status.target}`;
}

async function connect(databaseUrl: string, name: string): Promise<pg.Client> {
  // A dedicated connection, not a pool: the advisory lock belongs to this session.
  const client = new pg.Client({
    connectionString: databaseUrl,
    application_name: name,
  });
  // Connection errors after connect() would otherwise crash the process unhandled.
  client.on('error', () => undefined);
  await client.connect();
  return client;
}

async function statuses(
  client: pg.ClientBase,
  steps: MigrationStep[],
): Promise<MigrationStepStatus[]> {
  const result: MigrationStepStatus[] = [];
  for (const step of steps) result.push(await step.status(client));
  return result;
}

/** Tables, views, sequences… outside the system schemas: data a backup must not skip. */
async function hasUserObjects(client: pg.ClientBase): Promise<boolean> {
  const { rows } = await client.query<{ found: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname NOT IN ('pg_catalog', 'information_schema')
         AND left(n.nspname, 3) <> 'pg_'
     ) AS found`,
  );
  return rows[0]?.found ?? true;
}

async function acquireLock(
  client: pg.ClientBase,
  timeoutMs: number,
  pollMs: number,
  progressIntervalMs: number,
  logger: MigrationLogger,
): Promise<number> {
  const started = Date.now();
  const progress = waitProgress(started, timeoutMs, progressIntervalMs);
  let announced = false;
  for (;;) {
    const { rows } = await client.query<{ locked: boolean }>(
      'SELECT pg_try_advisory_lock($1, $2) AS locked',
      [...LOCK_KEY],
    );
    if (rows[0]?.locked) return Date.now() - started;
    if (Date.now() - started >= timeoutMs) {
      throw new MigrationLockTimeoutError(
        `Another Vectora process has been migrating the database for more than ${Math.round(timeoutMs / 1000)} s. ` +
          'Check its logs; if it is stuck, stop it and start again (the lock is released when its connection closes).',
      );
    }
    if (!announced) {
      logger.log(
        'waiting for another process to finish migrating the database',
      );
      announced = true;
    } else {
      const still = progress();
      if (still) {
        logger.log(
          `${still} for another process to finish migrating the database`,
        );
      }
    }
    await sleep(pollMs);
  }
}

/**
 * Brings the schema up to this build under a session advisory lock (spec §8, VX-ADR-25):
 * checks every step first (downgrade and edited migrations fail here, before any change), backs
 * up a non-empty database with pending changes, then applies the steps in order. Processes that
 * start together queue on the lock; the ones after the first find nothing to do.
 */
export async function runMigrations(
  options: RunMigrationsOptions,
): Promise<MigrationReport> {
  const logger = options.logger ?? consoleLogger;
  const client = await connect(options.databaseUrl, 'vectora-migrate');
  try {
    const lockWaitMs = await acquireLock(
      client,
      options.lockTimeoutMs ?? 10 * 60_000,
      options.lockPollMs ?? 500,
      options.progressIntervalMs ?? PROGRESS_INTERVAL_MS,
      logger,
    );
    try {
      const before = await statuses(client, options.steps);
      const pending = before.filter((s) => s.pending);
      if (pending.length === 0) {
        return { before, applied: [], backup: null, lockWaitMs, migrateMs: 0 };
      }
      const fresh =
        before.every((s) => s.current === null) &&
        !(await hasUserObjects(client));
      let backup: BackupResult | null = null;
      if (fresh) {
        logger.log('empty database: installing the schema, no backup needed');
      } else if (options.backup) {
        backup = await options.backup.create({
          client,
          label: pending
            .map((s) => `${s.step}-${s.current ?? 'none'}-to-${s.target}`)
            .join('+'),
        });
      } else {
        logger.warn(
          'pre-migration backup is OFF (VECTORA_MIGRATE_BACKUP=off): migrating without a backup',
        );
      }

      const started = performance.now();
      const applied: string[] = [];
      for (const [i, step] of options.steps.entries()) {
        const status = before[i];
        if (!status?.pending) continue;
        logger.log(`migrating ${describe(status)}`);
        await step.apply(client);
        applied.push(step.name);
      }
      const migrateMs = Math.round(performance.now() - started);
      logger.log(`database migrated in ${migrateMs} ms`);
      // Only now: a failed upgrade that restarts in a loop must not prune its own pre-upgrade dump.
      if (backup) await options.backup?.prune?.();
      return { before, applied, backup, lockWaitMs, migrateMs };
    } finally {
      await client
        .query('SELECT pg_advisory_unlock($1, $2)', [...LOCK_KEY])
        .catch(() => undefined);
    }
  } finally {
    await client.end().catch(() => undefined);
  }
}

/** Current status of every step, without the lock and without changes (`migrate --status`). */
export async function migrationStatus(
  databaseUrl: string,
  steps: MigrationStep[],
): Promise<MigrationStepStatus[]> {
  const client = await connect(databaseUrl, 'vectora-migrate-status');
  try {
    return await statuses(client, steps);
  } finally {
    await client.end().catch(() => undefined);
  }
}

export interface WaitForSchemaOptions {
  databaseUrl: string;
  steps: MigrationStep[];
  /** Default 5 min. */
  timeoutMs?: number;
  pollMs?: number;
  /** How often to repeat "still waiting". Default 15 s. */
  progressIntervalMs?: number;
  logger?: MigrationLogger;
}

/**
 * ROLE=api never migrates (VX-ADR-25, VX-ADR-26): it waits until a worker has brought the schema
 * up to this build. A downgrade or an edited migration fails at once, not after the timeout.
 */
export async function waitForSchema(
  options: WaitForSchemaOptions,
): Promise<void> {
  const logger = options.logger ?? consoleLogger;
  const timeoutMs = options.timeoutMs ?? 5 * 60_000;
  const pollMs = options.pollMs ?? 2_000;
  const started = Date.now();
  const progress = waitProgress(
    started,
    timeoutMs,
    options.progressIntervalMs ?? PROGRESS_INTERVAL_MS,
  );
  let announced = false;
  for (;;) {
    const current = await migrationStatus(options.databaseUrl, options.steps);
    const pending = current.filter((s) => s.pending);
    if (pending.length === 0) return;
    if (Date.now() - started >= timeoutMs) {
      throw new SchemaNotReadyError(
        `The database schema is behind this build (${pending.map(describe).join(', ')}) and no worker migrated it ` +
          `within ${Math.round(timeoutMs / 1000)} s. ROLE=api does not migrate: start a process with ROLE=worker or ROLE=all, ` +
          'or run `node migrate.js` in the Vectora image.',
      );
    }
    if (!announced) {
      logger.log(
        `waiting for a worker to migrate the database (${pending.map(describe).join(', ')})`,
      );
      announced = true;
    } else {
      const still = progress();
      if (still) logger.log(`${still} for a worker to migrate the database`);
    }
    await sleep(pollMs);
  }
}
