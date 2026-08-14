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
});
