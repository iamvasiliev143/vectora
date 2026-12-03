// SPDX-License-Identifier: AGPL-3.0-only
import type { FormGroup } from '@angular/forms';

/**
 * After a submit with errors: every error becomes visible and focus moves to the first invalid
 * field. Taiga's `tuiInput` (TuiNativeValidator) then sets `aria-invalid` and points the field's
 * `aria-describedby` at its `tui-error`, so a screen reader reads the field with its message.
 */
export function revealErrors(form: FormGroup, host: HTMLElement): void {
  form.markAllAsTouched();
  const first = Object.entries(form.controls).find(([, c]) => c.invalid)?.[0];
  if (!first) return;
  host
    .querySelector<HTMLInputElement>(`input[formcontrolname="${first}"]`)
    ?.focus();
}
