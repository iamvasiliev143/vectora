// SPDX-License-Identifier: AGPL-3.0-only

/** Values of a `Cookie` header. The first occurrence of a name wins; malformed pairs are skipped. */
export function parseCookies(header: string | undefined): Map<string, string> {
  const cookies = new Map<string, string>();
  for (const part of (header ?? '').split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const name = part.slice(0, eq).trim();
    let value = part.slice(eq + 1).trim();
    if (value.startsWith('"') && value.endsWith('"') && value.length >= 2) {
      value = value.slice(1, -1);
    }
    if (!name || cookies.has(name)) continue;
    try {
      cookies.set(name, decodeURIComponent(value));
    } catch {
      // not percent-encoded correctly: ignore this cookie
    }
  }
  return cookies;
}

export interface CookieOptions {
  httpOnly: boolean;
  secure: boolean;
  /** Seconds; `0` deletes the cookie. */
  maxAge: number;
}

const COOKIE_NAME = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;
const COOKIE_VALUE = /^[A-Za-z0-9\-._~]*$/;

/** `Set-Cookie` value. Always `Path=/` and `SameSite=Lax` (ADR "local accounts"). */
export function serializeCookie(
  name: string,
  value: string,
  options: CookieOptions,
): string {
  if (!COOKIE_NAME.test(name)) throw new Error(`Invalid cookie name ${name}`);
  if (!COOKIE_VALUE.test(value)) throw new Error('Invalid cookie value');
  const parts = [
    `${name}=${value}`,
    'Path=/',
    `Max-Age=${Math.max(0, Math.floor(options.maxAge))}`,
    'SameSite=Lax',
  ];
  if (options.httpOnly) parts.push('HttpOnly');
  if (options.secure) parts.push('Secure');
  return parts.join('; ');
}
