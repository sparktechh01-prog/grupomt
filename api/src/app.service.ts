import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  /** Página simples para quem visita `/` sem ler o README do monorepo. */
  getHello(): string {
    return JSON.stringify({
      demo: true,
      message:
        'Ver guia Sparktech demo em ../README.MD ou project/README.MD dentro do repo architecture.',
      healthPath: '/api/health/so (Bearer SERVICE_ACCESS_TOKEN)',
    });
  }
}
