// SPDX-License-Identifier: AGPL-3.0-only
import {
  HttpErrorResponse,
  type HttpInterceptorFn,
} from '@angular/common/http';
import { DOCUMENT } from '@angular/common';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { safeReturnUrl } from './auth.guards';
import { AuthService } from './auth.service';
import { HARD_NAVIGATE } from './hard-navigate';

/**
 * A 401 from any API call other than `/api/auth/*` means the session ended (expired, revoked):
 * forget the user and load sign-in afresh (nothing of the old session stays in memory), coming back
 * to the same page afterwards.
 */
export const sessionInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const navigate = inject(HARD_NAVIGATE);
  const location = inject(DOCUMENT).location;
  return next(req).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        req.url.startsWith('/api/') &&
        !req.url.startsWith('/api/auth/')
      ) {
        auth.markSignedOut();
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
};
