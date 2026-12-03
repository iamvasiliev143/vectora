// SPDX-License-Identifier: AGPL-3.0-only
import { Inject, Injectable } from '@nestjs/common';
import { appUser, type Database } from '@vectora-os/db';
import { eq, sql } from 'drizzle-orm';
import { DATABASE } from '../database/database.module.js';
import {
  hashPassword,
  needsRehash,
  verifyAgainstDummy,
  verifyPassword,
} from './password.js';

export interface UserRecord {
  id: string;
  email: string;
  instanceAdmin: boolean;
}

/** Serializes first-admin creation across processes and replicas. */
const SETUP_LOCK = sql`pg_advisory_xact_lock(hashtext('vectora.identity.first-admin'))`;

/** Owner of `app_user` (Identity module). */
@Injectable()
export class UsersService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async hasUsers(): Promise<boolean> {
    const rows = await this.db
      .select({ id: appUser.id })
      .from(appUser)
      .limit(1);
    return rows.length > 0;
  }

  /**
   * Creates the first instance admin, atomically and only while no user exists.
   * Returns `null` when someone else got there first.
   */
  async createFirstAdmin(
    email: string,
    password: string,
  ): Promise<UserRecord | null> {
    const passwordHash = await hashPassword(password);
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select ${SETUP_LOCK}`);
      const existing = await tx
        .select({ id: appUser.id })
        .from(appUser)
        .limit(1);
      if (existing.length > 0) return null;
      const [row] = await tx
        .insert(appUser)
        .values({ email, passwordHash, isInstanceAdmin: true })
        .returning();
      return row ? toRecord(row) : null;
    });
  }

  /**
   * The user for an email/password pair, or `null`. Unknown emails take as long as wrong
   * passwords. A hash with old parameters is upgraded on success.
   */
  async authenticate(
    email: string,
    password: string,
  ): Promise<UserRecord | null> {
    const [row] = await this.db
      .select()
      .from(appUser)
      .where(eq(sql`lower(${appUser.email})`, email.trim().toLowerCase()))
      .limit(1);
    if (!row) return verifyAgainstDummy(password).then(() => null);
    if (!(await verifyPassword(password, row.passwordHash))) return null;
    if (needsRehash(row.passwordHash)) {
      await this.db
        .update(appUser)
        .set({
          passwordHash: await hashPassword(password),
          updatedAt: new Date(),
        })
        .where(eq(appUser.id, row.id));
    }
    return toRecord(row);
  }

  async findById(id: string): Promise<UserRecord | null> {
    const [row] = await this.db
      .select()
      .from(appUser)
      .where(eq(appUser.id, id))
      .limit(1);
    return row ? toRecord(row) : null;
  }
}

function toRecord(row: typeof appUser.$inferSelect): UserRecord {
  return { id: row.id, email: row.email, instanceAdmin: row.isInstanceAdmin };
}
