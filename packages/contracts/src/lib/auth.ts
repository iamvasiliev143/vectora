// SPDX-License-Identifier: Apache-2.0
import { z } from 'zod';

/**
 * Local accounts and browser sessions (VX-12; VX-ADR-32, 2026-12-03).
 * Endpoints live under `/api/auth`. Mutations sent with the session cookie must carry the
 * `X-XSRF-TOKEN` header with the value of the `XSRF-TOKEN` cookie.
 */

export const SESSION_COOKIE = 'vectora_session';
/**
 * The session cookie's name over HTTPS. The `__Host-` prefix makes browsers refuse it unless it is
 * Secure, Path=/ and has no Domain, so another site on the same host or a sibling subdomain cannot
 * plant its own session (VX-ADR-32).
 */
export const SECURE_SESSION_COOKIE = '__Host-vectora_session';
export const CSRF_COOKIE = 'XSRF-TOKEN';
export const CSRF_HEADER = 'x-xsrf-token';

export const PASSWORD_MIN_LENGTH = 12;
/** Upper bound so a huge body cannot make the server hash megabytes. */
export const PASSWORD_MAX_LENGTH = 1024;

export const Email = z.string().trim().max(254).pipe(z.email());

export const Password = z
  .string()
  .min(PASSWORD_MIN_LENGTH, {
    message: `Password must have at least ${PASSWORD_MIN_LENGTH} characters`,
  })
  .max(PASSWORD_MAX_LENGTH);

/**
 * Error body of `/api/auth` (and other REST endpoints): a message, plus field paths and messages
 * for invalid input. Request values never come back.
 */
export const ApiError = z.object({
  statusCode: z.number().int(),
  error: z.string().optional(),
  message: z.string(),
  /** Machine-readable reason of a refused mutation, e.g. `VERSION_CONFLICT` (contracts `projects.ts`). */
  code: z.string().optional(),
  /** With `VERSION_CONFLICT`: the version the record has now. */
  currentVersion: z.number().int().optional(),
  issues: z
    .array(z.object({ path: z.string(), message: z.string() }))
    .optional(),
});
export type ApiError = z.infer<typeof ApiError>;

/** `GET /api/auth/setup`: whether the instance still needs its first admin. */
export const SetupStatusResponse = z.object({ setupRequired: z.boolean() });
export type SetupStatusResponse = z.infer<typeof SetupStatusResponse>;

/** `POST /api/auth/setup`: creates the first instance admin with the one-time code from the server log. */
export const SetupRequest = z.object({
  setupCode: z.string().trim().min(1).max(64),
  email: Email,
  password: Password,
});
export type SetupRequest = z.infer<typeof SetupRequest>;

/** `POST /api/auth/login`. The password is not checked for length here: old passwords must still work. */
export const LoginRequest = z.object({
  email: z.string().trim().min(1).max(254),
  password: z.string().min(1).max(PASSWORD_MAX_LENGTH),
});
export type LoginRequest = z.infer<typeof LoginRequest>;

export const CurrentUser = z.object({
  id: z.uuid(),
  email: z.string(),
  instanceAdmin: z.boolean(),
});
export type CurrentUser = z.infer<typeof CurrentUser>;

/** Response of `POST /api/auth/setup`, `POST /api/auth/login` and `GET /api/auth/me`. */
export const SessionResponse = z.object({ user: CurrentUser });
export type SessionResponse = z.infer<typeof SessionResponse>;
