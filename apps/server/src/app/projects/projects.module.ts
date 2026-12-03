// SPDX-License-Identifier: AGPL-3.0-only
import { type DynamicModule, Module } from '@nestjs/common';
import { ProjectsController } from './projects.controller.js';
import { ProjectsService } from './projects.service.js';

/**
 * Projects (spec §4, VX-92): projects, members and the roles `authorize()` works with. Owns
 * `project` and `project_member`. Needs the database, Identity (sessions, users) and idempotency.
 */
@Module({})
export class ProjectsModule {
  static forRoot(enabled: boolean): DynamicModule {
    if (!enabled) return { module: ProjectsModule };
    return {
      module: ProjectsModule,
      global: true,
      controllers: [ProjectsController],
      providers: [ProjectsService],
      exports: [ProjectsService],
    };
  }
}
