// SPDX-License-Identifier: AGPL-3.0-only
import { join } from 'node:path';
import { dataDir } from '../data-dir.js';
import { LOCALHOST, allowedOriginsFromEnv, hostList } from '../http/origin.js';

export const MCP_CONFIG = Symbol('McpConfig');

export interface McpConfig {
  /** Hostnames accepted in the `Host` header (DNS rebinding protection). */
  allowedHosts: string[];
  /** Hostnames accepted in the `Origin` header when a client sends one. */
  allowedOrigins: string[];
  /** File with API tokens (until the database lands). */
  tokensFile: string;
}

export { dataDir } from '../data-dir.js';

export function mcpConfigFromEnv(
  env: NodeJS.ProcessEnv = process.env,
): McpConfig {
  return {
    allowedHosts: [...LOCALHOST, ...hostList(env['VECTORA_ALLOWED_HOSTS'])],
    allowedOrigins: allowedOriginsFromEnv(env),
    tokensFile: join(dataDir(env), 'api-tokens.json'),
  };
}
