// SPDX-License-Identifier: AGPL-3.0-only
import { defineConfig, devices } from '@playwright/test';
import { nxE2EPreset } from '@nx/playwright/preset';
import { join } from 'node:path';

const preset = nxE2EPreset(import.meta.dirname, { testDir: './e2e' });

/** The signed-in browser state; e2e/global-setup.ts writes it (path passed through the env). */
const STORAGE_STATE = join(
  import.meta.dirname,
  'test-output/playwright/.auth/admin.json',
);
process.env['E2E_STORAGE_STATE'] = STORAGE_STATE;

/**
 * E2E smoke against a running compose stack (VX-15, spec §9): the production image serves the web
 * shell and the API from one origin. Start it first (`cd deploy && docker compose up -d --wait`);
 * there is no dev server here. BASE_URL points elsewhere if the stack is not on the default port.
 *
 * The shell needs a session: `e2e/global-setup.ts` sets the instance up (fresh stack) or signs in
 * once, and the specs start signed in. Specs about signing in opt out with an empty storage state.
 */
export default defineConfig({
  ...preset,
  // The stack is deterministic: a failure that passes on retry is a real instability, not noise.
  retries: 0,
  // Per-test lines in the job log; the preset's HTML report stays for the failure artifact.
  reporter: [['list'], ...preset.reporter],
  globalSetup: './e2e/global-setup.ts',
  use: {
    baseURL: process.env['BASE_URL'] || 'http://127.0.0.1:8080',
    trace: 'retain-on-failure',
    storageState: STORAGE_STATE,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
