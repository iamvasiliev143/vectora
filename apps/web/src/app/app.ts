// SPDX-License-Identifier: AGPL-3.0-only
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TUI_DARK_MODE, TuiButton, TuiIcon, TuiRoot } from '@taiga-ui/core';
import { CommandPalette } from './command-palette/command-palette';
import { NAV_ITEMS } from './navigation';

@Component({
  imports: [
    CommandPalette,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    TuiButton,
    TuiIcon,
    TuiRoot,
  ],
  selector: 'vec-root',
  templateUrl: './app.html',
  host: { '(document:keydown)': 'onDocumentKeydown($event)' },
  styleUrl: './app.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly nav = NAV_ITEMS;
  /** Follows the OS until the user picks a theme; the choice is kept in localStorage (`tuiDark`). */
  protected readonly darkMode = inject(TUI_DARK_MODE);

  /** The palette's code loads on first use (`@defer`), not with the initial bundle. */
  protected readonly paletteLoaded = signal(false);
  protected readonly paletteOpen = signal(false);

  protected openPalette(): void {
    this.paletteLoaded.set(true);
    this.paletteOpen.set(true);
  }

  protected onDocumentKeydown(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (this.paletteOpen()) {
        this.paletteOpen.set(false);
      } else {
        this.openPalette();
      }
    }
  }

  protected toggleTheme(): void {
    this.darkMode.set(!this.darkMode());
  }

  protected focusMain(main: HTMLElement, event: Event): void {
    event.preventDefault();
    main.focus();
  }
}
