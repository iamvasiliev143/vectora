// SPDX-License-Identifier: AGPL-3.0-only
import { filterCommands, type PaletteCommand } from './commands';

const command = (label: string): PaletteCommand => ({
  id: label,
  label,
  icon: '@tui.search',
  run: () => undefined,
});

const COMMANDS = [
  command('Go to Projects'),
  command('Go to Issues'),
  command('Switch to dark theme'),
];

describe('filterCommands', () => {
  it('keeps everything for an empty or blank query', () => {
    expect(filterCommands(COMMANDS, '')).toEqual(COMMANDS);
    expect(filterCommands(COMMANDS, '   ')).toEqual(COMMANDS);
  });

  it('matches case-insensitively on a substring', () => {
    expect(filterCommands(COMMANDS, 'ISS').map((c) => c.label)).toEqual([
      'Go to Issues',
    ]);
  });

  it('requires every word, in any order', () => {
    expect(filterCommands(COMMANDS, 'theme dark').map((c) => c.label)).toEqual([
      'Switch to dark theme',
    ]);
    expect(filterCommands(COMMANDS, 'go dark')).toEqual([]);
  });

  it('keeps the original order', () => {
    expect(filterCommands(COMMANDS, 'go').map((c) => c.label)).toEqual([
      'Go to Projects',
      'Go to Issues',
    ]);
  });
});
