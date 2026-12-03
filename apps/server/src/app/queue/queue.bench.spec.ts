// SPDX-License-Identifier: AGPL-3.0-only
import { cpus, totalmem, type as osType } from 'node:os';
import type { WorkOptions } from 'pg-boss';
import {
  QueueTestbed,
  queueName,
  sleep,
  type TestQueueService,
  waitFor,
} from './queue.testing.js';

/**
 * Spike VX-3 measurements. Off by default (not part of CI):
 *   QUEUE_BENCH=1 pnpm nx test server --output-style=static -- src/app/queue/queue.bench
 * Every scenario runs on the same Testcontainers PG 19 instance with the same job count.
 */
const enabled = process.env['QUEUE_BENCH'] === '1';
const JOBS = 2_000;

const bed = new QueueTestbed();
const results: Record<string, string | number> = {};

const percentile = (values: number[], p: number) => {
  const sorted = [...values].sort((a, b) => a - b);
  return (
    sorted[
      Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))
    ] ?? 0
  );
};

/** Jobs per second over a backlog of JOBS: until drained, or over a 15 s window if slower. */
async function drain(
  queue: TestQueueService,
  options: WorkOptions,
): Promise<number> {
  const name = queueName('drain');
  await queue.define(name);
  await queue.pgBoss.insert(
    name,
    Array.from({ length: JOBS }, (_, i) => ({ data: { i } })),
  );
  let done = 0;
  const started = performance.now();
  const id = await queue.work(name, options, async (jobs) => {
    done += jobs.length;
  });
  await waitFor(
    () => done >= JOBS || performance.now() - started > 15_000,
    60_000,
    10,
  );
  const seconds = (performance.now() - started) / 1_000;
  const processed = done;
  await queue.pgBoss.offWork(name, { id: id as string });
  return Math.round(processed / seconds);
}

/** Enqueue → handler start for isolated jobs: each is sent once the worker is idle again. */
async function latency(
  queue: TestQueueService,
  options: WorkOptions,
  notify: boolean,
): Promise<string> {
  const name = queueName('latency');
  await queue.define(name, notify ? { notify: true } : {});
  const delays: number[] = [];
  let sentAt = 0;
  await queue.work(name, options, async () => {
    delays.push(performance.now() - sentAt);
  });
  await sleep(500);
  for (let i = 0; i < 15; i += 1) {
    sentAt = performance.now();
    await queue.send(name, { i });
    await waitFor(() => delays.length === i + 1, 10_000, 5);
    await sleep(Math.random() * 1_000);
  }
  return `p50 ${Math.round(percentile(delays, 50))} ms, p95 ${Math.round(percentile(delays, 95))} ms`;
}

describe.skipIf(!enabled)('queue benchmark (VX-3)', () => {
  beforeAll(() => bed.start(), 180_000);
  afterAll(async () => {
    results['machine'] =
      `${osType()}, ${cpus().length}× ${cpus()[0]?.model.trim()}, ${Math.round(totalmem() / 2 ** 30)} GB, Node ${process.version}`;
    console.table(results);
    await bed.stop();
  }, 60_000);

  it('enqueue throughput', async () => {
    const queue = await bed.queue('api');
    const name = queueName('enqueue');
    await queue.define(name);

    let started = performance.now();
    for (let i = 0; i < 1_000; i += 1) await queue.send(name, { i });
    results['send x1000, sequential (jobs/s)'] = Math.round(
      1_000 / ((performance.now() - started) / 1_000),
    );

    started = performance.now();
    await Promise.all(
      Array.from({ length: 1_000 }, (_, i) => queue.send(name, { i })),
    );
    results['send x1000, 10 connections in parallel (jobs/s)'] = Math.round(
      1_000 / ((performance.now() - started) / 1_000),
    );

    started = performance.now();
    for (let chunk = 0; chunk < 10; chunk += 1) {
      await queue.pgBoss.insert(
        name,
        Array.from({ length: 1_000 }, (_, i) => ({ data: { i } })),
      );
    }
    results['insert x10000 in batches of 1000 (jobs/s)'] = Math.round(
      10_000 / ((performance.now() - started) / 1_000),
    );
  }, 300_000);

  it('processing throughput', async () => {
    const queue = await bed.queue('worker');
    const poll = { pollingIntervalSeconds: 0.5 };
    for (const [label, options] of [
      ['concurrency 1, batch 1', { ...poll }],
      ['concurrency 10, batch 1', { ...poll, localConcurrency: 10 }],
      ['concurrency 50, batch 1', { ...poll, localConcurrency: 50 }],
      ['concurrency 1, batch 50', { ...poll, batchSize: 50 }],
      [
        'concurrency 10, batch 50',
        { ...poll, localConcurrency: 10, batchSize: 50 },
      ],
    ] as const) {
      results[`process ${JOBS} no-op jobs, ${label} (jobs/s)`] = await drain(
        queue,
        options,
      );
    }
  }, 600_000);

  it('enqueue → start latency on an idle worker', async () => {
    const polling = await bed.queue('worker');
    results['latency, polling 2 s (default)'] = await latency(
      polling,
      {},
      false,
    );
    results['latency, polling 0.5 s'] = await latency(
      polling,
      { pollingIntervalSeconds: 0.5 },
      false,
    );
    const notify = await bed.queue('worker', { listenNotify: true });
    results['latency, LISTEN/NOTIFY'] = await latency(notify, {}, true);
  }, 300_000);

  it('storage after the run', async () => {
    const { rows } = await bed.pool.query<{ jobs: string; size: string }>(
      `SELECT (SELECT count(*) FROM pgboss.job) AS jobs,
              -- pgboss.job is partitioned: sum its partitions (and the other pgboss tables).
              (SELECT pg_size_pretty(sum(pg_total_relation_size(c.oid)))
                 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
                WHERE n.nspname = 'pgboss' AND c.relkind = 'r') AS size`,
    );
    results['pgboss.job rows / pgboss schema size'] =
      `${rows[0]?.jobs} / ${rows[0]?.size}`;
  });
});
