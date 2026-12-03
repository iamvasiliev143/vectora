// SPDX-License-Identifier: AGPL-3.0-only
import { expect, test } from '@playwright/test';

test('the root serves the Angular shell', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle('Vectora OS');
  await expect(page.locator('tui-root')).toBeAttached();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Deliberately wrong' }),
  ).toBeVisible();
});

test('the API health check answers ok', async ({ request }) => {
  const response = await request.get('/api/health');

  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({ status: 'ok' });
});

test('a client-side route falls back to index.html', async ({ page }) => {
  const response = await page.goto('/projects/1');

  expect(response?.status()).toBe(200);
  expect(response?.headers()['content-type']).toContain('text/html');
  await expect(page).toHaveTitle('Vectora OS');
  await expect(page.locator('tui-root')).toBeAttached();
});
