// SPDX-License-Identifier: AGPL-3.0-only
import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Stands in for a module that has not shipped its screens yet. */
@Component({
  selector: 'vec-placeholder-page',
  template: `
    <h1 class="title">{{ section() }}</h1>
    <p class="text">This section is not built yet.</p>
  `,
  styles: `
    .title {
      margin: 0 0 0.5rem;
      font: var(--tui-typography-heading-h3);
    }

    .text {
      margin: 0;
      font: var(--tui-typography-body-l);
      color: var(--tui-text-secondary);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlaceholderPage {
  /** Bound from the route's `data.section` (withComponentInputBinding). */
  readonly section = input('');
}
