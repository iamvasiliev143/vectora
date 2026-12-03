// SPDX-License-Identifier: AGPL-3.0-only
import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { hostnameOf } from '../http/origin.js';
import type { ApiTokenPrincipal } from './tokens/api-token.js';
import { ApiTokenService } from './tokens/api-token.service.js';
import { MCP_CONFIG, type McpConfig } from './mcp.config.js';

export type McpRequest = IncomingMessage & {
  body?: unknown;
  vectoraPrincipal?: ApiTokenPrincipal;
};

/**
 * Guards `/mcp` (spec §6–§7): `Host` allowlist and `Origin` check against DNS rebinding,
 * then `Authorization: Bearer <token>`. Rejections never echo the token.
 */
@Injectable()
export class McpAccessGuard implements CanActivate {
  private readonly logger = new Logger('McpAccess');

  constructor(
    @Inject(MCP_CONFIG) private readonly config: McpConfig,
    @Inject(ApiTokenService) private readonly tokens: ApiTokenService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<McpRequest>();
    const res = context.switchToHttp().getResponse<ServerResponse>();

    const host = hostnameOf(req.headers.host ?? '', false);
    if (!host || !this.config.allowedHosts.includes(host)) {
      this.logger.warn(`rejected: host not allowed (${host ?? 'unparsable'})`);
      throw new ForbiddenException('Host not allowed');
    }

    const originHeader = req.headers.origin;
    if (originHeader !== undefined) {
      const origin = hostnameOf(originHeader, true);
      if (!origin || !this.config.allowedOrigins.includes(origin)) {
        this.logger.warn(
          `rejected: origin not allowed (${origin ?? 'unparsable'})`,
        );
        throw new ForbiddenException('Origin not allowed');
      }
    }

    const match = /^Bearer\s+(\S+)$/i.exec(req.headers.authorization ?? '');
    const principal = match
      ? await this.tokens.authenticate(match[1] as string)
      : null;
    if (!principal) {
      res.setHeader('WWW-Authenticate', 'Bearer realm="vectora"');
      this.logger.warn(
        `rejected: ${match ? 'invalid, expired or revoked token' : 'no bearer token'}`,
      );
      throw new UnauthorizedException('A valid bearer token is required');
    }

    req.vectoraPrincipal = principal;
    return true;
  }
}
