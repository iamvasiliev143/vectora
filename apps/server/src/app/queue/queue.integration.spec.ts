// SPDX-License-Identifier: AGPL-3.0-only
import { Inject, Injectable, Logger, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Job, WorkOptions } from 'pg-boss';
import pg, { type PoolClient } from 'pg';
import { createWorkerContext } from '../bootstrap.js';
import { pgBossStep } from './queue.migrations.js';
import { QueueModule } from './queue.module.js';
import { QueueService } from './queue.service.js';
import { QueueTestbed, queueName, sleep, waitFor } from './queue.testing.js';

/**
 * Spike VX-3: pg-boss on the Postgres that ships (PG 19 + pgvector), via Testcontainers.
 * Covers retries, delayed jobs, concurrency, outbox + job in one transaction and ROLE.
 */
const bed = new QueueTestbed();
const FAST: WorkOptions = { pollingIntervalSeconds: 0.5 };

beforeAll(() => bed.start(), 180_000);
afterAll(() => bed.stop(), 60_000);

async function jobState(queue: string, id: string | null): Promise<string> {
  const service = await sharedQueue();
  const [job] = await service.pgBoss.findJobs(queue, { id: id as string });
  return job?.state ?? 'missing';
}

let shared: Promise<Awaited<ReturnType<QueueTestbed['queue']>>> | undefined;
function sharedQueue() {
  shared ??= bed.queue('all');
  return shared;
}

describe('pg-boss on Postgres 19', () => {
  it('starts on the shipped image, on the schema made by the migration step', async () => {
    await sharedQueue();
    const { rows } = await bed.pool.query<{ version: string; schema: string }>(
      `SELECT current_setting('server_version_num') AS version,
              (SELECT schema_name FROM information_schema.schemata WHERE schema_name = 'pgboss') AS schema`,
    );
    expect(Number(rows[0]?.version)).toBeGreaterThanOrEqual(190000);
    expect(rows[0]?.schema).toBe('pgboss');
  });

  it('a second process starts on a migrated schema without errors', async () => {
    await sharedQueue();
    await expect(bed.queue('api')).resolves.toBeDefined();
  });
});

describe('define()', () => {
  it('is safe to repeat on every start, with or without options', async () => {
    const queue = await sharedQueue();
    const name = queueName('define');
    await queue.define(name);
    await expect(queue.define(name)).resolves.toBeUndefined();
  });

  it('updates changeable settings of an existing queue, incl. retryDelayMax and heartbeat', async () => {
    const queue = await sharedQueue();
    const name = queueName('define-update');
    await queue.define(name, { retryBackoff: true, retryDelayMax: 60 });
    await queue.define(name, {
      retryLimit: 5,
      retryBackoff: true,
      retryDelayMax: 120,
      heartbeatSeconds: 30,
    });

    const stored = await queue.pgBoss.getQueue(name);
    expect(stored).toMatchObject({
      retryLimit: 5,
      retryDelayMax: 120,
      heartbeatSeconds: 30,
    });
  });

  it('keeps policy and partition as created and warns on a mismatch', async () => {
    const warnings: string[] = [];
    const warn = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation((message) => void warnings.push(String(message)));
    try {
      const queue = await sharedQueue();
      const name = queueName('define-fixed');
      await queue.define(name);
      await queue.define(name, { policy: 'standard', partition: false });
      expect(warnings).toEqual([]);

      await queue.define(name, { policy: 'singleton', partition: true });
      const stored = await queue.pgBoss.getQueue(name);
      expect(stored?.policy).toBe('standard');
      expect(stored?.partition).toBe(false);
      expect(warnings).toEqual([
        `queue ${name}: policy is fixed at creation; keeping the stored value`,
        `queue ${name}: partition is fixed at creation; keeping the stored value`,
      ]);
    } finally {
      warn.mockRestore();
    }
  });

  it('API and worker defining the same queue at once both succeed', async () => {
    const [api, worker] = [await bed.queue('api'), await bed.queue('worker')];
    const name = queueName('define-race');
    await expect(
      Promise.all([api.define(name), worker.define(name)]),
    ).resolves.toHaveLength(2);
  });
});

