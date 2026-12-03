// SPDX-License-Identifier: AGPL-3.0-only
import {
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

/**
 * Stored results of mutations, keyed by who sent them, which operation and the client's
 * idempotency key (spec §5 `idempotency_record`, VX-ADR-33). Written in the same transaction as
 * the mutation, only by the server's IdempotencyService; a repeat returns the stored response.
 */
export const idempotencyRecord = pgTable(
  'idempotency_record',
  {
    /** `user:<id>` or `agent:<token id>`. */
    principal: text('principal').notNull(),
    /** Stable operation name, e.g. `projects.create`, including the target id when there is one. */
    operation: text('operation').notNull(),
    key: text('key').notNull(),
    /** SHA-256 of the canonical request, so the same key with another body is refused. */
    requestHash: text('request_hash').notNull(),
    statusCode: integer('status_code').notNull(),
    response: jsonb('response').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.principal, t.operation, t.key] }),
    index('idempotency_record_expires_at_idx').on(t.expiresAt),
  ],
);
