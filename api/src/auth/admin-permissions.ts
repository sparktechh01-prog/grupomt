/**
 * Better Auth admin plugin — custom roles and access control.
 *
 * Better Auth 1.6+ requires every role used in adminRoles (or stored on users)
 * to be declared in the `roles` map passed to admin().
 *
 * Only SUPER_ADMIN receives full admin permissions (createUser, setRole, etc.).
 * All other application roles have no admin API permissions.
 */
import { createAccessControl } from 'better-auth/plugins/access';
import {
  defaultStatements,
  adminAc,
  userAc,
} from 'better-auth/plugins/admin/access';
import { UserRole } from '../users/enums/user-role.enum';

const statement = {
  ...defaultStatements,
} as const;

export const ac = createAccessControl(statement);

/** Full admin permissions — only SUPER_ADMIN */
export const superAdminRole = ac.newRole({
  ...adminAc.statements,
});

/** No admin permissions — standard application roles */
export const standardRole = ac.newRole({
  ...userAc.statements,
});

/** All roles registered with Better Auth admin plugin */
export const authRoles = {
  [UserRole.SUPER_ADMIN]: superAdminRole,
  [UserRole.DIRECTOR]: standardRole,
  [UserRole.SALES_MANAGER]: standardRole,
  [UserRole.FINANCE_MANAGER]: standardRole,
  [UserRole.OPS_MANAGER]: standardRole,
  [UserRole.PROJECT_MANAGER]: standardRole,
  [UserRole.HR_MANAGER]: standardRole,
  [UserRole.AUDITOR]: standardRole,
  [UserRole.CLIENT]: standardRole,
};
