import type { UserSession } from '@thallesp/nestjs-better-auth';
import { UserRole } from '../users/enums/user-role.enum';

/**
 * O Better Auth não propaga para o tipo de `session.user` os `additionalFields`
 * declarados em `auth.config.ts` (`role`, `status`, ...). Em vez de espalhar
 * `as any` por cada controlador, a asserção fica isolada aqui, num único sítio
 * com nome — se o Better Auth passar a tipar os campos extra, só este ficheiro
 * precisa de mudar.
 */
interface SessionUserWithRole {
  role: UserRole;
}

/** Papel do utilizador autenticado que fez o pedido. */
export function callerRoleOf(session: UserSession): UserRole {
  return (session.user as unknown as SessionUserWithRole).role;
}
