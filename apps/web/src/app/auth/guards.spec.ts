// SPDX-License-Identifier: AGPL-3.0-only
import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  type ActivatedRouteSnapshot,
  type CanActivateFn,
  Router,
  type RouterStateSnapshot,
  type UrlTree,
  provideRouter,
} from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { setupPending, signedIn, signedOut } from './auth.guards';
import { AuthService } from './auth.service';
import { HARD_NAVIGATE } from './hard-navigate';
import { sessionInterceptor } from './session.interceptor';

const USER = {
  id: '7d3f8a52-1c3e-4b8f-9a4e-2f6d1c0b5e91',
  email: 'admin@example.test',
  instanceAdmin: true,
};

interface AuthState {
  session: () => Promise<unknown>;
  setupRequired: () => Promise<boolean>;
}

function configure(state: AuthState) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: AuthService, useValue: { ...state } },
    ],
  });
}

async function run(guard: CanActivateFn, url = '/issues') {
  const result = await TestBed.runInInjectionContext(() =>
    guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
  );
  return result === true
    ? true
    : TestBed.inject(Router).serializeUrl(result as UrlTree);
}

const signedInAs = {
  session: async () => USER,
  setupRequired: async () => false,
};
const signedOutReady = {
  session: async () => null,
  setupRequired: async () => false,
};
const empty = { session: async () => null, setupRequired: async () => true };
const down = {
  session: async () => {
    throw new Error('500');
  },
  setupRequired: async () => {
    throw new Error('500');
  },
};

describe('guards', () => {
  it.each([
    ['signedIn', signedIn, signedInAs, true],
    ['signedIn', signedIn, signedOutReady, '/sign-in?next=%2Fissues'],
    ['signedIn', signedIn, empty, '/setup'],
    ['signedIn', signedIn, down, '/sign-in?unavailable=1'],
    ['signedOut', signedOut, signedInAs, '/'],
    ['signedOut', signedOut, signedOutReady, true],
    ['signedOut', signedOut, empty, '/setup'],
    ['signedOut', signedOut, down, true],
    ['setupPending', setupPending, empty, true],
    ['setupPending', setupPending, signedInAs, '/'],
    ['setupPending', setupPending, signedOutReady, '/sign-in'],
    ['setupPending', setupPending, down, '/sign-in?unavailable=1'],
  ] as const)('%s: %#', async (_name, guard, state, expected) => {
    configure(state);
    expect(await run(guard)).toEqual(expected);
  });

  it('does not keep an unsafe address to come back to', async () => {
    configure(signedOutReady);
    expect(await run(signedIn, '//evil.test')).toBe('/sign-in');
  });
});

describe('sessionInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let navigate: ReturnType<typeof vi.fn>;
  let sessionEnded: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    navigate = vi.fn();
    sessionEnded = vi.fn(async () => true);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([sessionInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { sessionEnded } },
        { provide: HARD_NAVIGATE, useValue: navigate },
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    history.replaceState(null, '', '/issues?filter=open');
  });

  afterEach(() => {
    backend.verify();
    history.replaceState(null, '', '/');
  });

  const fail = async (url: string, status: number) => {
    const request = firstValueFrom(http.get(url));
    backend.expectOne(url).flush(null, { status, statusText: 'x' });
    await expect(request).rejects.toBeTruthy();
  };

  it('a 401 from the API ends the session and reloads sign-in with the way back', async () => {
    await fail('/api/projects', 401);
    expect(sessionEnded).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith(
      `/sign-in?next=${encodeURIComponent('/issues?filter=open')}`,
    );
  });

  it('does not reload while the session is still alive (no reload loop)', async () => {
    sessionEnded.mockResolvedValueOnce(false);
    await fail('/api/projects', 401);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('leaves auth endpoints alone: a wrong password must not reload the page', async () => {
    await fail('/api/auth/login', 401);
    await fail('/api/auth/me', 401);
    expect(sessionEnded).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('ignores other statuses and non-API URLs', async () => {
    await fail('/api/projects', 403);
    await fail('/api/projects', 500);
    await fail('/assets/x.json', 401);
    expect(navigate).not.toHaveBeenCalled();
  });
});
