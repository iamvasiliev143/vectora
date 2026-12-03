// SPDX-License-Identifier: AGPL-3.0-only
import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import type { ServerResponse } from 'node:http';
import type { Observable } from 'rxjs';

/**
 * `Cache-Control: no-store` on every response of a controller, errors included: auth responses
 * carry the user's email and session cookies, and must not sit in a browser or proxy cache.
 * Set before the handler runs, so an exception thrown by the handler keeps it.
 */
@Injectable()
export class NoStoreInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    context
      .switchToHttp()
      .getResponse<ServerResponse>()
      .setHeader('Cache-Control', 'no-store');
    return next.handle();
  }
}
