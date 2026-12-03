// SPDX-License-Identifier: AGPL-3.0-only
import type { Page } from '@playwright/test';

// Hand-written a11y checks shared by the specs (TD-1: no axe in E2E yet).

/**
 * WCAG 2.x contrast of an element's text against what is actually painted behind it: every ancestor
 * background, translucent layers included, composited on a canvas. Runs in the page.
 */
export const measureContrast = (el: Element): number => {
  const ctx = document.createElement('canvas').getContext('2d', {
    willReadFrequently: true,
  });
  if (!ctx) throw new Error('no 2d canvas');
  const layers: string[] = [];
  for (let node: Element | null = el; node; node = node.parentElement) {
    const background = getComputedStyle(node).backgroundColor;
    if (background !== 'rgba(0, 0, 0, 0)' && background !== 'transparent') {
      layers.unshift(background);
    }
  }
  const paint = (colors: string[]) => {
    ctx.clearRect(0, 0, 1, 1);
    for (const color of ['#fff', ...colors]) {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
    }
    return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)];
  };
  const luminance = (rgb: number[]) => {
    const [r, g, b] = rgb.map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const bg = luminance(paint(layers));
  const fg = luminance(paint([...layers, getComputedStyle(el).color]));
  return (Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05);
};

/** Wait for Taiga's colour transitions after a hover or focus change to finish. */
export const settle = (page: Page) =>
  page.waitForFunction(() =>
    document
      .getAnimations()
      .every((a) => !(a instanceof CSSTransition) || a.playState !== 'running'),
  );
