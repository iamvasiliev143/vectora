// SPDX-License-Identifier: AGPL-3.0-only
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TuiLink } from '@taiga-ui/core';

@Component({
  selector: 'vec-not-found-page',
  imports: [RouterLink, TuiLink],
  template: `
    <h1 class="title">Page not found</h1>
    <p class="text">
      Nothing lives at this address.
      <a routerLink="/" tuiLink>Go to Projects</a>
    </p>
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
export class NotFoundPage {}
