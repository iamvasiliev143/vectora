// SPDX-License-Identifier: AGPL-3.0-only
import {
  HttpErrorResponse,
  provideHttpClient,
  withXsrfConfiguration,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CSRF_COOKIE, CSRF_HEADER } from '@vectora-os/contracts';
import { safeReturnUrl } from './auth.guards';
import { AuthService } from './auth.service';
import { errorMessage } from './error-message';

const USER = {
  id: '7d3f8a52-1c3e-4b8f-9a4e-2f6d1c0b5e91',
  email: 'admin@example.test',
  instanceAdmin: true,
};

describe('AuthService', () => {
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(
          withXsrfConfiguration({
            cookieName: CSRF_COOKIE,
            headerName: CSRF_HEADER,
          }),
        ),
        provideHttpClientTesting(),
      ],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('asks the server once and remembers the user', async () => {
    const first = auth.session();
    const second = auth.session();
    http.expectOne('/api/auth/me').flush({ user: USER });
    expect(await first).toEqual(USER);
    expect(await second).toEqual(USER);
    expect(await auth.session()).toEqual(USER);
    expect(auth.user()).toEqual(USER);
  });

  it('treats 401 from /me as signed out', async () => {
    const session = auth.session();
    http
      .expectOne('/api/auth/me')
      .flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(await session).toBeNull();
    expect(auth.user()).toBeNull();
  });

  it('rejects a response that does not match the contract', async () => {
    const session = auth.session();
    http.expectOne('/api/auth/me').flush({ user: { email: 'x' } });
    await expect(session).rejects.toThrow();
  });

  it('signs in with the contract request and keeps only contract fields', async () => {
    const signIn = auth.signIn({ email: 'a@b.test', password: 'pw' });
    const req = http.expectOne('/api/auth/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'a@b.test', password: 'pw' });
    req.flush({ user: { ...USER, passwordHash: 'leak' } });
    expect(await signIn).toEqual(USER);
    expect(auth.user()).toEqual(USER);
  });

  it('signs out even when the server call fails', async () => {
    const signOut = auth.signOut();
    http
      .expectOne('/api/auth/logout')
      .flush(null, { status: 500, statusText: 'Server Error' });
    await expect(signOut).rejects.toBeInstanceOf(HttpErrorResponse);
    expect(auth.user()).toBeNull();
  });

  it('reads whether setup is still needed', async () => {
    const required = auth.setupRequired();
    http.expectOne('/api/auth/setup').flush({ setupRequired: true });
    expect(await required).toBe(true);
  });
});

describe('safeReturnUrl', () => {
  it('keeps paths inside the app', () => {
    expect(safeReturnUrl('/issues?id=3#top')).toBe('/issues?id=3#top');
  });

  it('refuses anything that could leave the instance or loop back to auth', () => {
    for (const next of [
      null,
      undefined,
      '',
      'https://evil.test',
      '//evil.test',
      '/\\evil.test',
      'javascript:alert(1)',
      '/sign-in',
      '/setup?x=1',
    ]) {
      expect(safeReturnUrl(next)).toBe('/');
    }
  });
});

describe('errorMessage', () => {
  const http = (status: number, error: unknown = null) =>
    new HttpErrorResponse({ status, error });

  it('uses the first field issue, then the API message', () => {
    expect(
      errorMessage(
        http(400, {
          statusCode: 400,
          message: 'Invalid request',
          issues: [{ path: 'password', message: 'Too short' }],
        }),
        'fallback',
      ),
    ).toBe('Too short');
    expect(
      errorMessage(
        http(401, {
          statusCode: 401,
          error: 'Unauthorized',
          message: 'Invalid email or password',
        }),
        'fallback',
      ),
    ).toBe('Invalid email or password');
  });

  it('explains rate limits and lost connections, and falls back otherwise', () => {
    expect(errorMessage(http(429), 'x')).toMatch(/Too many attempts/);
    expect(errorMessage(http(0), 'x')).toMatch(/Cannot reach the server/);
    expect(errorMessage(http(500, '<html>'), 'fallback')).toBe('fallback');
    expect(errorMessage(new Error('boom'), 'fallback')).toBe('fallback');
  });
});
