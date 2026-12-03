// SPDX-License-Identifier: AGPL-3.0-only
import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TUI_DARK_MODE, TuiButton, TuiIcon, TuiRoot } from '@taiga-ui/core';
import { CommandPalette } from './command-palette/command-palette';
import { isPaletteShortcut } from './command-palette/shortcut';
import { NAV_ITEMS } from './navigation';

/** Longest a closing dialog stays in the DOM (Taiga's leave animation) before we stop waiting. */
const CLOSE_TIMEOUT_MS = 2000;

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
  private readonly document = inject(DOCUMENT);
  protected readonly nav = NAV_ITEMS;
  /** Follows the OS until the user picks a theme; the choice is kept in localStorage (`tuiDark`). */
  protected readonly darkMode = inject(TUI_DARK_MODE);
  /** The mark has a variant per theme: the light-background one has a deeper palette. */
  protected readonly logo = computed(() =>
    this.darkMode()
      ? 'assets/brand/vectora-mark.svg'
      : 'assets/brand/vectora-mark-light.svg',
  );

  /** The palette's code loads on first use (`@defer`), not with the initial bundle. */
  protected readonly paletteLoaded = signal(false);
  protected readonly paletteOpen = signal(false);

  /** Where focus was before the palette opened; Taiga loses it when the palette is reopened mid-close. */
  private returnFocus: HTMLElement | null = null;
  private restoreTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    effect(() => {
      if (!this.paletteOpen()) {
        this.restoreFocusAfterClose();
      }
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.restoreTimer));
  }

  protected openPalette(): void {
    const active = this.document.activeElement;
    if (
      active instanceof HTMLElement &&
      active !== this.document.body &&
      !active.closest('tui-dialog')
    ) {
      this.returnFocus = active;
    }
    this.paletteLoaded.set(true);
    this.paletteOpen.set(true);
  }

  protected onDocumentKeydown(event: KeyboardEvent): void {
    if (!isPaletteShortcut(event)) {
      return;
    }
    event.preventDefault();
    if (this.paletteOpen()) {
      this.paletteOpen.set(false);
    } else {
      this.openPalette();
    }
  }

  protected toggleTheme(): void {
    this.darkMode.set(!this.darkMode());
  }

  /**
   * Taiga's focus trap restores focus when the dialog leaves the DOM, after its animation. If the palette
   * was reopened and closed again meanwhile, the trap only knows `body`; put focus back where it was.
   */
  private restoreFocusAfterClose(): void {
    clearTimeout(this.restoreTimer);
    const deadline = Date.now() + CLOSE_TIMEOUT_MS;
    const check = () => {
      if (this.paletteOpen()) {
        return;
      }
      if (this.document.querySelector('tui-dialog') && Date.now() < deadline) {
        this.restoreTimer = setTimeout(check, 50);
        return;
      }
      const active = this.document.activeElement;
      if (
        (!active || active === this.document.body) &&
        this.returnFocus?.isConnected
      ) {
        this.returnFocus.focus();
      }
    };
    this.restoreTimer = setTimeout(check, 0);
  }
}
