import { Controller, Get } from '@nestjs/common';
import { HealthResponse } from '@vectora-os/contracts';

@Controller('health')
export class HealthController {
  @Get()
  get(): HealthResponse {
    return HealthResponse.parse({
      status: 'ok',
      version: process.env['VECTORA_VERSION'] ?? '0.0.0-dev',
    });
  }
}
