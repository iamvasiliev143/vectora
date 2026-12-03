// SPDX-License-Identifier: AGPL-3.0-only

/**
 * Ctrl+K or Cmd+K, by physical key, so it works on any keyboard layout (on a Cyrillic layout `key` is
 * `л`). Shift and Alt combinations are left to the browser (Ctrl+Shift+K is the Firefox console), and an
 * auto-repeating key does not toggle the palette open and shut.
 */
export function isPaletteShortcut(event: KeyboardEvent): boolean {
  return (
    event.code === 'KeyK' &&
    (event.ctrlKey || event.metaKey) &&
    !event.shiftKey &&
    !event.altKey &&
    !event.repeat
  );
}
