/**
 * Catálogo de códigos de erro de domínio (plano de implementação §3.6).
 * Cada regra que bloqueia uma operação reserva um código aqui — o cliente web
 * pode então reagir à regra em vez de interpretar a mensagem em português.
 *
 * Secção A1 (espinha de acesso) — os únicos reais até agora. Os de A2-A7
 * (BAM_REPROVADO_COMPRA_BLOQUEADA, AUTO_EXCEDE_QUANTIDADE_CONTRATADA,
 * PAGAMENTO_EXCEDE_ORDEM_COMPRA, CONCURSO_REQUISITOS_EM_FALTA, ...) nascem
 * com o módulo correspondente — não estão aqui porque escrevê-los agora
 * seria adivinhar a forma de entidades que ainda não existem.
 */
export const ErrorCode = {
  // CompanyContextGuard
  COMPANY_CONTEXT_MISSING: 'COMPANY_CONTEXT_MISSING',
  COMPANY_MEMBERSHIP_INACTIVE: 'COMPANY_MEMBERSHIP_INACTIVE',
  COMPANY_INACTIVE: 'COMPANY_INACTIVE',

  // PermissionGuard
  COMPANY_CONTEXT_NOT_RESOLVED: 'COMPANY_CONTEXT_NOT_RESOLVED',
  PERMISSION_DENIED: 'PERMISSION_DENIED',

  // ScopeGuard
  SCOPE_NOT_RESOLVED: 'SCOPE_NOT_RESOLVED',
  SCOPE_PARAM_MISCONFIGURED: 'SCOPE_PARAM_MISCONFIGURED',

  // ScopedPrismaService
  COMPANY_ID_CLIENT_SUPPLIED: 'COMPANY_ID_CLIENT_SUPPLIED',
  SCOPED_OPERATION_UNSUPPORTED: 'SCOPED_OPERATION_UNSUPPORTED',
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];
