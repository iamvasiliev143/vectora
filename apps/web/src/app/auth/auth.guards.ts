// SPDX-License-Identifier: AGPL-3.0-only
import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/**
 * Where to go after signing in. `next` comes from the address bar, so only a path inside this app
 * is accepted: `//evil.test`, `/\evil.test`, and anything with whitespace or control characters
 * (browsers strip tab and newline, so `/\t/evil.test` would also leave the instance).
 */
export function safeReturnUrl(next: string | null | undefined): string {
  if (!next || !next.startsWith('/')) return '/';
  // eslint-disable-next-line no-control-regex -- control characters are exactly what is refused
  if (/[\u0000-\u001F\u007F\s\\]/.test(next) || next.startsWith('//')) {
    return '/';
  }
  if (next.startsWith('/sign-in') || next.startsWith('/setup')) return '/';
  return next;
}

/** Query parameter that makes the sign-in screen say the server could not be reached. */
export const UNAVAILABLE = 'unavailable';

/** The shell needs a session; without one: the setup screen on an empty instance, else sign-in. */
export const signedIn: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  try {
    if (await auth.session()) return true;
    if (await auth.setupRequired()) return router.createUrlTree(['/setup']);
  } catch {
    // The API is down or broken: a page that says so, not a blank one.
    return router.createUrlTree(['/sign-in'], {
      queryParams: { [UNAVAILABLE]: 1 },
    });
  }
  const next = safeReturnUrl(state.url);
  return router.createUrlTree(
    ['/sign-in'],
    next === '/' ? {} : { queryParams: { next } },
  );
};

/** The sign-in screen is for signed-out people on an instance that is set up. */
export const signedOut: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  try {
    if (await auth.session()) return router.parseUrl('/');
    if (await auth.setupRequired()) return router.parseUrl('/setup');
  } catch {
    // Show sign-in anyway: it explains the outage and is where a retry starts.
  }
  return true;
};

/** The setup screen exists only while the instance has no users. */
export const setupPending: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  try {
    if (await auth.setupRequired()) return true;
    return router.parseUrl((await auth.session()) ? '/' : '/sign-in');
  } catch {
    return router.createUrlTree(['/sign-in'], {
      queryParams: { [UNAVAILABLE]: 1 },
    });
  }
};
