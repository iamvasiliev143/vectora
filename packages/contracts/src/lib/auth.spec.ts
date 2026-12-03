// SPDX-License-Identifier: Apache-2.0
import {
  LoginRequest,
  PASSWORD_MAX_LENGTH,
  SessionResponse,
  SetupRequest,
} from './auth.js';

describe('auth contracts', () => {
  const valid = {
    setupCode: 'abc-123',
    email: ' Admin@Example.test ',
    password: 'correct horse battery',
  };

  it('accepts a setup request and trims the email', () => {
    expect(SetupRequest.parse(valid).email).toBe('Admin@Example.test');
  });

  it('rejects short, oversized and missing passwords on setup', () => {
    for (const password of [
      'short',
      'x'.repeat(PASSWORD_MAX_LENGTH + 1),
      undefined,
    ]) {
      expect(SetupRequest.safeParse({ ...valid, password }).success).toBe(
        false,
      );
    }
  });

  it('rejects an invalid email and an empty setup code', () => {
    expect(
      SetupRequest.safeParse({ ...valid, email: 'not-an-email' }).success,
    ).toBe(false);
    expect(SetupRequest.safeParse({ ...valid, setupCode: ' ' }).success).toBe(
      false,
    );
  });

  it('login accepts any non-empty password up to the limit', () => {
    expect(
      LoginRequest.safeParse({ email: 'a@b.test', password: 'x' }).success,
    ).toBe(true);
    expect(
      LoginRequest.safeParse({
        email: 'a@b.test',
        password: 'x'.repeat(PASSWORD_MAX_LENGTH + 1),
      }).success,
    ).toBe(false);
  });

  it('a session response carries no secrets', () => {
    const parsed = SessionResponse.parse({
      user: {
        id: '7d3f8a52-1c3e-4b8f-9a4e-2f6d1c0b5e91',
        email: 'a@b.test',
        instanceAdmin: true,
        passwordHash: 'leak',
      },
    });
    expect(Object.keys(parsed.user).sort()).toEqual([
      'email',
      'id',
      'instanceAdmin',
    ]);
  });
});