describe('retries', () => {
  it('retries a failing job until it succeeds', async () => {
    const queue = await sharedQueue();
    const name = queueName('retry');
    await queue.define(name, { retryLimit: 3, retryDelay: 1 });
    let attempts = 0;
    await queue.work(name, FAST, async () => {
      attempts += 1;
      if (attempts < 3) throw new Error(`attempt ${attempts} fails`);
    });

    const id = await queue.send(name, { n: 1 });
    await waitFor(async () => (await jobState(name, id)) === 'completed');

    const [job] = await queue.pgBoss.findJobs(name, { id: id as string });
    expect(attempts).toBe(3);
    expect(job?.retryCount).toBe(2);
  }, 30_000);

  it('fails a job after retryLimit and copies it to the dead letter queue', async () => {
    const queue = await sharedQueue();
    const name = queueName('fail');
    const dead = queueName('dead');
    await queue.define(dead);
    await queue.define(name, {
      retryLimit: 1,
      retryDelay: 1,
      deadLetter: dead,
    });
    let attempts = 0;
    await queue.work(name, FAST, async () => {
      attempts += 1;
      throw new Error('always fails');
    });

    const id = await queue.send(name, { order: 42 });
    await waitFor(async () => (await jobState(name, id)) === 'failed');

    expect(attempts).toBe(2);
    const [deadJob] = await queue.pgBoss.fetch<{ order: number }>(dead);
    expect(deadJob?.data).toEqual({ order: 42 });
  }, 30_000);

  it('waits longer between attempts with retryBackoff', async () => {
    const queue = await sharedQueue();
    const name = queueName('backoff');
    await queue.define(name, {
      retryLimit: 2,
      retryDelay: 1,
      retryBackoff: true,
    });
    const startedAt: number[] = [];
    await queue.work(name, FAST, async () => {
      startedAt.push(Date.now());
      throw new Error('fails');
    });

    const id = await queue.send(name, {});
    await waitFor(async () => (await jobState(name, id)) === 'failed', 30_000);

    const [first = 0, second = 0, third = 0] = startedAt;
    expect(startedAt).toHaveLength(3);
    // pg-boss backoff with retryDelay 1: the 1st gap is 1–2 s, the 2nd is 2–4 s. A 2nd gap of
    // at least ~2 s is above the fixed 1 s delay, so it proves the delay grows.
    expect(second - first).toBeGreaterThanOrEqual(900);
    expect(third - second).toBeGreaterThanOrEqual(1_900);
  }, 40_000);
});

describe('delayed jobs', () => {
  it('does not start a job before startAfter', async () => {
    const queue = await sharedQueue();
    const name = queueName('delay');
    await queue.define(name);
    let startedAt = 0;
    await queue.work(name, FAST, async () => {
      startedAt = Date.now();
    });

    const sentAt = Date.now();
    const id = await queue.send(name, {}, { startAfter: 2 });
    await sleep(1_000);
    expect(await jobState(name, id)).toBe('created');
    await waitFor(async () => (await jobState(name, id)) === 'completed');

    // 200 ms tolerance for clock skew between the test process and the container.
    expect(startedAt - sentAt).toBeGreaterThanOrEqual(1_800);
  }, 30_000);
});

