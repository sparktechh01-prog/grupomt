/// <reference types="jest" />
// @thallesp/nestjs-better-auth and better-auth ship ESM-only builds Jest's
// CJS runner can't require() directly, and a real boot needs a live
// Postgres connection this suite doesn't have — mock both, matching the
// pattern already used in src/users/*.spec.ts.
jest.mock(
  '@thallesp/nestjs-better-auth',
  () => ({
    AuthModule: { forRoot: () => ({ module: class MockBetterAuthModule {} }) },
    Public: () => () => {},
    AllowAnonymous: () => () => {},
    Roles: () => () => {},
    Session: () => () => {},
  }),
  { virtual: true },
);
jest.mock('../src/auth/auth.config', () => ({
  auth: { api: { createUser: jest.fn() } },
}));
jest.mock(
  'better-auth/crypto',
  () => ({
    generateRandomString: jest.fn(() => 'aaaaaaaaaaaa'),
    hashPassword: jest.fn((password: string) =>
      Promise.resolve(`hashed:${password}`),
    ),
    verifyPassword: jest.fn(
      ({ hash, password }: { hash: string; password: string }) =>
        Promise.resolve(hash === `hashed:${password}`),
    ),
  }),
  { virtual: true },
);

import { Test, TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma.service';
import { configureRouting } from '../src/config/configure-routing';

// No live Postgres in this suite — stub PrismaService so app.init() doesn't
// try to start Prisma's real query engine (onModuleInit -> $connect()).
class MockPrismaService {
  onModuleInit = jest.fn().mockResolvedValue(undefined);
  onModuleDestroy = jest.fn().mockResolvedValue(undefined);
}

describe('Demo API (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    process.env.SERVICE_NAME = process.env.SERVICE_NAME ?? 'api';
    process.env.SERVICE_ENVIRONMENT = process.env.SERVICE_ENVIRONMENT ?? 'test';
    process.env.SERVICE_STACK = process.env.SERVICE_STACK ?? 'nestjs';
    process.env.SERVICE_DEPLOYMENT_SERVER =
      process.env.SERVICE_DEPLOYMENT_SERVER ?? 'jest-e2e';
    process.env.SERVICE_PROJECT = process.env.SERVICE_PROJECT ?? 'grupomt';
    process.env.SERVICE_ACCESS_TOKEN =
      process.env.SERVICE_ACCESS_TOKEN ?? 'e2e-test-token-min-8-characters';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useClass(MockPrismaService)
      .compile();

    app = moduleFixture.createNestApplication();
    // Mesma configuração de main.ts — sem isto, um teste em '/api/v1/...'
    // provaria só que o controlador declara a rota, não que o processo real
    // (que passa por setGlobalPrefix/enableVersioning) responde nela.
    configureRouting(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('/ (GET) retorna hints JSON demo', async () => {
    const res = await request(app.getHttpServer()).get('/').expect(200);
    expect(res.text).toContain('demo');
  });

  it('/api/health/so sem Bearer → 401', async () => {
    await request(app.getHttpServer()).get('/api/health/so').expect(401);
  });

  it('/api/health/so com Bearer → payload norma Sparktech', async () => {
    const token = process.env.SERVICE_ACCESS_TOKEN ?? '';
    const res = await request(app.getHttpServer())
      .get('/api/health/so')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const body = res.body as {
      status: string;
      summary: unknown;
      services: unknown;
      uptime: unknown;
    };
    expect(body).toMatchObject({
      status: expect.stringMatching(/healthy|degraded|unhealthy/) as unknown,
      summary: expect.any(Object) as unknown,
      services: expect.any(Object) as unknown,
    });
    expect(typeof body.uptime).toBe('number');
  });

  // Prova que configureRouting() está mesmo activo no processo, não só
  // declarado nos controladores — main.ts e este e2e chamam a mesma função
  // (ver import acima), então uma regressão aqui apanhava um bootstrap.ts
  // que se esquecesse de a chamar.
  describe('prefixo /api + versionamento /v1 (§3.5)', () => {
    it('rota sem /v1 deixou de existir', async () => {
      await request(app.getHttpServer()).get('/api/companies/mine').expect(404);
    });

    it('rota com /v1 chega ao controlador', async () => {
      // Sessão real fica fora do alcance deste mock do Better Auth (ver
      // topo do ficheiro — Session()/AuthGuard são no-ops aqui), por isso
      // não é 200/401 que prova o encaminhamento — é não ser 404. Um session
      // undefined faz o handler rebentar a meio (500), o que só acontece
      // depois de o router já ter resolvido a rota.
      const res = await request(app.getHttpServer()).get(
        '/api/v1/companies/mine',
      );
      expect(res.status).not.toBe(404);
    });

    it('/ e /api/health/so continuam sem /v1 (contratos externos)', async () => {
      await request(app.getHttpServer()).get('/').expect(200);
      await request(app.getHttpServer()).get('/api/health/so').expect(401);
      await request(app.getHttpServer()).get('/api/v1/health/so').expect(404);
    });
  });
});
