import { SetMetadata } from '@nestjs/common';
import type { ModuleKey, PermissionLevel } from '../generated/prisma/enums';

export const REQUIRE_PERMISSION_KEY = 'REQUIRE_PERMISSION';

export interface RequiredPermission {
  module: ModuleKey;
  level: PermissionLevel;
}

/**
 * Exige que o utilizador tenha, na empresa activa da sessão, pelo menos o
 * nível indicado sobre o módulo indicado (Mapa Funcional §23).
 *
 * Depende de @RequireCompanyContext() para saber qual é a empresa activa —
 * o PermissionGuard recusa se o contexto não tiver sido resolvido, em vez de
 * adivinhar uma empresa.
 *
 * Os níveis são cumulativos: quem tem T satisfaz A, R e C.
 *
 * @example
 * @RequireCompanyContext()
 * @RequirePermission(ModuleKey.REQUISICOES, PermissionLevel.A)
 * @Post(':id/aprovar')
 */
export const RequirePermission = (module: ModuleKey, level: PermissionLevel) =>
  SetMetadata(REQUIRE_PERMISSION_KEY, { module, level });
