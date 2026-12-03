// SPDX-License-Identifier: AGPL-3.0-only
import { expect, test } from '@playwright/test';
import { ADMIN } from './global-setup';

// These start signed out.
test.use({ storageState: { cookies: [], origins: [] } });

test('a signed-out visitor lands on sign-in and comes back after signing in', async ({
  page,
}) => {
  await page.goto('/issues');
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fissues$/);
  await expect(page).toHaveTitle('Sign in · Vectora OS');
  await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0);

  await page
    .getByRole('textbox', { name: 'Email', exact: true })
    .fill(ADMIN.email);
  await page
    .getByRole('textbox', { name: 'Password', exact: true })
    .fill(ADMIN.password);
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page).toHaveURL(/\/issues$/);
  await expect(page.getByText(ADMIN.email)).toBeVisible();
});

test('a wrong password shows an alert and keeps the visitor out', async ({
  page,
}) => {
  await page.goto('/sign-in');
  await page
    .getByRole('textbox', { name: 'Email', exact: true })
    .fill(ADMIN.email);
  await page
    .getByRole('textbox', { name: 'Password', exact: true })
    .fill('not the password');
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page.getByRole('alert')).toHaveText('Invalid email or password');
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(
    page.getByRole('textbox', { name: 'Password', exact: true }),
  ).toHaveValue('');
});

test('signing out ends the session on the server', async ({ page }) => {
  await page.goto('/sign-in');
  await page
    .getByRole('textbox', { name: 'Email', exact: true })
    .fill(ADMIN.email);
  await page
    .getByRole('textbox', { name: 'Password', exact: true })
    .fill(ADMIN.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/projects$/);

  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  expect((await page.request.get('/api/auth/me')).status()).toBe(401);

  await page.goto('/projects');
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fprojects$/);
});

test('setup is closed once the instance has an admin', async ({ page }) => {
  await page.goto('/setup');
  await expect(page).toHaveURL(/\/sign-in$/);
});

test('mutations carry the CSRF token from the cookie', async ({ page }) => {
  await page.goto('/sign-in');
  await page
    .getByRole('textbox', { name: 'Email', exact: true })
    .fill(ADMIN.email);
  await page
    .getByRole('textbox', { name: 'Password', exact: true })
    .fill(ADMIN.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/projects$/);

  const csrf = (await page.context().cookies()).find(
    (c) => c.name === 'XSRF-TOKEN',
  )?.value;
  expect(csrf).toMatch(/^[A-Za-z0-9_-]{43}$/);
  const logout = page.waitForRequest('**/api/auth/logout');
  await page.getByRole('button', { name: 'Sign out' }).click();
  expect((await logout).headers()['x-xsrf-token']).toBe(csrf);
  await expect(page).toHaveURL(/\/sign-in$/);
});
