import { execFile } from 'node:child_process';
import { readdir, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import pg from 'pg';
import { MIGRATIONS_FOLDER } from '../index.js';
import {
  MemoryLogger,
  PostgresTestbed,
  writeMigrations,
  type FixtureMigration,
} from '../testing/postgres.testing.js';
import { drizzleStep } from './drizzle-step.js';
import {
  BackupError,
  EXIT_SCHEMA_INCOMPATIBLE,
  MigrationLockTimeoutError,
  MigrationMismatchError,
  SchemaDowngradeError,
  SchemaNotReadyError,
} from './errors.js';
import { migrationStatus, runMigrations, waitForSchema } from './runner.js';

const run = promisify(execFile);
const testbed = new PostgresTestbed();

const V1: FixtureMigration[] = [
  {
    tag: '0000_items',
    when: 1_000,
    sql: 'CREATE TABLE items (id serial PRIMARY KEY, name text NOT NULL);',
  },
  {
    tag: '0001_items_name',
    when: 2_000,
    sql: 'CREATE INDEX items_name ON items (name);',
  },
];
const V2: FixtureMigration[] = [
  ...V1,
  {
    tag: '0002_items_note',
    when: 3_000,
    sql: "ALTER TABLE items ADD COLUMN note text NOT NULL DEFAULT '';",
  },
];

async function folder(migrations: FixtureMigration[]): Promise<string> {
  return writeMigrations(await testbed.tempDir('vectora-mig-'), migrations);
}

async function appliedCount(url: string): Promise<number> {
  const rows = await testbed.query<{ n: string }>(
    url,
    'SELECT count(*)::text AS n FROM drizzle.__drizzle_migrations',
  );
  return Number(rows[0]?.n);
}

async function dumps(dir: string): Promise<string[]> {
  return (await readdir(dir)).sort();
}

/** Database at v1 with two rows of data. */
async function databaseAtV1(): Promise<string> {
  const url = await testbed.database();
  await runMigrations({
    databaseUrl: url,
    steps: [drizzleStep(await folder(V1))],
    backup: null,
    logger: new MemoryLogger(),
  });
  await testbed.query(
    url,
    "INSERT INTO items (name) VALUES ('alpha'), ('beta')",
  );
  return url;
}

beforeAll(async () => {
  await testbed.start();
}, 120_000);

afterAll(async () => {
  await testbed.stop();
});

describe('runMigrations (PG 19, Testcontainers)', () => {
  it('installs the bundled baseline on an empty database without a backup', async () => {
    const url = await testbed.database();
    const backupDir = await testbed.tempDir();
    const logger = new MemoryLogger();

    const report = await runMigrations({
      databaseUrl: url,
      steps: [drizzleStep(MIGRATIONS_FOLDER)],
      backup: testbed.backup(url, backupDir),
      logger,
    });

    expect(report.applied).toEqual(['schema']);
    expect(report.before[0]).toMatchObject({ current: null, pending: true });
    expect(report.backup).toBeNull();
    expect(await dumps(backupDir)).toEqual([]);
    const ext = await testbed.query<{ extname: string }>(
      url,
      "SELECT extname FROM pg_extension WHERE extname = 'vector'",
    );
    expect(ext).toHaveLength(1);

    const again = await runMigrations({
      databaseUrl: url,
      steps: [drizzleStep(MIGRATIONS_FOLDER)],
      backup: testbed.backup(url, backupDir),
      logger,
    });
    expect(again.applied).toEqual([]);
    expect(again.before[0]?.pending).toBe(false);
  });

  it('upgrades N-1 → N: dumps first, the dump restores with the data, data survives', async () => {
    const url = await databaseAtV1();
    const backupDir = await testbed.tempDir();

    const report = await runMigrations({
      databaseUrl: url,
      steps: [drizzleStep(await folder(V2))],
      backup: testbed.backup(url, backupDir),
      logger: new MemoryLogger(),
    });

    expect(report.before[0]).toMatchObject({
      current: '0001_items_name',
      target: '0002_items_note',
      pending: true,
    });
    expect(report.applied).toEqual(['schema']);
    expect(report.backup).not.toBeNull();
    const files = await dumps(backupDir);
    expect(files).toHaveLength(1);
    expect(files[0]).toMatch(
      /^pre-migrate-schema-0001_items_name-to-0002_items_note-\d{8}T\d{6}Z\.dump$/,
    );
    if (process.platform !== 'win32') {
      expect((await stat(join(backupDir, files[0] ?? ''))).mode & 0o777).toBe(
        0o600,
      );
    }

    const rows = await testbed.query<{ name: string; note: string }>(
      url,
      'SELECT name, note FROM items ORDER BY id',
    );
    expect(rows).toEqual([
      { name: 'alpha', note: '' },
      { name: 'beta', note: '' },
    ]);

    // The dump is the v1 database: restore it into an empty database and look.
    await testbed.copyToContainer(
      join(backupDir, files[0] ?? ''),
      '/tmp/pre.dump',
    );
    const restored = await testbed.database();
    const dbName = new URL(restored).pathname.slice(1);
    const restore = await testbed.exec([
      'pg_restore',
      '-U',
      testbed.username,
      '-d',
      dbName,
      '--no-owner',
      '/tmp/pre.dump',
    ]);
    // The whole result, so a failure shows pg_restore's own message.
    expect(restore).toMatchObject({ exitCode: 0 });
    const restoredRows = await testbed.query<{ name: string }>(
      restored,
      'SELECT name FROM items ORDER BY id',
    );
    expect(restoredRows.map((r) => r.name)).toEqual(['alpha', 'beta']);
    const restoredColumns = await testbed.query<{ column_name: string }>(
      restored,
      "SELECT column_name FROM information_schema.columns WHERE table_name = 'items' ORDER BY ordinal_position",
    );
    expect(restoredColumns.map((c) => c.column_name)).toEqual(['id', 'name']);
    expect(await appliedCount(restored)).toBe(2);
  });

  it('refuses a downgrade with a clear error, before any change or backup', async () => {
    const url = await testbed.database();
    await runMigrations({
      databaseUrl: url,
      steps: [drizzleStep(await folder(V2))],
      backup: null,
      logger: new MemoryLogger(),
    });
    const backupDir = await testbed.tempDir();

    const error = await runMigrations({
      databaseUrl: url,
      steps: [drizzleStep(await folder(V1))],
      backup: testbed.backup(url, backupDir),
      logger: new MemoryLogger(),
    }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(SchemaDowngradeError);
    expect((error as SchemaDowngradeError).exitCode).toBe(
      EXIT_SCHEMA_INCOMPATIBLE,
    );
    expect((error as Error).message).toContain(
      'The database schema is newer than this Vectora build',
    );
    expect((error as Error).message).toContain('0001_items_name');
    expect((error as Error).message).toContain('Downgrading is not supported');
    expect(await dumps(backupDir)).toEqual([]);
    expect(await appliedCount(url)).toBe(3);
  });

  it('refuses a migration edited after it was applied', async () => {
    const url = await databaseAtV1();
    const edited = V2.map((m) =>
      m.tag === '0001_items_name'
        ? { ...m, sql: 'CREATE INDEX items_name ON items (lower(name));' }
        : m,
    );
    await expect(
      runMigrations({
        databaseUrl: url,
        steps: [drizzleStep(await folder(edited))],
        backup: null,
        logger: new MemoryLogger(),
      }),
    ).rejects.toThrow(MigrationMismatchError);
    expect(await appliedCount(url)).toBe(2);
  });

  it('refuses a migration that is older than the applied ones (would be skipped forever)', async () => {
    const url = await databaseAtV1();
    const withGap = [
      ...V1.slice(0, 1),
      { tag: '0000b_late', when: 1_500, sql: 'CREATE TABLE late (id int);' },
      ...V1.slice(1, 2),
    ];
    const error = await runMigrations({
      databaseUrl: url,
      steps: [drizzleStep(await folder(withGap))],
      backup: null,
      logger: new MemoryLogger(),
    }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(MigrationMismatchError);
    expect((error as Error).message).toContain('0000b_late');
  });

  it('rolls back a failing migration as a whole; the backup stays', async () => {
    const url = await databaseAtV1();
    const backupDir = await testbed.tempDir();
    const broken = [
      ...V1,
      {
        tag: '0002_broken',
        when: 3_000,
        sql: 'ALTER TABLE items ADD COLUMN note text;\n--> statement-breakpoint\nALTER TABLE missing ADD COLUMN x int;',
      },
    ];
    await expect(
      runMigrations({
        databaseUrl: url,
        steps: [drizzleStep(await folder(broken))],
        backup: testbed.backup(url, backupDir),
        logger: new MemoryLogger(),
      }),
    ).rejects.toThrow(/missing/);
    expect(await dumps(backupDir)).toHaveLength(1);
    expect(await appliedCount(url)).toBe(2);
    const columns = await testbed.query<{ column_name: string }>(
      url,
      "SELECT column_name FROM information_schema.columns WHERE table_name = 'items' AND column_name = 'note'",
    );
    expect(columns).toEqual([]);
  });

  it('does not migrate when pg_dump fails, and leaves no partial file', async () => {
    const url = await databaseAtV1();
    const backupDir = await testbed.tempDir();
    const error = await runMigrations({
      databaseUrl: url,
      steps: [drizzleStep(await folder(V2))],
      backup: testbed.backup(url, backupDir, { shimArgs: ['--shim-fail'] }),
      logger: new MemoryLogger(),
    }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(BackupError);
    expect((error as Error).message).toMatch(
      /pg_dump failed.*Nothing was migrated/s,
    );
    expect(await dumps(backupDir)).toEqual([]);
    expect(await appliedCount(url)).toBe(2);
  });

  it('does not migrate without enough free space for the dump', async () => {
    const url = await databaseAtV1();
    const backupDir = await testbed.tempDir();
    const error = await runMigrations({
      databaseUrl: url,
      steps: [drizzleStep(await folder(V2))],
      backup: testbed.backup(url, backupDir, { freeSpace: async () => 1024 }),
      logger: new MemoryLogger(),
    }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(BackupError);
    expect((error as Error).message).toContain(
      'Not enough free space for the pre-migration backup',
    );
    expect((error as Error).message).toContain('1.0 KB is free');
    expect((error as Error).message).toContain('VECTORA_MIGRATE_BACKUP=off');
    expect(await appliedCount(url)).toBe(2);
  });

  it('does not migrate with a pg_dump older than the server', async () => {
    const url = await databaseAtV1();
    const error = await runMigrations({
      databaseUrl: url,
      steps: [drizzleStep(await folder(V2))],
      backup: testbed.backup(url, await testbed.tempDir(), {
        shimArgs: ['--shim-version=18'],
      }),
      logger: new MemoryLogger(),
    }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(BackupError);
    expect((error as Error).message).toContain(
      'pg_dump 18 cannot back up PostgreSQL 19',
    );
    expect(await appliedCount(url)).toBe(2);
  });

  it('a failing upgrade that restarts again and again never prunes its pre-upgrade dump', async () => {
    const url = await databaseAtV1();
    const backupDir = await testbed.tempDir();
    const broken = [
      ...V1,
      {
        tag: '0002_broken',
        when: 3_000,
        sql: 'ALTER TABLE missing ADD x int;',
      },
    ];
    const dir = await folder(broken);
    for (let attempt = 0; attempt < 3; attempt++) {
      await new Promise((r) => setTimeout(r, 1_100)); // distinct timestamps in file names
      await expect(
        runMigrations({
          databaseUrl: url,
          steps: [drizzleStep(dir)],
          backup: testbed.backup(url, backupDir, { keep: 1 }),
          logger: new MemoryLogger(),
        }),
      ).rejects.toThrow(/missing/);
    }
    expect(await dumps(backupDir)).toHaveLength(3);

    // Once an upgrade succeeds, old dumps are pruned down to `keep`.
    await runMigrations({
      databaseUrl: url,
      steps: [drizzleStep(await folder(V2))],
      backup: testbed.backup(url, backupDir, { keep: 1 }),
      logger: new MemoryLogger(),
    });
    const left = await dumps(backupDir);
    expect(left).toHaveLength(1);
    expect(left[0]).toContain('0002_items_note');
  }, 30_000);

  it('backs up a database with user tables even when no Vectora schema is there yet', async () => {
    const url = await testbed.database();
    await testbed.query(url, 'CREATE TABLE precious (id int)');
    const backupDir = await testbed.tempDir();
    const report = await runMigrations({
      databaseUrl: url,
      steps: [drizzleStep(await folder(V1))],
      backup: testbed.backup(url, backupDir),
      logger: new MemoryLogger(),
    });
    expect(report.backup).not.toBeNull();
    expect(await dumps(backupDir)).toHaveLength(1);
  });

  it('migrates without a backup only when told to, and says so', async () => {
    const url = await databaseAtV1();
    const logger = new MemoryLogger();
    const report = await runMigrations({
      databaseUrl: url,
      steps: [drizzleStep(await folder(V2))],
      backup: null,
      logger,
    });
    expect(report.applied).toEqual(['schema']);
    expect(
      logger.lines.some((l) =>
        l.startsWith('WARN pre-migration backup is OFF'),
      ),
    ).toBe(true);
  });

  it('keeps the last 3 pre-migration dumps', async () => {
    const url = await databaseAtV1();
    const backupDir = await testbed.tempDir();
    for (let i = 0; i < 4; i++) {
      await writeFile(
        join(backupDir, `pre-migrate-old-${i}-20260101T00000${i}Z.dump`),
        'x',
      );
      await new Promise((r) => setTimeout(r, 20));
    }
    await writeFile(join(backupDir, 'pre-migrate-crashed.dump.partial'), 'x');
    await writeFile(join(backupDir, 'manual.dump'), 'x');
    await runMigrations({
      databaseUrl: url,
      steps: [drizzleStep(await folder(V2))],
      backup: testbed.backup(url, backupDir),
      logger: new MemoryLogger(),
    });
    const files = await dumps(backupDir);
    expect(files).toContain('manual.dump');
    expect(files.filter((f) => f.endsWith('.partial'))).toEqual([]);
    const preMigrate = files.filter((f) => f.startsWith('pre-migrate-'));
    expect(preMigrate).toHaveLength(3);
    expect(preMigrate.some((f) => f.includes('0002_items_note'))).toBe(true);
    expect(preMigrate).not.toContain('pre-migrate-old-0-20260101T000000Z.dump');
  });

  it('waits for the advisory lock and gives up with a clear error', async () => {
    const url = await testbed.database();
    const holder = new pg.Client({ connectionString: url });
    await holder.connect();
    try {
      await holder.query('SELECT pg_advisory_lock($1, $2)', [0x5658_4f53, 1]);
      const logger = new MemoryLogger();
      const error = await runMigrations({
        databaseUrl: url,
        steps: [drizzleStep(await folder(V1))],
        backup: null,
        lockTimeoutMs: 800,
        lockPollMs: 50,
        progressIntervalMs: 200,
        logger,
      }).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(MigrationLockTimeoutError);
      expect(logger.lines).toContain(
        'waiting for another process to finish migrating the database',
      );
      const still = logger.lines.filter((l) => l.startsWith('still waiting'));
      expect(still.length).toBeGreaterThanOrEqual(2);
      for (const line of still) {
        expect(line).toMatch(
          /^still waiting \(\d+ s of 1 s\) for another process to finish migrating the database$/,
        );
      }
      const tables = await testbed.query(
        url,
        "SELECT to_regclass('items') AS t",
      );
      expect(tables).toEqual([{ t: null }]);
    } finally {
      await holder.end();
    }
  });

  it('two processes starting at once: one migrates and dumps, the other waits and finds nothing to do', async () => {
    const url = await databaseAtV1();
    const backupDir = await testbed.tempDir();
    // A slow migration keeps the lock long enough for the second process to queue on it.
    const slow = [
      ...V1,
      {
        tag: '0002_slow',
        when: 3_000,
        sql: 'SELECT pg_sleep(1);\n--> statement-breakpoint\nALTER TABLE items ADD COLUMN note text;',
      },
    ];
    const dir = await folder(slow);
    const child = fileURLToPath(
      new URL('../testing/migrate-child.mjs', import.meta.url),
    );
    const startAt = String(Date.now() + 1_500);
    const env = { ...process.env, DATABASE_URL: url };
    const outputs = await Promise.all(
      [0, 1].map(() =>
        run(process.execPath, [child, dir, backupDir, startAt], { env }),
      ),
    );
    const reports = outputs.map(
      (r) =>
        JSON.parse(r.stdout.trim().split('\n').pop() ?? '') as {
          applied: string[];
          lockWaitMs: number;
          backup: unknown;
        },
    );
    const winner = reports.filter((r) => r.applied.length === 1);
    const waiter = reports.filter((r) => r.applied.length === 0);
    expect(winner).toHaveLength(1);
    expect(waiter).toHaveLength(1);
    expect(winner[0]?.backup).not.toBeNull();
    expect(waiter[0]?.backup).toBeNull();
    expect(waiter[0]?.lockWaitMs).toBeGreaterThan(500);
    expect(await appliedCount(url)).toBe(3);
    expect(await dumps(backupDir)).toHaveLength(1);
  }, 60_000);
});

describe('waitForSchema (ROLE=api)', () => {
  it('returns once another process has migrated', async () => {
    const url = await testbed.database();
    const dir = await folder(V1);
    const logger = new MemoryLogger();
    const waiting = waitForSchema({
      databaseUrl: url,
      steps: [drizzleStep(dir)],
      timeoutMs: 20_000,
      pollMs: 100,
      logger,
    });
    await new Promise((r) => setTimeout(r, 300));
    await runMigrations({
      databaseUrl: url,
      steps: [drizzleStep(dir)],
      backup: null,
      logger: new MemoryLogger(),
    });
    await expect(waiting).resolves.toBeUndefined();
    expect(logger.lines[0]).toContain(
      'waiting for a worker to migrate the database',
    );
  });

  it('times out with instructions when nobody migrates, saying it still waits on the way', async () => {
    const url = await testbed.database();
    const logger = new MemoryLogger();
    const error = await waitForSchema({
      databaseUrl: url,
      steps: [drizzleStep(await folder(V1))],
      timeoutMs: 800,
      pollMs: 50,
      progressIntervalMs: 200,
      logger,
    }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(SchemaNotReadyError);
    expect((error as Error).message).toContain('ROLE=api does not migrate');
    const still = logger.lines.filter((l) => l.startsWith('still waiting'));
    expect(still.length).toBeGreaterThanOrEqual(2);
    for (const line of still) {
      expect(line).toMatch(
        /^still waiting \(\d+ s of 1 s\) for a worker to migrate the database$/,
      );
    }
  });

  it('fails at once on a downgrade', async () => {
    const url = await testbed.database();
    await runMigrations({
      databaseUrl: url,
      steps: [drizzleStep(await folder(V2))],
      backup: null,
      logger: new MemoryLogger(),
    });
    await expect(
      waitForSchema({
        databaseUrl: url,
        steps: [drizzleStep(await folder(V1))],
        timeoutMs: 60_000,
        logger: new MemoryLogger(),
      }),
    ).rejects.toThrow(SchemaDowngradeError);
  });

  it('reports status without changing anything', async () => {
    const url = await databaseAtV1();
    const status = await migrationStatus(url, [drizzleStep(await folder(V2))]);
    expect(status).toEqual([
      {
        step: 'schema',
        current: '0001_items_name',
        target: '0002_items_note',
        pending: true,
      },
    ]);
    expect(await appliedCount(url)).toBe(2);
  });
});
