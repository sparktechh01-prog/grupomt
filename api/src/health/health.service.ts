import { Injectable } from '@nestjs/common';
import type { DependencyStatus, HealthPayload } from './health-response.types';

/** Marca temporal de arranque do processo Nest (approx. uptime para demo). */
const startedAtMs = Date.now();

@Injectable()
export class HealthService {
  /** Resposta exemplo: integrações são mockadas; só `database` aparece como “demo”. */
  buildPayload(responseTimeMs: number): HealthPayload {
    const serviceEnv = process.env.SERVICE_ENVIRONMENT ?? 'development';
    const svc = process.env.SERVICE_NAME ?? 'api';
    const stack = process.env.SERVICE_STACK ?? 'nestjs';
    const deployment = process.env.SERVICE_DEPLOYMENT_SERVER ?? 'local-demo';
    const project = process.env.SERVICE_PROJECT ?? 'architecture_demo';

    const dbConfigured = Boolean(process.env.DATABASE_URL);

    const dbStatus: DependencyStatus = dbConfigured ? 'up' : 'unknown';
    const dbHealthy = dbConfigured;

    return {
      status: dbHealthy ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString(),
      uptime: (Date.now() - startedAtMs) / 1000,
      responseTimeMs,
      environment: serviceEnv,
      service: svc,
      stack,
      deploymentServer: deployment,
      project,
      summary: {
        total: 1,
        healthy: dbHealthy ? 1 : 0,
        degraded: dbHealthy ? 0 : 1,
        unhealthy: 0,
        criticalFailures: 0,
      },
      services: {
        database: {
          critical: true,
          healthy: dbHealthy,
          status: dbStatus,
          checks: {
            configuration: {
              status: dbConfigured ? 'ok' : 'warn',
              ...(!dbConfigured && {
                message:
                  'DATABASE_URL não definida — demo modo degradado (esperado em DEV).',
              }),
            },
            connectivity: {
              status: dbConfigured ? 'ok' : 'warn',
              ...(!dbConfigured && {
                message: 'DEMO: sem Postgres real neste cenário.',
              }),
            },
            migration: {
              status: 'ok',
            },
          },
        },
      },
    };
  }
}
