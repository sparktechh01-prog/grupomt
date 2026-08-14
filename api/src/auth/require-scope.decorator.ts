import { SetMetadata } from '@nestjs/common';
import type { ScopeType } from '../generated/prisma/enums';

export const REQUIRE_SCOPE_KEY = 'REQUIRE_SCOPE';

export interface RequiredScope {
  /** Tipo de âmbito que esta rota consome (PROJECTOS, ARMAZENS, DIRECCAO). */
  tipo: ScopeType;
  /** Nome do parâmetro de rota que traz o id do recurso, ex. 'projectoId'. */
  param: string;
}

/**
 * Restringe a rota ao âmbito da atribuição (Mapa Funcional §3.2, campo
 * `ambito_tipo`/`ambito_ids`): "restrição adicional dentro da empresa. Pode
 * limitar a atribuição a projectos específicos, a um armazém ou a uma
 * direcção".
 *
 * Um Engenheiro de Obra tem permissão R sobre PROJECTOS, mas só nos projectos
 * que lhe foram atribuídos — a permissão diz o quê, o âmbito diz sobre qual.
 *
 * Depende de @RequirePermission(), que resolve `permissionContext`.
 *
 * @example
 * @RequireCompanyContext()
 * @RequirePermission(ModuleKey.PROJECTOS, PermissionLevel.R)
 * @RequireScope(ScopeType.PROJECTOS, 'id')
 * @Patch('projectos/:id')
 */
export const RequireScope = (tipo: ScopeType, param: string) =>
  SetMetadata(REQUIRE_SCOPE_KEY, { tipo, param });
