// SPDX-License-Identifier: AGPL-3.0-only
import {
  HttpErrorResponse,
  type HttpInterceptorFn,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { safeReturnUrl } from './auth.guards';
import { AuthService } from './auth.service';

/**
 * A 401 from any API call other than `/api/auth/*` means the session ended (expired, revoked):
 * forget the user and go to sign-in, coming back to the same page afterwards.
 */
export const sessionInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return next(req).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        req.url.startsWith('/api/') &&
        !req.url.startsWith('/api/auth/')
      ) {
        auth.markSignedOut();
        const back = safeReturnUrl(router.url);
        void router.navigate(
          ['/sign-in'],
          back === '/' ? {} : { queryParams: { next: back } },
        );
      }
      return throwError(() => error);
    }),
  );
};
