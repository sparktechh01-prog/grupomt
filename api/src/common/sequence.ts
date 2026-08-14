/**
 * O suficiente de PrismaService/PrismaClient para gerar um número de série —
 * evita amarrar esta função à classe do Nest, para poder ser chamada também
 * a partir de scripts de seed, que usam PrismaClient simples sem DI.
 */
interface QueryRawCapable {
  $queryRaw<T = unknown>(
    query: TemplateStringsArray,
    ...values: unknown[]
  ): Promise<T>;
}

/**
 * Próximo número de uma série sequencial por empresa (§5.1 `codigo`:
 * "código interno sequencial por empresa, por exemplo Proj-006").
 *
 * Uma única `INSERT ... ON CONFLICT ... DO UPDATE ... RETURNING` é atómica em
 * Postgres via MVCC — duas chamadas concorrentes nunca recebem o mesmo
 * número, sem precisar de `$transaction` nem de lock explícito.
 *
 * Restrito à série 'PROJ' por agora — Projecto.codigo é o primeiro consumidor
 * real. Generalizar para todas as séries documentais (Requisição, Auto,
 * Ordem de Compra, ...) fica para a fase A1-14, quando existirem para
 * generalizar a partir de algo real.
 */
export async function nextSequenceNumber(
  prisma: QueryRawCapable,
  companyId: string,
  series: string,
): Promise<number> {
  const rows = await prisma.$queryRaw<{ value: number }[]>`
    INSERT INTO "sequence_counter" ("companyId", "series", "value")
    VALUES (${companyId}, ${series}, 1)
    ON CONFLICT ("companyId", "series")
    DO UPDATE SET "value" = "sequence_counter"."value" + 1
    RETURNING "value"
  `;
  return rows[0].value;
}

/** `Proj-006` a partir do número 6. */
export function formatProjectCode(n: number): string {
  return `Proj-${String(n).padStart(3, '0')}`;
}
