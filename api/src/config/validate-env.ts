import type { Logger } from '@nestjs/common';

interface EnvCheck {
  key: string;
  minLength?: number;
}

/**
 * Variáveis sem as quais o processo não arranca de forma segura — erro
 * silencioso mais à frente (Prisma, Better Auth) seria mais difícil de
 * diagnosticar do que falhar já no arranque.
 */
const CRITICAL: EnvCheck[] = [
  { key: 'DATABASE_URL' },
  { key: 'BETTER_AUTH_SECRET', minLength: 32 },
  { key: 'WEB_ORIGIN' },
];

/**
 * Variáveis usadas apenas pelo endpoint de health/observabilidade — um erro
 * aqui não deve derrubar o processo todo, só o diagnóstico em si (ver
 * src/health/bearer-auth.guard.ts), por isso gera aviso e não process.exit.
 */
const OBSERVABILITY: EnvCheck[] = [
  { key: 'SERVICE_NAME' },
  { key: 'SERVICE_ENVIRONMENT' },
  { key: 'SERVICE_STACK' },
  { key: 'SERVICE_DEPLOYMENT_SERVER' },
  { key: 'SERVICE_PROJECT' },
  { key: 'SERVICE_ACCESS_TOKEN', minLength: 32 },
];

function isValid(check: EnvCheck): boolean {
  const value = process.env[check.key];
  if (!value || !value.trim()) return false;
  if (check.minLength && value.length < check.minLength) return false;
  return true;
}

/**
 * Corre uma vez no arranque real do servidor (chamado a partir de
 * bootstrap() em main.ts, depois de 'dotenv/config'). Não é usado pelos
 * testes Jest, que instanciam o AppModule directamente sem passar por aqui.
 */
export function validateEnvOrExit(logger: Logger): void {
  const missingCritical = CRITICAL.filter((c) => !isValid(c));
  if (missingCritical.length > 0) {
    logger.error(
      `Configuração inválida — variáveis obrigatórias em falta ou inválidas: ${missingCritical
        .map((c) => c.key)
        .join(', ')}. Ver api/.env.example.`,
    );
    process.exit(1);
  }

  const missingObservability = OBSERVABILITY.filter((c) => !isValid(c));
  if (missingObservability.length > 0) {
    logger.warn(
      `Variáveis de observabilidade/health em falta ou inválidas: ${missingObservability
        .map((c) => c.key)
        .join(
          ', ',
        )}. GET /api/health/so responde 401 até serem corrigidas — ver api/.env.example.`,
    );
  }
}
