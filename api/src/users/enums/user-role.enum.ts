export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  DIRECTOR = 'DIRECTOR',
  SALES_MANAGER = 'SALES_MANAGER',
  FINANCE_MANAGER = 'FINANCE_MANAGER',
  OPS_MANAGER = 'OPS_MANAGER',
  PROJECT_MANAGER = 'PROJECT_MANAGER',
  HR_MANAGER = 'HR_MANAGER',
  AUDITOR = 'AUDITOR',
  CLIENT = 'CLIENT',
}

/**
 * Todos os roles de staff (tudo excepto CLIENT). Usado nos controllers dos
 * módulos de negócio como gate de @Roles(): quem pode sequer chegar ao
 * endpoint deixou de depender do role, e passou a ser inteiramente decidido
 * pela UserPermission (secção/nível) configurada em /admin/access — ver
 * @RequireSection() e SectionAccessGuard.
 */
export const STAFF_ROLES = [
  UserRole.SUPER_ADMIN,
  UserRole.DIRECTOR,
  UserRole.SALES_MANAGER,
  UserRole.FINANCE_MANAGER,
  UserRole.OPS_MANAGER,
  UserRole.PROJECT_MANAGER,
  UserRole.HR_MANAGER,
  UserRole.AUDITOR,
];
