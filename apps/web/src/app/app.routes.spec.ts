// SPDX-License-Identifier: AGPL-3.0-only
import { appRoutes } from './app.routes';
import { NAV_ITEMS } from './navigation';

describe('appRoutes', () => {
  it('redirects the root to Projects', () => {
    expect(appRoutes[0]).toMatchObject({
      path: '',
      pathMatch: 'full',
      redirectTo: 'projects',
    });
  });

  it('gives every sidebar section a lazy route with a title', () => {
    for (const item of NAV_ITEMS) {
      const route = appRoutes.find((r) => r.path === item.path);
      expect(route?.loadComponent ?? route?.loadChildren).toBeTypeOf(
        'function',
      );
      expect(route?.component).toBeUndefined();
      expect(route?.title).toBe(`${item.label} · Vectora OS`);
    }
  });

  it('ends with a lazy catch-all, so deep links stay in the shell', () => {
    const last = appRoutes.at(-1);
    expect(last?.path).toBe('**');
    expect(last?.loadComponent).toBeTypeOf('function');
  });
});
