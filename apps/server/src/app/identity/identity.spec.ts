// SPDX-License-Identifier: AGPL-3.0-only
import type { IncomingMessage } from 'node:http';
import { originAllowed } from '../http/origin.js';
import { parseCookies, serializeCookie } from './cookies.js';
import { identityConfigFromEnv, isSecureRequest } from './identity.config.js';
import { assertSameSiteMutation } from './session.guard.js';
import { generateSetupCode, normalizeSetupCode } from './setup-code.service.js';

const request = (
  method: string,
  headers: Record<string, string>,
  encrypted = false,
) =>
  ({
    method,
    headers,
    socket: { encrypted },
  }) as unknown as IncomingMessage;

describe('cookies', () => {
  it('parses a Cookie header; the first occurrence wins', () => {
    const cookies = parseCookies(
      'a=1; vectora_session=abc; a=2; quoted="x%20y"; broken=%E0%A4%A; =nameless',
    );
    expect(cookies.get('a')).toBe('1');
    expect(cookies.get('vectora_session')).toBe('abc');
    expect(cookies.get('quoted')).toBe('x y');
    expect(cookies.has('broken')).toBe(false);
    expect(cookies.size).toBe(3);
    expect(parseCookies(undefined).size).toBe(0);
  });

  it('serializes with Path=/, SameSite=Lax and the requested flags', () => {
    expect(
      serializeCookie('vectora_session', 'tok', {
        httpOnly: true,
        secure: true,
        maxAge: 60.9,
      }),
    ).toBe(
      'vectora_session=tok; Path=/; Max-Age=60; SameSite=Lax; HttpOnly; Secure',
    );
    expect(
      serializeCookie('XSRF-TOKEN', '', {
        httpOnly: false,
        secure: false,
        maxAge: -5,
      }),
    ).toBe('XSRF-TOKEN=; Path=/; Max-Age=0; SameSite=Lax');
  });

  it('refuses values that could inject attributes', () => {
    const options = { httpOnly: true, secure: false, maxAge: 1 };
    expect(() => serializeCookie('a', 'x; Domain=evil', options)).toThrow();
    expect(() => serializeCookie('a b', 'x', options)).toThrow();
  });
});

describe('identity config', () => {
  it('defaults to automatic Secure cookies and loopback origins', () => {
    const config = identityConfigFromEnv({});
    expect(config.secureCookies).toBe('auto');
    expect(config.allowedOrigins).toEqual(['localhost', '127.0.0.1', '[::1]']);
  });

  it('adds VECTORA_ALLOWED_ORIGINS and validates VECTORA_SECURE_COOKIES', () => {
    expect(
      identityConfigFromEnv({ VECTORA_ALLOWED_ORIGINS: 'Vectora.Example.com' })
        .allowedOrigins,
    ).toContain('vectora.example.com');
    expect(
      identityConfigFromEnv({ VECTORA_SECURE_COOKIES: 'ON' }).secureCookies,
    ).toBe('on');
    expect(() =>
      identityConfigFromEnv({ VECTORA_SECURE_COOKIES: 'yes' }),
    ).toThrow();
  });

  it('marks cookies Secure over TLS or behind an HTTPS proxy in auto mode', () => {
    expect(isSecureRequest(request('GET', {}), 'auto')).toBe(false);
    expect(isSecureRequest(request('GET', {}, true), 'auto')).toBe(true);
    expect(
      isSecureRequest(
        request('GET', { 'x-forwarded-proto': 'https, http' }),
        'auto',
      ),
    ).toBe(true);
    expect(isSecureRequest(request('GET', {}, true), 'off')).toBe(false);
    expect(isSecureRequest(request('GET', {}), 'on')).toBe(true);
  });
});

describe('same-site checks', () => {
  const config = identityConfigFromEnv({});
  const json = { 'content-type': 'application/json', 'content-length': '2' };

  it('accepts no Origin (non-browser client) or an allowed one', () => {
    expect(originAllowed(undefined, config.allowedOrigins)).toBe(true);
    expect(originAllowed('http://localhost:4200', config.allowedOrigins)).toBe(
      true,
    );
    expect(originAllowed('https://evil.test', config.allowedOrigins)).toBe(
      false,
    );
    expect(originAllowed('null', config.allowedOrigins)).toBe(false);
  });

  it('rejects a cross-site POST and a form-encoded body', () => {
    expect(() =>
      assertSameSiteMutation(
        request('POST', { ...json, origin: 'https://evil.test' }),
        config,
      ),
    ).toThrow('Origin not allowed');
    expect(() =>
      assertSameSiteMutation(
        request('POST', {
          'content-type': 'application/x-www-form-urlencoded',
          'content-length': '10',
        }),
        config,
      ),
    ).toThrow('Expected application/json');
    expect(() =>
      assertSameSiteMutation(request('POST', json), config),
    ).not.toThrow();
  });

  it('leaves safe methods alone', () => {
    expect(() =>
      assertSameSiteMutation(
        request('GET', { origin: 'https://evil.test' }),
        config,
      ),
    ).not.toThrow();
  });
});

describe('setup code', () => {
  it('is three groups of four unambiguous characters, random each time', () => {
    const code = generateSetupCode();
    expect(code).toMatch(/^[0-9A-HJKMNP-TV-Z]{4}(-[0-9A-HJKMNP-TV-Z]{4}){2}$/);
    expect(generateSetupCode()).not.toBe(code);
  });

  it('ignores case, spaces and dashes when typed back', () => {
    expect(normalizeSetupCode(' ab12-cd34 ef56 ')).toBe('AB12CD34EF56');
  });
});
