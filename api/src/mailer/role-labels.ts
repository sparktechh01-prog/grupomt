// Chave é `string` (em vez do enum `UserRole` gerado pelo Prisma) porque este
// dicionário também é usado a partir do módulo `users`, que tem o seu próprio
// enum `UserRole` local (mesmos valores, tipo TS distinto).
export const ROLE_LABELS_PT: Record<string, string> = {
  SUPER_ADMIN: 'Super Administrador',
  DIRECTOR: 'Director',
  SALES_MANAGER: 'Gestor Comercial',
  FINANCE_MANAGER: 'Gestor Financeiro',
  OPS_MANAGER: 'Gestor de Operações',
  PROJECT_MANAGER: 'Produtor de Eventos',
  HR_MANAGER: 'Gestor de RH',
  AUDITOR: 'Auditor',
};
