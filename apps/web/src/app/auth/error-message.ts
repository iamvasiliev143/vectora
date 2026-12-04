// SPDX-License-Identifier: AGPL-3.0-only
import { HttpErrorResponse } from '@angular/common/http';
import type { ApiError } from '@vectora-os/contracts';

/** The machine-readable `code` of a refused mutation (`VERSION_CONFLICT`, …), if the body has one. */
export function errorCode(error: unknown): string | undefined {
  if (!(error instanceof HttpErrorResponse)) return undefined;
  const code = (error.error as Partial<ApiError> | null)?.code;
  return typeof code === 'string' ? code : undefined;
}

/** A message for the person at the screen, from an `ApiError` body or the status. */
export function errorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof HttpErrorResponse)) return fallback;
  if (error.status === 0) {
    return 'Cannot reach the server. Check the connection and try again.';
  }
  if (error.status === 429) {
    return 'Too many attempts. Wait a few minutes and try again.';
  }
  const body = error.error as Partial<ApiError> | null;
  const issue = Array.isArray(body?.issues) ? body.issues[0]?.message : null;
  if (typeof issue === 'string' && issue) return issue;
  if (typeof body?.message === 'string' && body.message) return body.message;
  return fallback;
}
