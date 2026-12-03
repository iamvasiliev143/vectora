// SPDX-License-Identifier: AGPL-3.0-only
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Logger,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import {
  CSRF_COOKIE,
  LoginRequest,
  SESSION_COOKIE,
  SessionResponse,
  SetupRequest,
  SetupStatusResponse,
} from '@vectora-os/contracts';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { serializeCookie } from './cookies.js';
import {
  IDENTITY_CONFIG,
  type IdentityConfig,
  isSecureRequest,
} from './identity.config.js';
import {
  SameSiteGuard,
  SessionGuard,
  type SessionRequest,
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
      message: 'Invalid request',
      issues: result.error.issues.map((issue) => ({
        path: issue.path.map(String).join('.'),
        message: issue.message,
      })),
    });
  }
  return result.data;
}

/** Local accounts and browser sessions (VX-12; ADR "local accounts", 2026-12-03). */
@Controller('auth')
export class AuthController {
  private readonly logger = new Logger('Auth');

  constructor(
    @Inject(UsersService) private readonly users: UsersService,
    @Inject(SessionsService) private readonly sessions: SessionsService,
    @Inject(SetupCodeService) private readonly setupCode: SetupCodeService,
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
    const input = parse(SetupRequest, body);
    if (await this.users.hasUsers()) {
      throw new ConflictException('The instance is already set up');
    }
    if (!this.setupCode.matches(input.setupCode)) {
      this.logger.warn('rejected: wrong setup code');
      throw new ForbiddenException('Invalid setup code');
    }
    const user = await this.users.createFirstAdmin(input.email, input.password);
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
    const user = await this.users.authenticate(input.email, input.password);
    if (!user) {
      // Same answer for an unknown email and a wrong password; the email is not logged.
      this.logger.warn('rejected: invalid credentials');
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.signIn(user, req, res);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(SessionGuard)
  async logout(
    @Req() req: SessionRequest,
    @Res({ passthrough: true }) res: ServerResponse,
  ): Promise<void> {
    const active = req.vectoraSession;
    if (active) await this.sessions.revoke(active.sessionId);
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

  /** `issued === null` clears both cookies. */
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
      serializeCookie(SESSION_COOKIE, issued?.token ?? '', {
        httpOnly: true,
        secure,
        maxAge,
      }),
      // Readable by the web app, which echoes it in the X-XSRF-TOKEN header.
      serializeCookie(CSRF_COOKIE, issued?.csrfToken ?? '', {
        httpOnly: false,
        secure,
        maxAge,
      }),
    ]);
  }
}
