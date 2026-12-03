// SPDX-License-Identifier: AGPL-3.0-only
import { Route } from '@angular/router';
import { NAV_ITEMS } from './navigation';

const placeholder = () =>
  import('./pages/placeholder.page').then((m) => m.PlaceholderPage);

/**
 * Every section loads lazily. Until a module ships its own routes (`loadChildren`), its section shows
 * a placeholder; `**` keeps deep links such as /projects/1 inside the shell.
 */
export const appRoutes: Route[] = [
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
];
