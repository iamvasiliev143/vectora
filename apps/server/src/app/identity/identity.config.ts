// SPDX-License-Identifier: AGPL-3.0-only
import type { IncomingMessage } from 'node:http';
import { allowedOriginsFromEnv } from '../http/origin.js';

export const IDENTITY_CONFIG = Symbol('IdentityConfig');

/** Session lifetime (ADR "local accounts", 2026-12-03). */
export const SESSION_IDLE_MS = 7 * 24 * 60 * 60 * 1000;
export const SESSION_ABSOLUTE_MS = 30 * 24 * 60 * 60 * 1000;
/** `last_seen_at` is written at most this often, so every request does not update a row. */
export const SESSION_TOUCH_MS = 60 * 1000;

export type SecureCookies = 'auto' | 'on' | 'off';

export interface IdentityConfig {
  /** `Origin` hostnames accepted for login, setup and session mutations. */
  allowedOrigins: string[];
  /**
   * `Secure` cookie flag. `auto`: when the request came over TLS or through a proxy that says
   * `X-Forwarded-Proto: https`. Trusting that header can only add the flag, never remove it.
   */
  secureCookies: SecureCookies;
}

export function identityConfigFromEnv(
  env: NodeJS.ProcessEnv = process.env,
): IdentityConfig {
  const secure = (
    env['VECTORA_SECURE_COOKIES']?.trim() || 'auto'
  ).toLowerCase();
  if (secure !== 'auto' && secure !== 'on' && secure !== 'off') {
    throw new Error('VECTORA_SECURE_COOKIES must be auto, on or off');
  }
  return {
    allowedOrigins: allowedOriginsFromEnv(env),
    secureCookies: secure,
  };
}

export function isSecureRequest(
  req: IncomingMessage,
  mode: SecureCookies,
): boolean {
  if (mode !== 'auto') return mode === 'on';
  const tls = (req.socket as { encrypted?: boolean } | undefined)?.encrypted;
  const forwarded = req.headers['x-forwarded-proto'];
  const proto = (Array.isArray(forwarded) ? forwarded[0] : forwarded)
    ?.split(',')[0]
    ?.trim()
    .toLowerCase();
  return tls === true || proto === 'https';
}
