// SPDX-License-Identifier: AGPL-3.0-only
import { chromium, expect, type FullConfig } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

/**
 * The shell needs a session (VX-12). Once per run: on a fresh stack, set the instance up through
 * the setup screen with the one-time code from the server log; otherwise sign in. The browser
 * state is saved for the specs that run signed in.
 *
 * The admin is synthetic test data for a throwaway stack (CI, a local compose stack). Never point
 * BASE_URL at a real instance: on an empty one this creates an admin with a password from the source.
 */
export const ADMIN = {
  email: process.env['E2E_ADMIN_EMAIL'] || 'admin@example.test',
  password: process.env['E2E_ADMIN_PASSWORD'] || 'correct horse battery staple',
};

/** Set by playwright.config.mts, the one place that names the file. */
export function storageStatePath(): string {
  const path = process.env['E2E_STORAGE_STATE'];
  if (!path)
    throw new Error('E2E_STORAGE_STATE is set by playwright.config.mts');
  return path;
}

const COMPOSE_FILE = join(__dirname, '../../../deploy/docker-compose.yml');

/** The newest setup code in the server log; `E2E_SETUP_CODE` wins when the log is elsewhere. */
function setupCode(): string {
  const fromEnv = process.env['E2E_SETUP_CODE'];
  if (fromEnv) return fromEnv;
  const logs = execFileSync(
    'docker',
    ['compose', '-f', COMPOSE_FILE, 'logs', '--no-color', 'vectora'],
    { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 },
  );
  // Only the setup line, and the newest one: a restart prints a new code.
  const codes = [
    ...logs.matchAll(/setup code: ([0-9A-Z]{4}(?:-[0-9A-Z]{4}){2})/g),
  ];
  const code = codes.at(-1)?.[1];
  if (!code) throw new Error('No setup code in `docker compose logs vectora`');
  return code;
}

export default async function globalSetup(config: FullConfig): Promise<void> {
  const baseURL =
    config.projects[0]?.use.baseURL ??
    (process.env['BASE_URL'] || 'http://127.0.0.1:8080');
  const browser = await chromium.launch();
  const page = await browser.newPage({ baseURL });

  const status = await (await page.request.get('/api/auth/setup')).json();
  if (status.setupRequired) {
    await page.goto('/');
    await expect(page).toHaveURL(/\/setup$/);
    await page.getByRole('textbox', { name: 'Setup code' }).fill(setupCode());
    await page.getByRole('textbox', { name: 'Admin email' }).fill(ADMIN.email);
    await page.getByRole('textbox', { name: /^Password/ }).fill(ADMIN.password);
    await page
      .getByRole('button', { name: 'Create admin and sign in' })
      .click();
  } else {
    await page.goto('/sign-in');
    await page
      .getByRole('textbox', { name: 'Email', exact: true })
      .fill(ADMIN.email);
    await page
      .getByRole('textbox', { name: 'Password', exact: true })
      .fill(ADMIN.password);
    await page.getByRole('button', { name: 'Sign in' }).click();
  }
  await expect(page).toHaveURL(/\/projects$/);

  const storageState = storageStatePath();
  mkdirSync(dirname(storageState), { recursive: true });
  await page.context().storageState({ path: storageState });
  await browser.close();
}
