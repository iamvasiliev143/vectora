// SPDX-License-Identifier: AGPL-3.0-only
import { Module } from '@nestjs/common';
import {
  DatabaseModule,
  databaseConfigFromEnv,
} from './database/database.module.js';
import { HealthController } from './health/health.controller.js';
import { identityConfigFromEnv } from './identity/identity.config.js';
import { IdentityModule } from './identity/identity.module.js';
import { McpModule } from './mcp/mcp.module.js';
import { parseRole, queueConfigFromEnv } from './queue/queue.config.js';
import { QueueModule } from './queue/queue.module.js';

const database = databaseConfigFromEnv();

@Module({
  imports: [
    DatabaseModule.forRoot(database),
    // Workers serve no HTTP: no sign-in and no setup code there.
    IdentityModule.forRoot({
      config: identityConfigFromEnv(),
      disabled: !database
        ? 'no-database'
        : parseRole(process.env['ROLE']) === 'worker'
          ? 'worker'
          : null,
    }),
    McpModule,
    QueueModule.forRoot(queueConfigFromEnv()),
  ],
  controllers: [HealthController],
})
export class AppModule {}
