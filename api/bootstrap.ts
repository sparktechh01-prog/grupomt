/**
 * Demonstração Sparktech: validação de env por grupo (Zod) + checks de conectividade
 * falsos após PASSAR o schema onde aplicável.
 *
 * DEMO_SKIP_CONNECTIVITY=true → apenas mensagem rápida (postinstall típico).
 */

import { z } from "zod";

const serviceGroup = z.object({
  SERVICE_NAME: z.string().min(1, "SERVICE_NAME obrigatório"),
  SERVICE_ENVIRONMENT: z.string().min(1),
  SERVICE_STACK: z.string().min(1),
  SERVICE_DEPLOYMENT_SERVER: z.string().min(1),
  SERVICE_PROJECT: z.string().min(1),
  SERVICE_ACCESS_TOKEN: z.string().min(32, 'SERVICE_ACCESS_TOKEN deve ter pelo menos 32 caracteres'),
});

const databaseGroup = z.object({
  DATABASE_URL: z.string().optional(),
});

function printGroup(title: string, ok: boolean, detail?: string) {
  const mark = ok ? "✔" : "✖";
  console.log(`${mark} [${title}]`, detail ?? "");
}

async function mockConnectivity(kind: string): Promise<boolean> {
  await new Promise((r) => setTimeout(r, 15));
  console.log(`   … conectividade mock ${kind}`);
  return true;
}

async function main() {
  const skip =
    process.env.DEMO_SKIP_CONNECTIVITY === "true" ||
    process.env.DEMO_SKIP_CONNECTIVITY === "1";

  if (skip) {
    console.info(
      "\n[bootstrap] DEMO_SKIP_CONNECTIVITY ativo → sem validação estrita.",
    );
    console.info(
      "            Copie api/.env.example → api/.env e corra: pnpm run bootstrap\n",
    );
    process.exit(0);
  }

  console.info("\n[bootstrap] validação estrita das variáveis SERVICE_* …\n");
  const parsed = serviceGroup.safeParse(process.env);
  if (!parsed.success) {
    console.error(parsed.error.flatten().fieldErrors);
    printGroup("SERVICE_*", false, "corrige .env (ver api/.env.example)");
    process.exit(1);
  }
  printGroup("SERVICE_*", true);

  const dbParsed = databaseGroup.safeParse(process.env);
  printGroup(
    "database (schema)",
    dbParsed.success,
    dbParsed.success ? "(DATABASE_URL opcional)" : String(dbParsed.error),
  );

  console.info("\n[bootstrap] testes de conectividade MOCK …\n");
  const dbReachable = await mockConnectivity("database");
  const redisReachable = await mockConnectivity("redis (sempre ok em DEMO)");
  if (!dbReachable || !redisReachable) {
    process.exit(1);
  }

  printGroup(
    "conectividade",
    true,
    "DEMO só simula pings; ligar Postgres real opcionalmente via compose.dev.yml.",
  );

  console.info("\n[bootstrap] concluído com exit 0.\n");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
