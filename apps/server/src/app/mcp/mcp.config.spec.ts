// SPDX-License-Identifier: AGPL-3.0-only
import { resolve } from 'node:path';
import { listenHost } from '../configure-app.js';
import { hostnameOf } from '../http/origin.js';
import { dataDir, mcpConfigFromEnv } from './mcp.config.js';

describe('MCP config', () => {
  it('allows only localhost unless the admin adds hosts and origins', () => {
    const config = mcpConfigFromEnv({});
    expect(config.allowedHosts).toEqual(['localhost', '127.0.0.1', '[::1]']);
    expect(config.allowedOrigins).toEqual(['localhost', '127.0.0.1', '[::1]']);

    const extended = mcpConfigFromEnv({
      VECTORA_ALLOWED_HOSTS: ' Vectora.Internal , ',
      VECTORA_ALLOWED_ORIGINS: 'app.example',
    });
    expect(extended.allowedHosts).toContain('vectora.internal');
    expect(extended.allowedOrigins).toContain('app.example');
  });

  it('keeps tokens in the data directory', () => {
    expect(dataDir({ VECTORA_DATA_DIR: '/data' })).toBe(resolve('/data'));
    expect(mcpConfigFromEnv({ VECTORA_DATA_DIR: '/data' }).tokensFile).toBe(
      resolve('/data', 'api-tokens.json'),
    );
    expect(dataDir({})).toBe(resolve('.vectora-data'));
  });

  it('binds to loopback unless HOST is set', () => {
    expect(listenHost({})).toBe('127.0.0.1');
    expect(listenHost({ HOST: '0.0.0.0' })).toBe('0.0.0.0');
  });

  it('extracts hostnames from Host and Origin values', () => {
    expect(hostnameOf('localhost:8080', false)).toBe('localhost');
    expect(hostnameOf('[::1]:8080', false)).toBe('[::1]');
    expect(hostnameOf('http://LOCALHOST:4200', true)).toBe('localhost');
    expect(hostnameOf('null', true)).toBeNull();
    expect(hostnameOf('', false)).toBeNull();
  });
});