describe('concurrency', () => {
  it('runs at most localConcurrency jobs at once in one worker', async () => {
    const queue = await sharedQueue();
    const name = queueName('conc');
    await queue.define(name);
    let running = 0;
    let peak = 0;
    let done = 0;
    await queue.work(name, { ...FAST, localConcurrency: 3 }, async () => {
      running += 1;
      peak = Math.max(peak, running);
      await sleep(300);
      running -= 1;
      done += 1;
    });

    await Promise.all(
      Array.from({ length: 12 }, (_, i) => queue.send(name, { i })),
    );
    await waitFor(() => done === 12, 20_000);

    expect(peak).toBe(3);
  }, 30_000);

  it('two workers never process the same job twice', async () => {
    const [a, b] = [await bed.queue('worker'), await bed.queue('worker')];
    const name = queueName('race');
    await a.define(name);
    const seen = new Map<string, number>();
    const byWorker = { a: 0, b: 0 };
    const handler = (who: 'a' | 'b') => async (jobs: Job[]) => {
      for (const job of jobs) seen.set(job.id, (seen.get(job.id) ?? 0) + 1);
      byWorker[who] += jobs.length;
      await sleep(5);
    };
    await a.work(name, { ...FAST, localConcurrency: 5 }, handler('a'));
    await b.work(name, { ...FAST, localConcurrency: 5 }, handler('b'));

    const ids = await Promise.all(
      Array.from({ length: 200 }, (_, i) => a.send(name, { i })),
    );
    await waitFor(() => seen.size === 200, 30_000);
    await sleep(1_000);

    expect([...seen.values()].every((count) => count === 1)).toBe(true);
    expect(new Set(seen.keys())).toEqual(new Set(ids));
    expect(byWorker.a).toBeGreaterThan(0);
    expect(byWorker.b).toBeGreaterThan(0);
  }, 45_000);
});

describe('outbox and job in one transaction', () => {
  beforeAll(async () => {
    // Minimal shape of spec §5 `outbox_event`; the real table comes with Drizzle (packages/db).
    await bed.pool.query(`
      CREATE TABLE IF NOT EXISTS spike_issue (id uuid PRIMARY KEY, title text NOT NULL);
      CREATE TABLE IF NOT EXISTS outbox_event (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        aggregate_id uuid NOT NULL,
        type text NOT NULL,
        job_id uuid,
        created_at timestamptz NOT NULL DEFAULT now()
      );`);
  });

  /** Writes a row, its outbox event and the job in one transaction. */
  async function createIssue(
    client: PoolClient,
    queue: Awaited<ReturnType<typeof sharedQueue>>,
    name: string,
    issueId: string,
  ): Promise<string | null> {
    await client.query('INSERT INTO spike_issue (id, title) VALUES ($1, $2)', [
      issueId,
      'spike',
    ]);
    const jobId = await queue.send(name, { issueId }, {}, client);
    await client.query(
      'INSERT INTO outbox_event (aggregate_id, type, job_id) VALUES ($1, $2, $3)',
      [issueId, 'issue.created', jobId],
    );
    return jobId;
  }

  async function countFor(issueId: string, name: string) {
    const { rows } = await bed.pool.query<{
      issues: string;
      events: string;
      jobs: string;
    }>(
      `SELECT (SELECT count(*) FROM spike_issue WHERE id = $1) AS issues,
              (SELECT count(*) FROM outbox_event WHERE aggregate_id = $1) AS events,
              (SELECT count(*) FROM pgboss.job WHERE name = $2 AND data->>'issueId' = $1::text) AS jobs`,
      [issueId, name],
    );
    const [row] = rows;
    return {
      issues: Number(row?.issues),
      events: Number(row?.events),
      jobs: Number(row?.jobs),
    };
  }

  it('COMMIT makes the row, the event and the job visible together', async () => {
    const queue = await sharedQueue();
    const name = queueName('outbox');
    await queue.define(name);
    const issueId = crypto.randomUUID();
    const client = await bed.pool.connect();
    try {
      await client.query('BEGIN');
      const jobId = await createIssue(client, queue, name, issueId);
      expect(await countFor(issueId, name)).toEqual({
        issues: 0,
        events: 0,
        jobs: 0,
      });
      await client.query('COMMIT');
      expect(jobId).toBeTruthy();
    } finally {
      client.release();
    }
    expect(await countFor(issueId, name)).toEqual({
      issues: 1,
      events: 1,
      jobs: 1,
    });
  });

  it('ROLLBACK leaves neither the event nor the job', async () => {
    const queue = await sharedQueue();
    const name = queueName('outbox');
    await queue.define(name);
    const issueId = crypto.randomUUID();
    const client = await bed.pool.connect();
    try {
      await client.query('BEGIN');
      await createIssue(client, queue, name, issueId);
      await client.query('ROLLBACK');
    } finally {
      client.release();
    }
    expect(await countFor(issueId, name)).toEqual({
      issues: 0,
      events: 0,
      jobs: 0,
    });
  });

  it('a worker does not see the job until COMMIT', async () => {
    const queue = await sharedQueue();
    const name = queueName('outbox');
    await queue.define(name);
    const handled: string[] = [];
    await queue.work<{ issueId: string }>(name, FAST, async (jobs) => {
      handled.push(...jobs.map((job) => job.data.issueId));
    });
    const issueId = crypto.randomUUID();
    const client = await bed.pool.connect();
    try {
      await client.query('BEGIN');
      await createIssue(client, queue, name, issueId);
      await sleep(1_500); // three polling intervals
      expect(handled).toEqual([]);
      await client.query('COMMIT');
    } finally {
      client.release();
    }
    await waitFor(() => handled.length === 1);
    expect(handled).toEqual([issueId]);
  }, 30_000);
});

