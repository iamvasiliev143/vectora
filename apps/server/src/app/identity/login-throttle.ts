// SPDX-License-Identifier: AGPL-3.0-only
import type { Clock } from './sessions.service.js';

export interface ThrottleRule {
  /** Failures allowed inside the window before the key is blocked. */
  maxFailures: number;
  windowMs: number;
}

/** Limits for sign-in and setup (VX-ADR-32 refinement, 2026-12-03). */
export const THROTTLE_RULES = {
  /** Per account (lower-cased email, known or not, so the limit does not reveal which exist). */
  account: { maxFailures: 10, windowMs: 15 * 60 * 1000 },
  /** Per client address, across accounts: one host guessing many emails. */
  address: { maxFailures: 50, windowMs: 15 * 60 * 1000 },
  /** Wrong setup codes per client address. */
  setup: { maxFailures: 10, windowMs: 15 * 60 * 1000 },
} as const satisfies Record<string, ThrottleRule>;

/** Upper bound on tracked keys, so a flood of distinct emails cannot grow memory without limit. */
const MAX_KEYS = 10_000;

/**
 * Failed-attempt counter with a sliding window, in process memory. Several `ROLE=api` replicas
 * each count their own attempts; a restart forgets them. That is enough to stop online guessing
 * and to bound argon2 work per attacker.
 */
export class LoginThrottle {
  private readonly failures = new Map<string, number[]>();

  constructor(private readonly now: Clock) {}

  /** Seconds until `key` may try again, or `0` when it is not blocked. */
  retryAfter(key: string, rule: ThrottleRule): number {
    const recent = this.recent(key, rule);
    if (recent.length < rule.maxFailures) return 0;
    const oldest = recent[recent.length - rule.maxFailures] as number;
    const wait = oldest + rule.windowMs - this.now().getTime();
    return Math.max(1, Math.ceil(wait / 1000));
  }

  recordFailure(key: string, rule: ThrottleRule): void {
    const recent = this.recent(key, rule);
    recent.push(this.now().getTime());
    this.failures.delete(key);
    this.failures.set(key, recent);
    while (this.failures.size > MAX_KEYS) {
      const oldestKey = this.failures.keys().next().value as string;
      this.failures.delete(oldestKey);
    }
  }

  /** After a successful sign-in the account starts clean. */
  reset(key: string): void {
    this.failures.delete(key);
  }

  /**
   * Takes back the most recent attempt of `key`. Attempts are counted before the password is
   * checked, so concurrent requests cannot all slip under the limit; a success then returns
   * its own slot.
   */
  forgiveOne(key: string): void {
    const list = this.failures.get(key);
    if (!list) return;
    list.pop();
    if (list.length === 0) this.failures.delete(key);
  }

  private recent(key: string, rule: ThrottleRule): number[] {
    const since = this.now().getTime() - rule.windowMs;
    const kept = (this.failures.get(key) ?? []).filter((t) => t > since);
    if (kept.length === 0) this.failures.delete(key);
    else this.failures.set(key, kept);
    return kept;
  }
}

export const accountKey = (email: string) =>
  `account:${email.trim().toLowerCase()}`;

/** The TCP peer. Behind a reverse proxy every client shares the proxy's address. */
export const addressKey = (address: string | undefined) =>
  `address:${address ?? 'unknown'}`;
