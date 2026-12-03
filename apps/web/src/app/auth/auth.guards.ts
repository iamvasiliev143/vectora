// SPDX-License-Identifier: AGPL-3.0-only
import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/**
 * Where to go after signing in. `next` comes from the address bar, so only a path inside this app
 * is accepted: `//evil.test` or `/\evil.test` would leave the instance.
 */
export function safeReturnUrl(next: string | null | undefined): string {
  if (!next || !next.startsWith('/') || /^\/[\\/]/.test(next)) return '/';
  if (next.startsWith('/sign-in') || next.startsWith('/setup')) return '/';
  return next;
}

/** The shell needs a session; without one: the setup screen on an empty instance, else sign-in. */
export const signedIn: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (await auth.session()) return true;
  if (await auth.setupRequired()) return router.createUrlTree(['/setup']);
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
  if (await auth.session()) return router.parseUrl('/');
  if (await auth.setupRequired()) return router.parseUrl('/setup');
  return true;
};

/** The setup screen exists only while the instance has no users. */
export const setupPending: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (await auth.setupRequired()) return true;
  return router.parseUrl((await auth.session()) ? '/' : '/sign-in');
};
