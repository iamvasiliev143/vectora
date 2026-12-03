// SPDX-License-Identifier: AGPL-3.0-only
// jsdom has no matchMedia; Taiga UI reads it (dark mode, media queries) when providers are created.
// Only the modern MediaQueryList surface is stubbed: the deprecated addListener/removeListener are left out.
if (!window.matchMedia) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }),
  });
}
