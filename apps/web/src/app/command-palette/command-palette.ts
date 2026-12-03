// SPDX-License-Identifier: AGPL-3.0-only
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  model,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import {
  TUI_DARK_MODE,
  TuiDataList,
  TuiDialog,
  TuiIcon,
  TuiInput,
  TuiLabel,
  TuiTextfield,
} from '@taiga-ui/core';
import { NAV_ITEMS } from '../navigation';
import { filterCommands, type PaletteCommand } from './commands';

/**
 * A dialog that filters commands as you type. Enter runs the first match, the arrow keys move through
 * the list, Escape closes it (Taiga's dialog traps focus and restores it on close). The shell opens it
 * (Ctrl/Cmd+K or the header button) and loads it lazily on first use.
 */
@Component({
  selector: 'vec-command-palette',
  imports: [TuiDataList, TuiDialog, TuiIcon, TuiInput, TuiLabel, TuiTextfield],
  templateUrl: './command-palette.html',
  styleUrl: './command-palette.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CommandPalette {
  private readonly router = inject(Router);
  private readonly darkMode = inject(TUI_DARK_MODE);
  private readonly injector = inject(Injector);
  // The dialog content is this component's template rendered through Taiga's portal; queries see it.
  private readonly queryInput =
    viewChild<ElementRef<HTMLInputElement>>('queryInput');
  private readonly list = viewChild('list', { read: ElementRef });

  readonly open = model(false);
  protected readonly query = signal('');

  private readonly commands = computed<readonly PaletteCommand[]>(() => [
    ...NAV_ITEMS.map((item) => ({
      id: `go:${item.path}`,
      label: `Go to ${item.label}`,
      icon: item.icon,
      run: () => void this.router.navigate(['/', item.path]),
    })),
    {
      id: 'theme:toggle',
      label: this.darkMode() ? 'Switch to light theme' : 'Switch to dark theme',
      icon: this.darkMode() ? '@tui.sun' : '@tui.moon',
      run: () => this.darkMode.set(!this.darkMode()),
    },
  ]);

  protected readonly matches = computed(() =>
    filterCommands(this.commands(), this.query()),
  );

  constructor() {
    // A fresh query and a focused field every time the palette opens.
    effect(() => {
      if (this.open()) {
        untracked(() => {
          this.query.set('');
          this.focusQueryOnOpen();
        });
      }
    });
  }

  /**
   * Taiga's focus trap focuses the dialog itself in a microtask once it is created; this runs after
   * it. Unlike `tuiAutoFocus`, which waits for the enter animation, it never pulls focus back from an
   * option the user already reached with the arrow keys.
   */
  private focusQueryOnOpen(): void {
    afterNextRender(
      () =>
        queueMicrotask(() => {
          const list = this.list()?.nativeElement as HTMLElement | undefined;
          if (!list?.contains(list.ownerDocument.activeElement)) {
            this.queryInput()?.nativeElement.focus();
          }
        }),
      { injector: this.injector },
    );
  }

  protected onQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected onEnter(event: Event): void {
    // Enter that confirms an IME composition must not run a command.
    if ((event as KeyboardEvent).isComposing) {
      return;
    }
    const [first] = this.matches();
    if (first) {
      this.run(first);
    }
  }

  protected focusList(): void {
    const list = this.list()?.nativeElement as HTMLElement | undefined;
    list?.querySelector<HTMLElement>('[tuiOption]')?.focus();
  }

  protected run(command: PaletteCommand): void {
    this.open.set(false);
    command.run();
  }
}
