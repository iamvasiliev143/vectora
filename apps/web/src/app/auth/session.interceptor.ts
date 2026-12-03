// SPDX-License-Identifier: AGPL-3.0-only
import {
  HttpErrorResponse,
  type HttpInterceptorFn,
} from '@angular/common/http';
import { DOCUMENT } from '@angular/common';
import { inject } from '@angular/core';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { safeReturnUrl } from './auth.guards';
import { AuthService } from './auth.service';
import { HARD_NAVIGATE } from './hard-navigate';

/**
 * A 401 from an API call other than `/api/auth/*` may mean the session ended (expired, revoked).
 * The server is asked (`/api/auth/me`); only when the session is really gone does the app forget the
 * user and load sign-in afresh (nothing of the old session stays in memory), coming back to the same
 * page afterwards. A 401 for another reason while the session lives must not start a reload loop.
 */
export const sessionInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const navigate = inject(HARD_NAVIGATE);
  const location = inject(DOCUMENT).location;
  return next(req).pipe(
    catchError((error: unknown) => {
      if (!(
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        req.url.startsWith('/api/') &&
        !req.url.startsWith('/api/auth/')
      )) {
        return throwError(() => error);
      }
      return from(auth.sessionEnded()).pipe(
        switchMap((ended) => {
          if (ended) {
            const back = safeReturnUrl(location.pathname + location.search);
            navigate(
              back === '/'
                ? '/sign-in'
                : `/sign-in?next=${encodeURIComponent(back)}`,
            );
          }
          return throwError(() => error);
        }),
      );
    }),
  );
};
