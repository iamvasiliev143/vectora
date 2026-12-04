// SPDX-License-Identifier: AGPL-3.0-only
import { tuiValidationErrorsProvider } from '@taiga-ui/core';
import { PROJECT_KEY_MESSAGE } from '@vectora-os/contracts';

/** Messages under the project form fields; the key's rule and text come from contracts. */
export const projectValidationErrors = tuiValidationErrorsProvider({
  required: 'Required',
  email: 'Enter a valid email',
  pattern: PROJECT_KEY_MESSAGE,
  maxlength: ({ requiredLength }: { requiredLength: number }) =>
    `At most ${requiredLength} characters`,
});
