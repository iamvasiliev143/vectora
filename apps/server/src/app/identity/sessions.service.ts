// SPDX-License-Identifier: AGPL-3.0-only
import { Inject, Injectable } from '@nestjs/common';
import { appUser, type Database, session } from '@vectora-os/db';
import { eq, lt, or } from 'drizzle-orm';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { DATABASE } from '../database/database.module.js';
import {
  SESSION_ABSOLUTE_MS,
  SESSION_IDLE_MS,
  SESSION_TOUCH_MS,
} from './identity.config.js';
import type { UserRecord } from './users.service.js';

export const CLOCK = Symbol('Clock');
export type Clock = () => Date;

export interface IssuedSession {
  sessionId: string;
  /** Goes into the HttpOnly session cookie; only its hash is stored. */
  token: string;
  /** Goes into the readable XSRF-TOKEN cookie; only its hash is stored. */
  csrfToken: string;
  absoluteExpiresAt: Date;
}

export interface ActiveSession {
  sessionId: string;
  csrfTokenHash: string;
  absoluteExpiresAt: Date;
  user: UserRecord;
}

const TOKEN = /^[A-Za-z0-9_-]{43}$/;

export const sha256 = (value: string) =>
  createHash('sha256').update(value, 'utf8').digest('hex');

/** Owner of `session` (Identity module). Lifetime: VX-ADR-32, 2026-12-03. */
@Injectable()
export class SessionsService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CLOCK) private readonly now: Clock,
  ) {}

  /** A new session on every login, so a token planted before login is worthless (no fixation). */
  async create(userId: string): Promise<IssuedSession> {
    const now = this.now();
    const token = randomBytes(32).toString('base64url');
    const csrfToken = randomBytes(32).toString('base64url');
    const absoluteExpiresAt = new Date(now.getTime() + SESSION_ABSOLUTE_MS);
    await this.purgeExpired(now);
    const [row] = await this.db
      .insert(session)
      .values({
        userId,
        tokenHash: sha256(token),
        csrfTokenHash: sha256(csrfToken),
        createdAt: now,
        lastSeenAt: now,
        absoluteExpiresAt,
      })
      .returning({ id: session.id });
    if (!row) throw new Error('session insert returned no row');
    return { sessionId: row.id, token, csrfToken, absoluteExpiresAt };
  }

  /** The live session for a cookie value, or `null`. Expired sessions are deleted on sight. */
  async resolve(token: string | undefined): Promise<ActiveSession | null> {
    if (!token || !TOKEN.test(token)) return null;
    const [row] = await this.db
      .select({
        id: session.id,
        csrfTokenHash: session.csrfTokenHash,
        lastSeenAt: session.lastSeenAt,
        absoluteExpiresAt: session.absoluteExpiresAt,
        userId: appUser.id,
        email: appUser.email,
        instanceAdmin: appUser.isInstanceAdmin,
      })
      .from(session)
      .innerJoin(appUser, eq(appUser.id, session.userId))
      .where(eq(session.tokenHash, sha256(token)))
      .limit(1);
    if (!row) return null;

    const now = this.now();
    const idleEnd = row.lastSeenAt.getTime() + SESSION_IDLE_MS;
    if (now.getTime() >= idleEnd || now >= row.absoluteExpiresAt) {
      await this.db.delete(session).where(eq(session.id, row.id));
      return null;
    }
    if (now.getTime() - row.lastSeenAt.getTime() >= SESSION_TOUCH_MS) {
      await this.db
        .update(session)
        .set({ lastSeenAt: now })
        .where(eq(session.id, row.id));
    }
    return {
      sessionId: row.id,
      csrfTokenHash: row.csrfTokenHash,
      absoluteExpiresAt: row.absoluteExpiresAt,
      user: {
        id: row.userId,
        email: row.email,
        instanceAdmin: row.instanceAdmin,
      },
    };
  }

  /** Constant-time check of the `X-XSRF-TOKEN` header against the session. */
  csrfMatches(active: ActiveSession, header: string | undefined): boolean {
    if (!header || !TOKEN.test(header)) return false;
    const actual = Buffer.from(sha256(header), 'hex');
    const expected = Buffer.from(active.csrfTokenHash, 'hex');
    return (
      actual.length === expected.length && timingSafeEqual(actual, expected)
    );
  }

  async revoke(sessionId: string): Promise<void> {
    await this.db.delete(session).where(eq(session.id, sessionId));
  }

  /** For password change and reset: every session of the user ends. */
  async revokeAllForUser(userId: string): Promise<void> {
    await this.db.delete(session).where(eq(session.userId, userId));
  }

  /**
   * Every sign-in sweeps expired sessions of all users, so rows of people who never come back do
   * not stay forever. One small DELETE per sign-in; no background job needed.
   */
  private async purgeExpired(now: Date): Promise<void> {
    await this.db
      .delete(session)
      .where(
        or(
          lt(session.absoluteExpiresAt, now),
          lt(session.lastSeenAt, new Date(now.getTime() - SESSION_IDLE_MS)),
        ),
      );
  }
}
