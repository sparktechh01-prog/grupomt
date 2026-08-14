import 'dotenv/config';
import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { getPgPool } from '../src/db/pg-pool';
import { seedAdmin } from '../seeds/seed-admin';
import { seedRbac } from '../seeds/seed-rbac';
import { seedDemo } from '../seeds/seed-demo';

// Modos de seed disponíveis. O antigo modo `complete` semeava o domínio
// Greenbush (leads, propostas, catálogo de eventos, ...) e foi removido com
// esse domínio — ver API-IMPLEMENTATION-PLAN.md §2.4, tarefa A0-05.
//
// admin — RBAC + super admin. Seguro para qualquer ambiente (é o omisso).
// dev   — admin + Grupo M&T, quatro empresas, um utilizador por papel-chave
//         e um projecto de demonstração. Recusa-se a correr em produção
//         (ver seeds/seed-demo.ts) — só para desenvolvimento local.
const SEED_MODES = ['admin', 'dev'] as const;
type SeedMode = (typeof SEED_MODES)[number];

function resolveSeedMode(raw: string | undefined): SeedMode {
  if (!raw) return 'admin';
  if ((SEED_MODES as readonly string[]).includes(raw)) return raw as SeedMode;
  throw new Error(
    `SEED_MODE inválido: '${raw}'. Valores permitidos: ${SEED_MODES.join(', ')}.`,
  );
}

async function main() {
  // Falha antes de abrir ligações se o modo for inválido — anteriormente um
  // SEED_MODE desconhecido caía silenciosamente no ramo `else`.
  const seedMode = resolveSeedMode(process.env.SEED_MODE);

  const prisma = new PrismaClient({
    adapter: new PrismaPg(getPgPool()),
  });

  console.info(`[seed] Iniciando execução do seed no modo: ${seedMode}`);

  try {
    // O catálogo de papéis (§3.3/§23) é infra-estrutura, não dados de exemplo:
    // corre em todos os modos e é idempotente.
    await seedRbac(prisma);
    await seedAdmin(prisma);

    if (seedMode === 'dev') {
      await seedDemo(prisma);
    }
  } catch (error) {
    console.error('[seed] Erro durante a execução do seed:', error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
    const pool = getPgPool();
    await pool.end();
    console.info('[seed] Conexões da base de dados encerradas.');
  }
}

main();
