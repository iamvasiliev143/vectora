// SPDX-License-Identifier: AGPL-3.0-only
import {
  ChangeDetectionStrategy,
  Injector,
  afterNextRender,
  Component,
  computed,
  effect,
  inject,
  model,
  signal,
  untracked,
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

  readonly open = model(false);
  protected readonly query = signal('');
  /** Unique per opening: a closing dialog can still be in the DOM while the next one opens. */
  protected readonly listId = signal('');
  protected readonly inputId = signal('');
  private openings = 0;
  private readonly injector = inject(Injector);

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
    // A fresh query every time the palette opens.
    effect(() => {
      if (this.open()) {
        untracked(() => {
          this.query.set('');
          this.openings += 1;
          this.listId.set(`vec-palette-list-${this.openings}`);
          this.inputId.set(`vec-palette-query-${this.openings}`);
          this.focusQueryOnOpen(this.inputId());
        });
      }
    });
  }

  /**
   * Focus the query field once the dialog is rendered. Taiga's focus trap first focuses the dialog in a
   * microtask; ours runs after it. Unlike `tuiAutoFocus`, which waits for the enter animation, this never
   * pulls focus back from an option the user already reached with the arrow keys.
   */
  private focusQueryOnOpen(id: string): void {
    afterNextRender(
      () =>
        queueMicrotask(() => {
          const input = document.getElementById(id);
          const dialog = input?.closest('tui-dialog');
          const active = document.activeElement;
          if (
            input &&
            (!active ||
              !dialog?.querySelector('tui-data-list')?.contains(active))
          ) {
            input.focus();
          }
        }),
      { injector: this.injector },
    );
  }

  protected onQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected runFirst(): void {
    const [first] = this.matches();
    if (first) {
      this.run(first);
    }
  }

  protected focusList(event: Event): void {
    event.preventDefault();
    // The dialog renders through Taiga's portal, outside this view: find this dialog's list.
    (event.target as HTMLElement)
      .closest('tui-dialog')
      ?.querySelector<HTMLElement>('tui-data-list [tuiOption]')
      ?.focus();
  }

  protected run(command: PaletteCommand): void {
    this.open.set(false);
    command.run();
  }
}
