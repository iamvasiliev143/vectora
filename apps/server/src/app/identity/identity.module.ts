// SPDX-License-Identifier: AGPL-3.0-only
import { type DynamicModule, Logger, Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { IDENTITY_CONFIG, type IdentityConfig } from './identity.config.js';
import { SameSiteGuard, SessionGuard } from './session.guard.js';
import { CLOCK, type Clock, SessionsService } from './sessions.service.js';
import { SetupCodeService } from './setup-code.service.js';
import { UsersService } from './users.service.js';

export interface IdentityModuleOptions {
  config: IdentityConfig;
  /** `false` without DATABASE_URL: no accounts, no `/api/auth`. */
  enabled: boolean;
  clock?: Clock;
}

/**
 * Identity (spec §4): local accounts, sessions and the first-admin setup. Owns `app_user` and
 * `session`; other modules get the signed-in user through `SessionGuard`.
 */
@Module({})
export class IdentityModule {
  static forRoot(options: IdentityModuleOptions): DynamicModule {
    if (!options.enabled) {
      new Logger(IdentityModule.name).warn(
        'DATABASE_URL is not set: accounts and sign-in are disabled',
      );
      return { module: IdentityModule };
    }
    return {
      module: IdentityModule,
      controllers: [AuthController],
      providers: [
        { provide: IDENTITY_CONFIG, useValue: options.config },
        { provide: CLOCK, useValue: options.clock ?? (() => new Date()) },
        UsersService,
        SessionsService,
        SetupCodeService,
        SessionGuard,
        SameSiteGuard,
      ],
      exports: [SessionsService, SessionGuard, IDENTITY_CONFIG],
    };
  }
}
