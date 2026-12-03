// SPDX-License-Identifier: AGPL-3.0-only
import { expect, test, type Page } from '@playwright/test';

const SECTIONS = [
  'Projects',
  'Issues',
  'Documents',
  'Decisions',
  'Knowledge',
  'Agents',
  'Approvals',
  'Settings',
];

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('tui-root')).toBeAttached();
});

test('the root lands on Projects inside the shell', async ({ page }) => {
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page).toHaveTitle('Projects · Vectora OS');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Projects' }),
  ).toBeVisible();
});

test('the sidebar reaches every module and marks the current one', async ({
  page,
}) => {
  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect(nav.getByRole('link')).toHaveText(SECTIONS);

  await nav.getByRole('link', { name: 'Decisions' }).click();
  await expect(page).toHaveURL(/\/decisions$/);
  await expect(
    page.getByRole('heading', { level: 1, name: 'Decisions' }),
  ).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Decisions' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(nav.getByRole('link', { name: 'Projects' })).not.toHaveAttribute(
    'aria-current',
  );
});

test('keyboard: skip link, then the sidebar in order', async ({ page }) => {
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();

  await page.keyboard.press('Enter');
  await expect(page.locator('main#main')).toBeFocused();

  // Header controls come before the sidebar; Tab reaches the sections in their visual order.
  const nav = page.getByRole('navigation', { name: 'Main' });
  await nav.getByRole('link', { name: 'Projects' }).focus();
  await page.keyboard.press('Tab');
  await expect(nav.getByRole('link', { name: 'Issues' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/issues$/);
});

test('the theme follows the toggle and survives a reload', async ({ page }) => {
  const toDark = page.getByRole('button', { name: 'Switch to dark theme' });
  await expect(toDark).toBeVisible();
  await expect(page.locator('body')).not.toHaveAttribute('tuiTheme', 'dark');

  await toDark.click();
  await expect(page.locator('body')).toHaveAttribute('tuiTheme', 'dark');

  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('tuiTheme', 'dark');
  await expect(
    page.getByRole('button', { name: 'Switch to light theme' }),
  ).toBeVisible();
});

test('the command palette works from the keyboard', async ({ page }) => {
  await page.keyboard.press('Control+k');
  const dialog = page.getByRole('dialog', { name: 'Command palette' });
  const query = dialog.getByLabel('Type a command');
  await expect(query).toBeFocused();

  await query.fill('knowledge');
  await expect(dialog.getByRole('option')).toHaveText(['Go to Knowledge']);
  await page.keyboard.press('Enter');
  // The closing dialog restores focus when it leaves the DOM: let it go before reopening.
  await expect(page.locator('tui-dialog')).toHaveCount(0);
  await expect(page).toHaveURL(/\/knowledge$/);

  await page.keyboard.press('Control+k');
  await query.fill('go to');
  await page.keyboard.press('ArrowDown');
  await expect(dialog.getByRole('option').first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(dialog.getByRole('option').nth(1)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('tui-dialog')).toHaveCount(0);
  await expect(page).toHaveURL(/\/issues$/);

  await page.keyboard.press('Control+k');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('an unknown address shows the not-found page in the shell', async ({
  page,
}) => {
  await page.goto('/projects/1');
  await expect(page).toHaveTitle('Not found · Vectora OS');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Page not found' }),
  ).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
});

/** Text token on a stack of background tokens (bottom first), as the shell uses them. */
const PAIRS: { text: string; on: string[] }[] = [
  { text: '--tui-text-primary', on: ['--tui-background-base'] },
  { text: '--tui-text-secondary', on: ['--tui-background-base'] },
  { text: '--tui-text-action', on: ['--tui-background-base'] },
  { text: '--tui-text-primary', on: ['--tui-background-base-alt'] },
  {
    text: '--tui-text-primary',
    on: ['--tui-background-base-alt', '--tui-background-neutral-1'],
  },
  { text: '--tui-text-primary', on: ['--tui-background-elevation-1'] },
];

/** WCAG 2.x contrast of each pair, with translucent tokens composited by a canvas. */
async function contrasts(page: Page) {
  return page.evaluate((pairs) => {
    const ctx = document.createElement('canvas').getContext('2d', {
      willReadFrequently: true,
    });
    if (!ctx) throw new Error('no 2d canvas');
    const probe = document.body.appendChild(document.createElement('span'));
    const resolve = (token: string) => {
      probe.style.color = `var(${token})`;
      return getComputedStyle(probe).color;
    };
    const paint = (layers: string[]) => {
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, 1, 1);
      for (const layer of layers) {
        ctx.fillStyle = layer;
        ctx.fillRect(0, 0, 1, 1);
      }
      const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
      return [r, g, b];
    };
    const luminance = (rgb: number[]) => {
      const [r, g, b] = rgb.map((v) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const result = pairs.map(({ text, on }) => {
      const background = on.map(resolve);
      const bg = luminance(paint(['#fff', ...background]));
      const fg = luminance(paint(['#fff', ...background, resolve(text)]));
      const ratio = (Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05);
      return { pair: `${text} on ${on.join(' + ')}`, ratio };
    });
    probe.remove();
    return result;
  }, PAIRS);
}

const THEME_ATTRIBUTE = { light: null, dark: 'dark' } as const;

for (const theme of ['light', 'dark'] as const) {
  test(`semantic text tokens meet WCAG AA (4.5:1) in the ${theme} theme`, async ({
    page,
  }) => {
    await page.evaluate((dark) => {
      localStorage.setItem('tuiDark', String(dark));
    }, theme === 'dark');
    await page.reload();
    await expect
      .poll(() => page.locator('body').getAttribute('tuiTheme'))
      .toBe(THEME_ATTRIBUTE[theme]);

    const failing = (await contrasts(page)).filter((c) => c.ratio < 4.5);
    expect(failing, JSON.stringify(failing)).toEqual([]);
  });
}
