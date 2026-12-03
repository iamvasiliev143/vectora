// SPDX-License-Identifier: AGPL-3.0-only
import { Route } from '@angular/router';
import { setupPending, signedIn, signedOut } from './auth/auth.guards';
import { NAV_ITEMS } from './navigation';

const placeholder = () =>
  import('./pages/placeholder.page').then((m) => m.PlaceholderPage);

/** Route data for screens shown without the shell (header, sidebar). */
export const BARE = { bare: true } as const;

/**
 * Sign-in and setup stand alone; everything else lives in the shell and needs a session.
 * Every section loads lazily. Until a module ships its own routes (`loadChildren`), its section
 * shows a placeholder; `**` keeps deep links such as /projects/1 inside the shell.
 */
export const appRoutes: Route[] = [
  {
    path: 'sign-in',
    title: 'Sign in · Vectora OS',
    data: BARE,
    canActivate: [signedOut],
    loadComponent: () =>
      import('./auth/sign-in.page').then((m) => m.SignInPage),
  },
  {
    path: 'setup',
    title: 'Set up · Vectora OS',
    data: BARE,
    canActivate: [setupPending],
    loadComponent: () => import('./auth/setup.page').then((m) => m.SetupPage),
  },
  {
    path: '',
    canActivateChild: [signedIn],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'projects' },
      ...NAV_ITEMS.map((item): Route => ({
        path: item.path,
        title: `${item.label} · Vectora OS`,
        data: { section: item.label },
        loadComponent: placeholder,
      })),
      {
        path: '**',
        title: 'Not found · Vectora OS',
        loadComponent: () =>
          import('./pages/not-found.page').then((m) => m.NotFoundPage),
      },
    ],
  },
];
