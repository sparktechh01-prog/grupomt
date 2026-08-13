import { Pool } from 'pg';

let pool: Pool | undefined;

/**
 * Singleton pg Pool shared between PrismaService and Better Auth's own
 * PrismaClient instance (auth.config.ts), so both consumers reuse the same
 * set of connections instead of opening independent pools.
 */
export function getPgPool(): Pool {
  if (!pool) {
    pool = new Pool({ connectionString: process.env.DATABASE_URL });
  }
  return pool;
}
