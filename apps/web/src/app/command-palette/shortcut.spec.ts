// SPDX-License-Identifier: AGPL-3.0-only
import { isPaletteShortcut } from './shortcut';

const key = (init: KeyboardEventInit) => new KeyboardEvent('keydown', init);

describe('isPaletteShortcut', () => {
  it('accepts Ctrl+K and Cmd+K', () => {
    expect(
      isPaletteShortcut(key({ code: 'KeyK', key: 'k', ctrlKey: true })),
    ).toBe(true);
    expect(
      isPaletteShortcut(key({ code: 'KeyK', key: 'k', metaKey: true })),
    ).toBe(true);
  });

  it('matches the physical key on a non-Latin layout', () => {
    expect(
      isPaletteShortcut(key({ code: 'KeyK', key: 'л', ctrlKey: true })),
    ).toBe(true);
  });

  it('ignores K without a modifier and other keys with Ctrl', () => {
    expect(isPaletteShortcut(key({ code: 'KeyK', key: 'k' }))).toBe(false);
    expect(
      isPaletteShortcut(key({ code: 'KeyJ', key: 'k', ctrlKey: true })),
    ).toBe(false);
  });

  it('leaves Ctrl+Shift+K and Ctrl+Alt+K to the browser', () => {
    expect(
      isPaletteShortcut(
        key({ code: 'KeyK', key: 'K', ctrlKey: true, shiftKey: true }),
      ),
    ).toBe(false);
    expect(
      isPaletteShortcut(
        key({ code: 'KeyK', key: 'k', ctrlKey: true, altKey: true }),
      ),
    ).toBe(false);
  });

  it('ignores auto-repeat while the keys are held', () => {
    expect(
      isPaletteShortcut(
        key({ code: 'KeyK', key: 'k', ctrlKey: true, repeat: true }),
      ),
    ).toBe(false);
  });
});
