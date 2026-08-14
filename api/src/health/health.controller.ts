import { Controller, Get, UseGuards } from '@nestjs/common';
import { BearerAuthGuard } from './bearer-auth.guard';
import { HealthService } from './health.service';
import type { HealthPayload } from './health-response.types';

@Controller()
export class HealthController {
  constructor(private readonly health: HealthService) {}

  /** GET /api/health/so — protegido com Bearer SERVICE_ACCESS_TOKEN. */
  @Get('api/health/so')
  @UseGuards(BearerAuthGuard)
  getSo(): HealthPayload {
    const t0 = Date.now();
    const payload = this.health.buildPayload(Date.now() - t0);
    return payload;
  }
}
