// SPDX-License-Identifier: AGPL-3.0-only
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Inject,
  Logger,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  CSRF_COOKIE,
  LoginRequest,
  SECURE_SESSION_COOKIE,
  SESSION_COOKIE,
  SessionResponse,
  SetupRequest,
  SetupStatusResponse,
} from '@vectora-os/contracts';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { serializeCookie } from './cookies.js';
import { HashQueueFullError } from './password.js';
import { NoStoreInterceptor } from './no-store.interceptor.js';
import {
  IDENTITY_CONFIG,
  type IdentityConfig,
  isSecureRequest,
} from './identity.config.js';
import {
  accountKey,
  addressKey,
  LoginThrottle,
  THROTTLE_RULES,
} from './login-throttle.js';
import {
  assertSameSiteMutation,
  assertSessionMutation,
  SameSiteGuard,
  SessionGuard,
  type SessionRequest,
  sessionToken,
} from './session.guard.js';
import {
  CLOCK,
  type Clock,
  type IssuedSession,
  SessionsService,
} from './sessions.service.js';
import { SetupCodeService } from './setup-code.service.js';
import { type UserRecord, UsersService } from './users.service.js';

/** Field paths and messages only: request values (passwords, emails) never reach the response. */
interface Schema<T> {
  safeParse(input: unknown):
    | { success: true; data: T }
    | {
        success: false;
        error: { issues: { path: PropertyKey[]; message: string }[] };
      };
}

function parse<T>(schema: Schema<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new BadRequestException({
      statusCode: HttpStatus.BAD_REQUEST,
      error: 'Bad Request',
      message: 'Invalid request',
      issues: result.error.issues.map((issue) => ({
        path: issue.path.map(String).join('.'),
        message: issue.message,
      })),
    });
  }
  return result.data;
}

/** 429 with `Retry-After`; the same answer whether or not the account exists. */
function tooManyAttempts(res: ServerResponse, seconds: number): never {
  res.setHeader('Retry-After', String(seconds));
  throw new HttpException(
    {
      statusCode: HttpStatus.TOO_MANY_REQUESTS,
      error: 'Too Many Requests',
      message: 'Too many attempts. Try again later.',
    },
    HttpStatus.TOO_MANY_REQUESTS,
  );
}

/** A full argon2 queue becomes the same 429 as the attempt limit; anything else propagates. */
function rethrowBusy(error: unknown, res: ServerResponse): never {
  if (error instanceof HashQueueFullError) tooManyAttempts(res, 5);
  throw error;
}

/**
 * Local accounts and browser sessions (VX-12, VX-ADR-32). Responses carry the user's email, so
 * none of them may be cached. Session operations take no idempotencyKey/expectedVersion: an
 * accepted exemption (VX-ADR-32, 2026-12-03).
 */
@Controller('auth')
@UseInterceptors(NoStoreInterceptor)
export class AuthController {
  private readonly logger = new Logger('Auth');

  constructor(
    @Inject(UsersService) private readonly users: UsersService,
    @Inject(SessionsService) private readonly sessions: SessionsService,
    @Inject(SetupCodeService) private readonly setupCode: SetupCodeService,
    @Inject(LoginThrottle) private readonly throttle: LoginThrottle,
    @Inject(IDENTITY_CONFIG) private readonly config: IdentityConfig,
    @Inject(CLOCK) private readonly now: Clock,
  ) {}

  @Get('setup')
  async setupStatus(): Promise<SetupStatusResponse> {
    return { setupRequired: !(await this.users.hasUsers()) };
  }

