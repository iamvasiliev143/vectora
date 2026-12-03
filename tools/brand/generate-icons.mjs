// SPDX-License-Identifier: AGPL-3.0-only
/**
 * Renders the Vectora mark (docs/assets/vectora-mark.svg, the single source) into the raster icons
 * the web app ships: favicon.ico (16/32/48), apple-touch-icon (180), web manifest icons (192/512)
 * and a maskable 512 icon with the mark inside the safe zone. Uses the Chromium that Playwright
 * already installs for E2E, so no image library is needed. Run: `pnpm nx run web:icons`.
 * The output is committed; rerun only when the mark changes.
 */
import { chromium } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const source = join(root, 'docs', 'assets', 'vectora-mark.svg');
const publicDir = join(root, 'apps', 'web', 'public');
const iconsDir = join(publicDir, 'icons');

/** The mark's own tile colour: maskable padding must match it. */
const TILE = '#000000';

/** One PNG of the mark at `size` px; `scale` < 1 shrinks the mark inside a full tile. */
async function render(page, svg, size, scale = 1) {
  const inner = Math.round(size * scale);
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<html><body style="margin:0;background:${TILE};display:grid;place-items:center;` +
      `width:${size}px;height:${size}px">` +
      `<img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}" ` +
      `width="${inner}" height="${inner}"></body></html>`,
  );
  await page.locator('img').evaluate((img) => img.decode());
  return page.screenshot({ type: 'png', omitBackground: false });
}

/** An ICO file whose entries are PNGs (supported by every current browser). */
function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  const entries = [];
  let offset = 6 + 16 * images.length;
  for (const { size, png } of images) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += png.length;
    entries.push(entry);
  }
  return Buffer.concat([header, ...entries, ...images.map((i) => i.png)]);
}

const svg = await readFile(source, 'utf8');
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  await mkdir(iconsDir, { recursive: true });

  const favicon = [];
  for (const size of [16, 32, 48]) {
    favicon.push({ size, png: await render(page, svg, size) });
  }
  await writeFile(join(publicDir, 'favicon.ico'), ico(favicon));

  await writeFile(
    join(iconsDir, 'apple-touch-icon.png'),
    await render(page, svg, 180),
  );
  await writeFile(join(iconsDir, 'icon-192.png'), await render(page, svg, 192));
  await writeFile(join(iconsDir, 'icon-512.png'), await render(page, svg, 512));
  // Maskable: launchers may crop to a circle of 80% diameter; keep the mark inside it.
  await writeFile(
    join(iconsDir, 'icon-maskable-512.png'),
    await render(page, svg, 512, 0.7),
  );
  console.log('icons written to apps/web/public');
} finally {
  await browser.close();
}
