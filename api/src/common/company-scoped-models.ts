/**
 * Registo dos modelos cujos registos pertencem a uma empresa (Mapa Funcional
 * §2.3 regra 1: "todo o registo operacional carrega obrigatoriamente
 * empresa_id. Não existe registo órfão de empresa").
 *
 * O ScopedPrismaService injecta `companyId` no WHERE de toda a leitura e no
 * DATA de toda a escrita destes modelos. Um modelo fora desta lista NÃO é
 * filtrado — por isso a lista é verificada por teste contra o schema:
 * `company-scoped-models.spec.ts` falha se algum modelo ganhar `companyId`
 * sem ser registado aqui.
 *
 * As chaves são os nomes de modelo do Prisma (não os `@@map`), porque é isso
 * que a extensão `$allOperations` recebe em `model`.
 */
export const COMPANY_SCOPED_MODELS = new Set<string>([
  'BankAccount',
  'CompanyMembership',
  'AtribuicaoAcesso',
  'Projecto',
  'NoOrcamental',
  'ArtigoMapaQuantidades',
  // A2+: OrcamentoNo, ...
  // A3+: AutoMedicao, FacturaEmitida, Recebimento, ...
  // A4+: BAM, Requisicao, OrdemCompra, Armazem, MovimentoStock, ...
]);

/**
 * Modelos que têm `companyId` mas que deliberadamente NÃO são filtrados,
 * com o motivo. Existe para que uma excepção seja uma decisão escrita e
 * revista, não um esquecimento silencioso.
 */
export const COMPANY_SCOPE_EXEMPTIONS = new Map<string, string>([
  [
    'AuditLog',
    'Escreve a partir de muitos contextos de empresa diferentes, e às vezes ' +
      'nenhum (eventos de entidades de grupo como User) — o companyId vem ' +
      'explícito de cada chamador via AuditService, não injectado pelo ' +
      'ScopedPrismaService. Forçar todo o log de auditoria a passar por um ' +
      'companyId de sessão impediria auditar acções sem empresa activa.',
  ],
  [
    'SequenceCounter',
    'Acedido via $queryRaw (INSERT...ON CONFLICT...RETURNING, ver ' +
      'src/common/sequence.ts), fora da extensão $allOperations do ' +
      'ScopedPrismaService — SQL em bruto não passa pela query engine que a ' +
      'extensão intercepta. Registá-lo aqui seria enganoso: implicaria uma ' +
      'protecção que não existe. O companyId vem explícito de cada chamador.',
  ],
]);

/** Operações de leitura: o scope entra no `where`. */
export const READ_OPERATIONS = new Set([
  'findUnique',
  'findUniqueOrThrow',
  'findFirst',
  'findFirstOrThrow',
  'findMany',
  'count',
  'aggregate',
  'groupBy',
]);

/** Operações de escrita que filtram por `where` antes de mudar. */
export const WRITE_WITH_WHERE_OPERATIONS = new Set([
  'update',
  'updateMany',
  'delete',
  'deleteMany',
]);

/** Operações que criam registos: o scope entra no `data`. */
export const CREATE_OPERATIONS = new Set([
  'create',
  'createMany',
  'createManyAndReturn',
]);

/** `upsert` faz as duas coisas e é tratado à parte. */
export const UPSERT_OPERATION = 'upsert';