describe('ROLE', () => {
  it('ROLE=api enqueues but registers no handler; a worker picks the job up', async () => {
    const api = await bed.queue('api');
    const name = queueName('role');
    await api.define(name);
    let handledByApi = false;
    expect(
      await api.work(name, FAST, async () => {
        handledByApi = true;
      }),
    ).toBeNull();

    const id = await api.send(name, {});
    await sleep(1_500);
    expect(handledByApi).toBe(false);
    expect(await jobState(name, id)).toBe('created');

    const worker = await bed.queue('worker');
    await worker.work(name, FAST, async () => undefined);
    await waitFor(async () => (await jobState(name, id)) === 'completed');
  }, 30_000);
});

describe('Nest wiring', () => {
  /** A database of its own, so no other test's connections are counted. */
  const DATABASE = 'wiring';
  let databaseUrl: string;

  beforeAll(async () => {
    await bed.pool.query(`CREATE DATABASE ${DATABASE}`);
    const url = new URL(bed.databaseUrl);
    url.pathname = `/${DATABASE}`;
    databaseUrl = url.toString();
    // As in production, the schema exists before the queue starts (VX-ADR-26).
    const client = new pg.Client({ connectionString: databaseUrl });
    await client.connect();
    try {
      await pgBossStep().apply(client);
    } finally {
      await client.end();
    }
  });

  async function connections(): Promise<number> {
    const { rows } = await bed.pool.query<{ n: string }>(
      'SELECT count(*) AS n FROM pg_stat_activity WHERE datname = $1',
      [DATABASE],
    );
    return Number(rows[0]?.n);
  }

  @Injectable()
  class IndexingJobs {
    constructor(@Inject(QueueService) readonly queue: QueueService) {}
  }

  /** A feature module that injects QueueService without importing QueueModule. */
  @Module({ providers: [IndexingJobs] })
  class FeatureModule {}

  it('ROLE=worker: an application context without HTTP that starts and stops the queue', async () => {
    const sigtermListeners = process.listenerCount('SIGTERM');
    const context = await createWorkerContext({
      module: class WorkerRoot {},
      imports: [
        QueueModule.forRoot({ role: 'worker', databaseUrl }),
        FeatureModule,
      ],
    });

    expect('getHttpServer' in context).toBe(false);
    // enableShutdownHooks(): SIGTERM closes the context and stops the queue gracefully.
    expect(process.listenerCount('SIGTERM')).toBeGreaterThan(sigtermListeners);
    const { queue } = context.get(IndexingJobs);
    expect(queue.role).toBe('worker');
    expect(await connections()).toBeGreaterThan(0);

    await context.close(); // what the SIGTERM listener does
    await waitFor(async () => (await connections()) === 0, 10_000);
    expect(process.listenerCount('SIGTERM')).toBe(sigtermListeners);
  }, 30_000);

  it('without DATABASE_URL the module registers no queue and the app still boots', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [QueueModule.forRoot(null)],
    }).compile();

    expect(() => moduleRef.get(QueueService, { strict: false })).toThrow();
    await moduleRef.close();
  });
});
