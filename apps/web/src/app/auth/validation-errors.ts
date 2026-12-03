// SPDX-License-Identifier: AGPL-3.0-only
import { tuiValidationErrorsProvider } from '@taiga-ui/core';

/** Messages under the sign-in and setup fields; static text, so screen readers are not flooded. */
export const validationErrors = tuiValidationErrorsProvider({
  required: 'Required',
  email: 'Enter a valid email',
  minlength: ({ requiredLength }: { requiredLength: number }) =>
    `At least ${requiredLength} characters`,
  maxlength: ({ requiredLength }: { requiredLength: number }) =>
    `At most ${requiredLength} characters`,
});
