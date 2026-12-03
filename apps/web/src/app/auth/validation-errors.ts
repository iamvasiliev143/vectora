// SPDX-License-Identifier: AGPL-3.0-only
import { tuiValidationErrorsProvider } from '@taiga-ui/core';

/**
 * Messages under the sign-in and setup fields. Each `tui-error` is a polite live region with an id
 * the field points at (`aria-describedby`), so the message is read with the field it belongs to.
 */
export const validationErrors = tuiValidationErrorsProvider({
  required: 'Required',
  email: 'Enter a valid email',
  minlength: ({ requiredLength }: { requiredLength: number }) =>
    `At least ${requiredLength} characters`,
  maxlength: ({ requiredLength }: { requiredLength: number }) =>
    `At most ${requiredLength} characters`,
});
