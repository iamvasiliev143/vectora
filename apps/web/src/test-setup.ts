// SPDX-License-Identifier: AGPL-3.0-only
// jsdom has no matchMedia; Taiga UI reads it (dark mode, media queries) when providers are created.
if (!window.matchMedia) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string): MediaQueryList => ({
      matches: false,
      media: query,
      onchange: null,
      // The stub must satisfy the whole MediaQueryList type, legacy listener methods included.
      // noinspection JSDeprecatedSymbols
      addListener: () => undefined,
      // noinspection JSDeprecatedSymbols
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }),
  });
}
