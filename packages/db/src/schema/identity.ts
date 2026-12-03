// SPDX-License-Identifier: AGPL-3.0-only
import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

/**
 * Identity module tables (spec §5 `user`, `session`; ADR "local accounts", 2026-12-03).
 * Only the Identity module writes to them.
 */

/** A person with a local account. `user` is a reserved word in Postgres, hence `app_user`. */
export const appUser = pgTable(
  'app_user',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    /** As entered; uniqueness is on `lower(email)`. */
    email: text('email').notNull(),
    /** argon2id in PHC string format; never logged. */
    passwordHash: text('password_hash').notNull(),
    isInstanceAdmin: boolean('is_instance_admin').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex('app_user_email_lower_key').on(sql`lower(${t.email})`),
    check('app_user_email_not_blank', sql`length(trim(${t.email})) > 0`),
  ],
);

/**
 * A browser session. Only the SHA-256 of the session token and of its CSRF token are stored.
 * It ends `idle` after the last use or at `absolute_expires_at`, whichever comes first.
 */
export const session = pgTable(
  'session',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => appUser.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull(),
    csrfTokenHash: text('csrf_token_hash').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    absoluteExpiresAt: timestamp('absolute_expires_at', {
      withTimezone: true,
    }).notNull(),
  },
  (t) => [
    uniqueIndex('session_token_hash_key').on(t.tokenHash),
    index('session_user_id_idx').on(t.userId),
    check(
      'session_absolute_after_created',
      sql`${t.absoluteExpiresAt} > ${t.createdAt}`,
    ),
  ],
);
