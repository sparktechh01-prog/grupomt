import { Controller, Get, VERSION_NEUTRAL } from '@nestjs/common';
import { AppService } from './app.service';

// Fica fora do prefixo /api e do versionamento — é a raiz "/" que o
// HEALTHCHECK do Dockerfile invoca (`GET http://.../`, ver Dockerfile).
// Ver exclude em main.ts.
@Controller({ version: VERSION_NEUTRAL })
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
}
