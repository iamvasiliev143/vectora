// SPDX-License-Identifier: AGPL-3.0-only
import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
} from '@nestjs/common';
import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import { UsersService } from './users.service.js';

/** Crockford base32 without the ambiguous I, L, O, U. */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** 3 groups of 4 characters: 60 bits, enough against guessing over HTTP. */
export function generateSetupCode(): string {
  const chars = Array.from(
    { length: 12 },
    () => ALPHABET[randomInt(ALPHABET.length)],
  );
  return [0, 4, 8].map((i) => chars.slice(i, i + 4).join('')).join('-');
}

/** Case, spaces and dashes do not matter when the code is typed back. */
export function normalizeSetupCode(code: string): string {
  return code.toUpperCase().replace(/[\s-]/g, '');
}

const digest = (code: string) =>
  createHash('sha256').update(normalizeSetupCode(code)).digest();

/**
 * One-time code for creating the first instance admin (ADR "local accounts", 2026-12-03).
 * Exists only in this process's memory while the instance has no user; a restart makes a new one.
 * The code is printed to the server log: the one secret the log carries, and only while the
 * instance is empty.
 */
@Injectable()
export class SetupCodeService implements OnApplicationBootstrap {
  private readonly logger = new Logger('Setup');
  private code: Buffer | null = null;

  constructor(@Inject(UsersService) private readonly users: UsersService) {}

  async onApplicationBootstrap(): Promise<void> {
    if (await this.users.hasUsers()) return;
    const code = generateSetupCode();
    this.code = digest(code);
    this.logger.warn(
      `No admin yet. Open the web UI and enter this one-time setup code: ${code}`,
    );
  }

  matches(candidate: string): boolean {
    if (!this.code) return false;
    const actual = digest(candidate);
    return timingSafeEqual(actual, this.code);
  }

  /** After the first admin exists the code is gone for good. */
  consume(): void {
    this.code = null;
  }
}
