// SPDX-License-Identifier: AGPL-3.0-only
import { DOCUMENT } from '@angular/common';
import { InjectionToken, inject } from '@angular/core';

/**
 * A full page load to a path of this app. Used when a session ends (sign-out, 401): reloading drops
 * everything the previous user's session left in memory (services, signals, caches), which an
 * in-app navigation would keep. Tests replace it.
 */
export const HARD_NAVIGATE = new InjectionToken<(path: string) => void>(
  'HardNavigate',
  {
    providedIn: 'root',
    factory: () => {
      const location = inject(DOCUMENT).location;
      return (path: string) => location.assign(path);
    },
  },
);
