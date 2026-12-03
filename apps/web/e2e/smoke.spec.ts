// SPDX-License-Identifier: AGPL-3.0-only
import { expect, test } from '@playwright/test';

test('the root serves the Angular shell', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/Vectora OS$/);
  await expect(page.locator('tui-root')).toBeAttached();
  await expect(page.getByRole('link', { name: 'Vectora OS' })).toBeVisible();
});

test('the API health check answers ok', async ({ request }) => {
  const response = await request.get('/api/health');

  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({ status: 'ok' });
});

test('the page links the favicon and a web manifest whose icons load', async ({
  page,
  request,
}) => {
  await page.goto('/');
  const head = page.locator('head');
  const linked = async (selector: string) =>
    (await head.locator(selector).getAttribute('href')) ??
    `missing ${selector}`;
  const hrefs = [
    await linked('link[rel="icon"][href$=".ico"]'),
    await linked('link[rel="icon"][type="image/svg+xml"]'),
    await linked('link[rel="apple-touch-icon"]'),
  ];
  await expect(head.locator('link[rel="manifest"]')).toHaveAttribute(
    'href',
    'manifest.webmanifest',
  );
  const manifestHref = 'manifest.webmanifest';

  const manifestResponse = await request.get(`/${manifestHref}`);
  expect(manifestResponse.ok()).toBe(true);
  const manifest = (await manifestResponse.json()) as {
    name: string;
    start_url: string;
    display: string;
    icons: { src: string; sizes: string; purpose?: string }[];
  };
  expect(manifest).toMatchObject({
    name: 'Vectora OS',
    start_url: '/',
    display: 'standalone',
  });
  const sizes = manifest.icons.map((icon) => icon.sizes);
  expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']));
  expect(manifest.icons.some((icon) => icon.purpose === 'maskable')).toBe(true);

  for (const src of [...hrefs, ...manifest.icons.map((icon) => icon.src)]) {
    const response = await request.get(`/${src}`);
    expect(response.status(), src).toBe(200);
    expect(response.headers()['content-type'], src).toMatch(/^image\//);
  }
});

test('a client-side route falls back to index.html', async ({ page }) => {
  const response = await page.goto('/projects/1');

  expect(response?.status()).toBe(200);
  expect(response?.headers()['content-type']).toContain('text/html');
  await expect(page).toHaveTitle(/Vectora OS$/);
  await expect(page.locator('tui-root')).toBeAttached();
});
