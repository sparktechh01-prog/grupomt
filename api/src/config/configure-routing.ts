import {
  RequestMethod,
  VersioningType,
  type INestApplication,
} from '@nestjs/common';

/**
 * Prefixo global + versionamento URI (§3.5 do plano de implementação).
 *
 * Extraído de `main.ts` para que o e2e a aplique também — sem isto o teste de
 * `/api/v1/...` provaria apenas que o controlador declara a rota certa, não
 * que o processo real (que passa por `setGlobalPrefix`/`enableVersioning`)
 * responde nela.
 *
 * Duas excepções, ambas contratos externos fixos que não devem levar /api
 * nem /v1:
 *  - '/' — HEALTHCHECK do Dockerfile (`GET http://.../`)
 *  - '/api/health/so' — contrato de observabilidade Sparktech
 * Ambos os controladores marcam `version: VERSION_NEUTRAL`; o exclude aqui
 * trata do prefixo.
 */
export function configureRouting(app: INestApplication): void {
  app.setGlobalPrefix('api', {
    exclude: [
      { path: '/', method: RequestMethod.GET },
      { path: 'api/health/so', method: RequestMethod.GET },
    ],
  });
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });
}
