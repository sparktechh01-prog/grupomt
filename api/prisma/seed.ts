import 'dotenv/config';
import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { getPgPool } from '../src/db/pg-pool';
import { seedAdmin } from '../seeds/seed-admin';
import { seedComplete } from '../seeds/seed-complete';

async function main() {
  const prisma = new PrismaClient({
    adapter: new PrismaPg(getPgPool()),
  });

  const seedMode = process.env.SEED_MODE || 'admin';
  console.info(`[seed] Iniciando execução do seed no modo: ${seedMode}`);

  try {
    if (seedMode === 'complete') {  
      await seedComplete(prisma);
    } else {
      await seedComplete(prisma);
    }
  } catch (error) {
    console.error('[seed] Erro durante a execução do seed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
    const pool = getPgPool();
    await pool.end();
    console.info('[seed] Conexões da base de dados encerradas.');
  }
}

main();