  @Post('setup')
  @UseGuards(SameSiteGuard)
  async setup(
    @Body() body: unknown,
    @Req() req: IncomingMessage,
    @Res({ passthrough: true }) res: ServerResponse,
  ): Promise<SessionResponse> {
    const address = addressKey(req.socket.remoteAddress);
    const wait = this.throttle.retryAfter(address, THROTTLE_RULES.setup);
    if (wait > 0) tooManyAttempts(res, wait);

    const input = parse(SetupRequest, body);
    // Checked and counted with no await in between, so parallel guesses all count.
    if (!this.setupCode.matches(input.setupCode)) {
      this.throttle.recordFailure(address, THROTTLE_RULES.setup);
      if (await this.users.hasUsers()) {
        throw new ConflictException('The instance is already set up');
      }
      this.logger.warn('rejected: wrong setup code');
      throw new ForbiddenException('Invalid setup code');
    }
    if (await this.users.hasUsers()) {
      throw new ConflictException('The instance is already set up');
    }
    const user = await this.users
      .createFirstAdmin(input.email, input.password)
      .catch((error: unknown) => rethrowBusy(error, res));
    if (!user) throw new ConflictException('The instance is already set up');
    this.setupCode.consume();
    this.logger.log(`first instance admin created (user ${user.id})`);
    return this.signIn(user, req, res);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @UseGuards(SameSiteGuard)
  async login(
    @Body() body: unknown,
    @Req() req: IncomingMessage,
    @Res({ passthrough: true }) res: ServerResponse,
  ): Promise<SessionResponse> {
    const input = parse(LoginRequest, body);
    // Checked before any password work, so a blocked attacker costs no argon2 at all.
    const account = accountKey(input.email);
    const address = addressKey(req.socket.remoteAddress);
    const wait = Math.max(
      this.throttle.retryAfter(account, THROTTLE_RULES.account),
      this.throttle.retryAfter(address, THROTTLE_RULES.address),
    );
    if (wait > 0) {
      this.logger.warn('rejected: too many sign-in attempts');
      tooManyAttempts(res, wait);
    }

    // Counted before the password check, so concurrent attempts cannot all pass the limit above;
    // a success gives its slot back.
    this.throttle.recordFailure(account, THROTTLE_RULES.account);
    this.throttle.recordFailure(address, THROTTLE_RULES.address);
    const user = await this.users
      .authenticate(input.email, input.password)
      .catch((error: unknown) => {
        // Not a wrong password: the attempt does not count against the user.
        this.throttle.forgiveOne(account);
        this.throttle.forgiveOne(address);
        return rethrowBusy(error, res);
      });
    if (!user) {
      // Same answer for an unknown email and a wrong password; the email is not logged.
      this.logger.warn('rejected: invalid credentials');
      throw new UnauthorizedException('Invalid email or password');
    }
    this.throttle.reset(account);
    this.throttle.forgiveOne(address);
    return this.signIn(user, req, res);
  }

  /**
   * Ends the session and clears the cookies. With a live session the CSRF token is required;
   * without one (expired, already signed out) there is nothing to protect, and the cookies are
   * cleared anyway.
   */
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Req() req: IncomingMessage,
    @Res({ passthrough: true }) res: ServerResponse,
  ): Promise<void> {
    assertSameSiteMutation(req, this.config);
    const active = await this.sessions.resolve(sessionToken(req, this.config));
    if (active) {
      assertSessionMutation(req, active, this.sessions, this.config);
      await this.sessions.revoke(active.sessionId);
    }
    this.setCookies(req, res, null);
  }

  @Get('me')
  @UseGuards(SessionGuard)
  me(@Req() req: SessionRequest): SessionResponse {
    const active = req.vectoraSession;
    if (!active) throw new UnauthorizedException('Sign in required');
    return SessionResponse.parse({ user: active.user });
  }

  private async signIn(
    user: UserRecord,
    req: IncomingMessage,
    res: ServerResponse,
  ): Promise<SessionResponse> {
    const issued = await this.sessions.create(user.id);
    this.setCookies(req, res, issued);
    return SessionResponse.parse({ user });
  }

  /** `issued === null` clears the cookies. */
  private setCookies(
    req: IncomingMessage,
    res: ServerResponse,
    issued: IssuedSession | null,
  ): void {
    const secure = isSecureRequest(req, this.config.secureCookies);
    const maxAge = issued
      ? (issued.absoluteExpiresAt.getTime() - this.now().getTime()) / 1000
      : 0;
    res.setHeader('Set-Cookie', [
      serializeCookie(
        secure ? SECURE_SESSION_COOKIE : SESSION_COOKIE,
        issued?.token ?? '',
        { httpOnly: true, secure, maxAge },
      ),
      // Readable by the web app, which echoes it in the X-XSRF-TOKEN header. A planted value is
      // useless: the header is checked against the session's own stored hash.
      serializeCookie(CSRF_COOKIE, issued?.csrfToken ?? '', {
        httpOnly: false,
        secure,
        maxAge,
      }),
    ]);
  }
}
