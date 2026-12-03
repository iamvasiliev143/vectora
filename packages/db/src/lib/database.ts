// SPDX-License-Identifier: AGPL-3.0-only
import { drizzle } from 'drizzle-orm/node-postgres';
import type pg from 'pg';
import * as schema from '../schema/index.js';

/** Drizzle client over a `pg` pool, typed with the whole schema. The caller owns the pool. */
export function createDatabase(pool: pg.Pool) {
  return drizzle(pool, { schema });
}

export type Database = ReturnType<typeof createDatabase>;
