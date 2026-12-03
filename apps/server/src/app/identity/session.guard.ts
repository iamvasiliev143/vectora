// SPDX-License-Identifier: AGPL-3.0-only
import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import type { UserPrincipal } from '@vectora-os/authz';
import { CSRF_HEADER, SESSION_COOKIE } from '@vectora-os/contracts';
import type { IncomingMessage } from 'node:http';
import { originAllowed } from '../http/origin.js';
import { parseCookies } from './cookies.js';
import { IDENTITY_CONFIG, type IdentityConfig } from './identity.config.js';
import { type ActiveSession, SessionsService } from './sessions.service.js';

export type SessionRequest = IncomingMessage & {
  body?: unknown;
  vectoraSession?: ActiveSession;
};

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function header(req: IncomingMessage, name: string): string | undefined {
  const value = req.headers[name];
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Cross-site request checks for every state-changing browser request (ADR "local accounts"):
 * an `Origin`, when sent, must be one of the instance's; the body must be JSON, which a plain
 * HTML form cannot send without a CORS preflight.
 */
export function assertSameSiteMutation(
  req: IncomingMessage,
  config: IdentityConfig,
): void {
  if (SAFE_METHODS.has(req.method ?? 'GET')) return;
  if (!originAllowed(header(req, 'origin'), config.allowedOrigins)) {
    throw new ForbiddenException('Origin not allowed');
  }
  const type = header(req, 'content-type')?.split(';')[0]?.trim().toLowerCase();
  const hasBody =
    Number(header(req, 'content-length') ?? 0) > 0 ||
    header(req, 'transfer-encoding') !== undefined;
  if (hasBody && type !== 'application/json') {
    throw new UnsupportedMediaTypeException('Expected application/json');
  }
}

/** Origin and content-type checks for login and setup, which run before there is a session. */
@Injectable()
export class SameSiteGuard implements CanActivate {
  constructor(
    @Inject(IDENTITY_CONFIG) private readonly config: IdentityConfig,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    assertSameSiteMutation(
      context.switchToHttp().getRequest<IncomingMessage>(),
      this.config,
    );
    return true;
  }
}

/**
 * Requires a live session cookie; for state-changing methods also the CSRF token
 * (`X-XSRF-TOKEN` = the session's `XSRF-TOKEN` cookie) and the same-site checks.
 */
@Injectable()
export class SessionGuard implements CanActivate {
  private readonly logger = new Logger('Session');

  constructor(
    @Inject(SessionsService) private readonly sessions: SessionsService,
    @Inject(IDENTITY_CONFIG) private readonly config: IdentityConfig,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<SessionRequest>();
    const token = parseCookies(header(req, 'cookie')).get(SESSION_COOKIE);
    const active = await this.sessions.resolve(token);
    if (!active) throw new UnauthorizedException('Sign in required');

    if (!SAFE_METHODS.has(req.method ?? 'GET')) {
      assertSameSiteMutation(req, this.config);
      if (!this.sessions.csrfMatches(active, header(req, CSRF_HEADER))) {
        this.logger.warn(
          `rejected: CSRF token mismatch (user ${active.user.id})`,
        );
        throw new ForbiddenException('CSRF token missing or invalid');
      }
    }
    req.vectoraSession = active;
    return true;
  }
}

/** The signed-in user as an authorization principal. Project roles arrive with the Projects module. */
export function userPrincipal(active: ActiveSession): UserPrincipal {
  return {
    kind: 'user',
    userId: active.user.id,
    instanceAdmin: active.user.instanceAdmin,
    projectRoles: {},
  };
}
