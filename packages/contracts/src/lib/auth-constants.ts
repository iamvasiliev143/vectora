// SPDX-License-Identifier: Apache-2.0
/**
 * Names and limits of local accounts and browser sessions (VX-12; VX-ADR-32, 2026-12-03), kept
 * free of zod so the web app can use them without bundling the schemas.
 * Mutations sent with the session cookie must carry the `X-XSRF-TOKEN` header with the value of
 * the `XSRF-TOKEN` cookie.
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
