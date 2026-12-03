// SPDX-License-Identifier: AGPL-3.0-only
import { type DynamicModule, Module } from '@nestjs/common';
import { IdempotencyService } from './idempotency.service.js';

/**
 * Shared server infrastructure (VX-ADR-33): owns `idempotency_record`; domain modules run their
 * mutations through IdempotencyService. Off without a database.
 */
@Module({})
export class IdempotencyModule {
  static forRoot(enabled: boolean): DynamicModule {
    if (!enabled) return { module: IdempotencyModule };
    return {
      module: IdempotencyModule,
      global: true,
      providers: [IdempotencyService],
      exports: [IdempotencyService],
    };
  }
}
