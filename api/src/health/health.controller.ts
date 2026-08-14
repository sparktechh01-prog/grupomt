import { Controller, Get, UseGuards, VERSION_NEUTRAL } from '@nestjs/common';
import { BearerAuthGuard } from './bearer-auth.guard';
import { HealthService } from './health.service';
import type { HealthPayload } from './health-response.types';

// Fica fora do versionamento e do prefixo /api global (ver exclude em
// main.ts) — contrato fixo Sparktech, consumido por observabilidade externa.
// O caminho absoluto '/api/health/so' fica declarado aqui, no @Get, porque
// não deve mudar quando os restantes endpoints ganharem /api/v1.
@Controller({ version: VERSION_NEUTRAL })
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
