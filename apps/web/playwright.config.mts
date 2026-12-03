// SPDX-License-Identifier: AGPL-3.0-only
import { defineConfig, devices } from '@playwright/test';
import { nxE2EPreset } from '@nx/playwright/preset';

const preset = nxE2EPreset(import.meta.dirname, { testDir: './e2e' });

/**
 * E2E smoke against a running compose stack (VX-15, spec §9): the production image serves the web
 * shell and the API from one origin. Start it first (`cd deploy && docker compose up -d --wait`);
 * there is no dev server here. BASE_URL points elsewhere if the stack is not on the default port.
 */
export default defineConfig({
  ...preset,
  // The stack is deterministic: a failure that passes on retry is a real instability, not noise.
  retries: 0,
  // Per-test lines in the job log; the preset's HTML report stays for the failure artifact.
  reporter: [['list'], ...preset.reporter],
  use: {
    baseURL: process.env['BASE_URL'] || 'http://127.0.0.1:8080',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
