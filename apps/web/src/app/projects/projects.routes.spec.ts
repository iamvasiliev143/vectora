// SPDX-License-Identifier: AGPL-3.0-only
import { TestBed } from '@angular/core/testing';
import {
  type ActivatedRouteSnapshot,
  type RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { appRoutes } from '../app.routes';
import { AuthService } from '../auth/auth.service';
import { instanceAdmin, projectsRoutes } from './projects.routes';

describe('projectsRoutes', () => {
  it('replaces the Projects placeholder with the module', () => {
    const shell = appRoutes.find((r) => r.path === '' && r.children);
    const projects = shell?.children?.find((r) => r.path === 'projects');
    expect(projects?.loadChildren).toBeTypeOf('function');
    expect(projects?.loadComponent).toBeUndefined();
  });

  it('matches "new" before a project id and guards it', () => {
    const paths = projectsRoutes.map((r) => r.path);
    expect(paths.indexOf('new')).toBeLessThan(paths.indexOf(':projectId'));
    const create = projectsRoutes.find((r) => r.path === 'new');
    expect(create?.canActivate).toEqual([instanceAdmin]);
  });
});

describe('instanceAdmin', () => {
  async function run(user: { instanceAdmin: boolean } | null | Error) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            session: () =>
              user instanceof Error
                ? Promise.reject(user)
                : Promise.resolve(user),
          },
        },
      ],
    });
    return TestBed.runInInjectionContext(() =>
      instanceAdmin({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
  }

  it('lets an instance admin in', async () => {
    expect(await run({ instanceAdmin: true })).toBe(true);
  });

  it('sends everyone else back to the list', async () => {
    for (const user of [{ instanceAdmin: false }, null, new Error('down')]) {
      TestBed.resetTestingModule();
      const result = await run(user);
      expect(result).toBeInstanceOf(UrlTree);
      expect(String(result)).toBe('/projects');
    }
  });
});
