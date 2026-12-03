// SPDX-License-Identifier: AGPL-3.0-only
import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideTaiga } from '@taiga-ui/core';
import { appRoutes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Route params and data bind to component inputs; query strings do not (they are attacker-controlled).
    provideRouter(appRoutes, withComponentInputBinding({ queryParams: false })),
    provideTaiga(),
  ],
};
