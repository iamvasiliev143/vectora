// SPDX-License-Identifier: AGPL-3.0-only

/** Hostnames always accepted: the instance binds to loopback by default (spec §7). */
export const LOCALHOST = ['localhost', '127.0.0.1', '[::1]'];

/** Comma-separated env value → lower-cased, trimmed, non-empty items. */
export function hostList(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

/** `Origin` hostnames the instance accepts: loopback plus `VECTORA_ALLOWED_ORIGINS`. */
export function allowedOriginsFromEnv(
  env: NodeJS.ProcessEnv = process.env,
): string[] {
  return [...LOCALHOST, ...hostList(env['VECTORA_ALLOWED_ORIGINS'])];
}

/** Hostname of a `Host` or `Origin` value, lower-cased, or `null` if it does not parse. */
export function hostnameOf(value: string, isOrigin: boolean): string | null {
  try {
    return (
      new URL(isOrigin ? value : `http://${value}`).hostname.toLowerCase() ||
      null
    );
  } catch {
    return null;
  }
}

/** `true` when there is no `Origin` header (non-browser client) or its hostname is allowed. */
export function originAllowed(
  origin: string | undefined,
  allowed: readonly string[],
): boolean {
  if (origin === undefined) return true;
  const host = hostnameOf(origin, true);
  return host !== null && allowed.includes(host);
}
