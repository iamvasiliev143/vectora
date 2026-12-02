import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type pg from 'pg';
import { PgDumpBackup } from './pg-dump.js';

/** Fake pg_dump: reports a version, or writes its argv and connection env into --file. */
const FAKE_PG_DUMP = `
const args = process.argv.slice(1);
if (args.includes('--version')) { console.log('pg_dump (PostgreSQL) 19.0'); process.exit(0); }
const file = args.find((a) => a.startsWith('--file=')).slice(7);
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => k.startsWith('PG') || k === 'DATABASE_URL'));
require('node:fs').writeFileSync(file, JSON.stringify({ args, env }));
`;

/** Fake pg_dump that writes its file in 16 chunks of 4 KB over ~0.5 s, like a long dump. */
const SLOW_PG_DUMP = `
const args = process.argv.slice(1);
if (args.includes('--version')) { console.log('pg_dump (PostgreSQL) 19.0'); process.exit(0); }
const file = args.find((a) => a.startsWith('--file=')).slice(7);
const fs = require('node:fs');
let chunks = 0;
const timer = setInterval(() => {
  fs.appendFileSync(file, Buffer.alloc(4096));
  if (++chunks === 16) clearInterval(timer);
}, 30);
`;

const client = {
  query: async () => ({ rows: [{ version: '190000', size: '1000' }] }),
} as unknown as pg.ClientBase;

describe('PgDumpBackup', () => {
  let dir: string;
  const saved = { ...process.env };

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'vectora-pgdump-'));
  });

  afterEach(async () => {
    process.env = { ...saved };
    await rm(dir, { recursive: true, force: true });
  });

  async function dumpOf(databaseUrl: string) {
    const backup = new PgDumpBackup({
      databaseUrl,
      dir,
      pgDump: { command: process.execPath, args: ['-e', FAKE_PG_DUMP, '--'] },
      logger: { log: () => undefined, warn: () => undefined },
    });
    const result = await backup.create({ client, label: 'test' });
    return JSON.parse(await readFile(result.path, 'utf8')) as {
      args: string[];
      env: Record<string, string>;
    };
  }

  it('passes the password only in the environment, never in argv', async () => {
    const { args, env } = await dumpOf(
      'postgres://vectora:s3cret-pass@db:5432/vectora',
    );
    expect(args.join(' ')).not.toContain('s3cret-pass');
    expect(args).toEqual(
      expect.arrayContaining([
        '--format=custom',
        '--compress=zstd:1',
        '--no-password',
      ]),
    );
    expect(env).toEqual({
      PGHOST: 'db',
      PGPORT: '5432',
      PGUSER: 'vectora',
      PGPASSWORD: 's3cret-pass',
      PGDATABASE: 'vectora',
    });
  });

  it('drops DATABASE_URL and stray PG* settings, keeps inherited TLS settings', async () => {
    process.env['DATABASE_URL'] = 'postgres://x:other-secret@elsewhere/db';
    process.env['PGHOST'] = 'elsewhere';
    process.env['PGPASSFILE'] = '/tmp/pgpass';
    process.env['PGSSLMODE'] = 'require';
    process.env['PGSSLCERT'] = '/certs/client.pem';
    process.env['PGSSLROOTCERT'] = '/certs/ca.pem';
    const { env } = await dumpOf('postgres://u:p@db/vectora');
    expect(env['DATABASE_URL']).toBeUndefined();
    expect(env['PGPASSFILE']).toBeUndefined();
    expect(env['PGHOST']).toBe('db');
    expect(env['PGSSLMODE']).toBe('verify-full');
    expect(env['PGSSLCERT']).toBe('/certs/client.pem');
    expect(env['PGSSLROOTCERT']).toBe('/certs/ca.pem');
  });

  it('the URL TLS mode wins over the inherited one', async () => {
    process.env['PGSSLMODE'] = 'disable';
    const { env } = await dumpOf('postgres://u:p@db/vectora?ssl=true');
    expect(env['PGSSLMODE']).toBe('verify-full');
    expect(env['PGSSLROOTCERT']).toBe('system');
  });

  it('logs the growing size and the time while pg_dump runs, nothing about the connection', async () => {
    const lines: string[] = [];
    const backup = new PgDumpBackup({
      databaseUrl: 'postgres://vectora-user:s3cret-pass@db-host:5432/vectora',
      dir,
      progressIntervalMs: 60,
      pgDump: {
        command: process.execPath,
        args: ['-e', SLOW_PG_DUMP, '--'],
      },
      logger: { log: (m) => lines.push(m), warn: (m) => lines.push(m) },
    });
    const result = await backup.create({ client, label: 'slow' });
    const progress = lines.filter((l) => l.includes('in progress'));
    expect(progress.length).toBeGreaterThanOrEqual(2);
    for (const line of progress) {
      expect(line).toMatch(
        /^pre-migration backup in progress: \d+(\.\d)? (B|KB|MB), \d+ s$/,
      );
    }
    // The size is read from the growing .partial file, not a fixed number.
    const sizes = progress.map((l) => {
      const [, value, unit] = /: ([\d.]+) (B|KB|MB),/.exec(l) ?? [];
      return (
        Number(value) * (unit === 'KB' ? 1024 : unit === 'MB' ? 1024 ** 2 : 1)
      );
    });
    expect(sizes.at(-1)).toBeGreaterThan(sizes[0] ?? 0);
    for (const secret of [
      's3cret-pass',
      'vectora-user',
      'db-host',
      'postgres://',
      dir,
    ]) {
      expect(progress.join('\n')).not.toContain(secret);
    }
    // No report after the dump is done.
    const count = lines.length;
    await new Promise((r) => setTimeout(r, 200));
    expect(lines).toHaveLength(count);
    expect(result.bytes).toBe(16 * 4096);
  });

  it('does not prune while creating: only prune() removes old dumps', async () => {
    const backup = new PgDumpBackup({
      databaseUrl: 'postgres://u:p@db/vectora',
      dir,
      keep: 1,
      pgDump: { command: process.execPath, args: ['-e', FAKE_PG_DUMP, '--'] },
      logger: { log: () => undefined, warn: () => undefined },
    });
    await backup.create({ client, label: 'a' });
    await new Promise((r) => setTimeout(r, 20));
    await backup.create({ client, label: 'b' });
    expect(await readdir(dir)).toHaveLength(2);
    await backup.prune();
    const left = await readdir(dir);
    expect(left).toHaveLength(1);
    expect(left[0]).toContain('pre-migrate-b-');
  });
});
