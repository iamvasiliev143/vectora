// SPDX-License-Identifier: AGPL-3.0-only
import { type DynamicModule, Logger, Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { IDENTITY_CONFIG, type IdentityConfig } from './identity.config.js';
import { LoginThrottle } from './login-throttle.js';
import { SameSiteGuard, SessionGuard } from './session.guard.js';
import { CLOCK, type Clock, SessionsService } from './sessions.service.js';
import { SetupCodeService } from './setup-code.service.js';
import { UsersService } from './users.service.js';

/**
 * Why Identity is off: no database to keep accounts in, or a worker process, which serves no
 * HTTP (and so must not print a setup code nobody can use).
 */
export type IdentityDisabledReason = 'no-database' | 'worker';

export interface IdentityModuleOptions {
  config: IdentityConfig;
  /** `null`: on. Otherwise no accounts and no `/api/auth`. */
  disabled: IdentityDisabledReason | null;
  clock?: Clock;
}

/**
 * Identity (spec §4): local accounts, sessions and the first-admin setup. Owns `app_user` and
 * `session`; other modules get the signed-in user through `SessionGuard`.
 */
@Module({})
export class IdentityModule {
  static forRoot(options: IdentityModuleOptions): DynamicModule {
    if (options.disabled === 'no-database') {
      new Logger(IdentityModule.name).warn(
        'DATABASE_URL is not set: accounts and sign-in are disabled',
      );
    }
    if (options.disabled) return { module: IdentityModule };
    const clock = options.clock ?? (() => new Date());
    return {
      module: IdentityModule,
      // Other modules use SessionGuard and UsersService without importing Identity.
      global: true,
      controllers: [AuthController],
      providers: [
        { provide: IDENTITY_CONFIG, useValue: options.config },
        { provide: CLOCK, useValue: clock },
        { provide: LoginThrottle, useValue: new LoginThrottle(clock) },
        UsersService,
        SessionsService,
        SetupCodeService,
        SessionGuard,
        SameSiteGuard,
      ],
      exports: [SessionsService, SessionGuard, UsersService, IDENTITY_CONFIG],
    };
  }
}
