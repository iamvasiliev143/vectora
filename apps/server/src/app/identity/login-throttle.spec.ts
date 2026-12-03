// SPDX-License-Identifier: AGPL-3.0-only
import { authorize } from '@vectora-os/authz';
import {
  accountKey,
  addressKey,
  LoginThrottle,
  THROTTLE_RULES,
} from './login-throttle.js';
import { userPrincipal } from './session.guard.js';
import type { ActiveSession } from './sessions.service.js';

describe('LoginThrottle', () => {
  const rule = { maxFailures: 3, windowMs: 60_000 };
  let now = 1_000_000;
  const throttle = () => new LoginThrottle(() => new Date(now));

  beforeEach(() => {
    now = 1_000_000;
  });

  it('blocks a key after maxFailures inside the window and says how long to wait', () => {
    const t = throttle();
    for (let i = 0; i < 3; i += 1) {
      expect(t.retryAfter('k', rule)).toBe(0);
      t.recordFailure('k', rule);
      now += 1000;
    }
    // the oldest of the last three failures was 3 s ago: 57 s left
    expect(t.retryAfter('k', rule)).toBe(57);
    expect(t.retryAfter('other', rule)).toBe(0);
  });

  it('forgets failures older than the window', () => {
    const t = throttle();
    for (let i = 0; i < 3; i += 1) t.recordFailure('k', rule);
    now += 60_001;
    expect(t.retryAfter('k', rule)).toBe(0);
  });

  it('reset clears a key after a successful sign-in', () => {
    const t = throttle();
    for (let i = 0; i < 3; i += 1) t.recordFailure('k', rule);
    t.reset('k');
    expect(t.retryAfter('k', rule)).toBe(0);
  });

  it('forgiveOne takes back only the latest attempt', () => {
    const t = throttle();
    for (let i = 0; i < 3; i += 1) t.recordFailure('k', rule);
    t.forgiveOne('k');
    expect(t.retryAfter('k', rule)).toBe(0);
    t.recordFailure('k', rule);
    expect(t.retryAfter('k', rule)).toBeGreaterThan(0);
    t.forgiveOne('missing');
  });

  it('keys accounts case-insensitively and addresses as given', () => {
    expect(accountKey('  Admin@Example.TEST ')).toBe(
      accountKey('admin@example.test'),
    );
    expect(addressKey('::1')).toBe('address:::1');
    expect(addressKey(undefined)).toBe('address:unknown');
  });

  it('keeps memory bounded under a flood of distinct keys', () => {
    const t = throttle();
    for (let i = 0; i < 10_050; i += 1) {
      t.recordFailure(`k${i}`, THROTTLE_RULES.account);
    }
    // the earliest keys were evicted; the latest are still tracked
    const map = (t as unknown as { failures: Map<string, number[]> }).failures;
    expect(map.size).toBe(10_000);
    expect(map.has('k0')).toBe(false);
    expect(map.has('k10049')).toBe(true);
  });
});

describe('userPrincipal', () => {
  const active = (instanceAdmin: boolean): ActiveSession => ({
    sessionId: 's1',
    csrfTokenHash: '0'.repeat(64),
    absoluteExpiresAt: new Date(),
    user: { id: 'u1', email: 'a@b.test', instanceAdmin },
  });

  it('gives authorize() the instance admin flag and no project roles yet', () => {
    expect(
      authorize(userPrincipal(active(true)), { action: 'user.manage' }),
    ).toEqual({ allowed: true });
    expect(
      authorize(userPrincipal(active(false)), { action: 'user.manage' }),
    ).toEqual({ allowed: false, reason: 'instance_admin_required' });
    expect(
      authorize(userPrincipal(active(true)), {
        action: 'project.read',
        projectId: 'p1',
      }),
    ).toEqual({ allowed: false, reason: 'not_a_member' });
  });
});
