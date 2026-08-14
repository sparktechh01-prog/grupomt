import {
  CanActivate,
  ExecutionContext,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { RequestWithPermission } from './permission.guard';
import { ForbiddenDomainException } from '../common/domain-exception';
import { ErrorCode } from '../common/error-codes';
import {
  REQUIRE_SCOPE_KEY,
  type RequiredScope,
} from './require-scope.decorator';

/**
 * Guard global: aplica-se apenas a handlers decorados com @RequireScope() —
 * mesmo padrão dos restantes.
 *
 * Aplica o `ambito` da atribuição (§3.2). Corre depois do PermissionGuard,
 * que já resolveu os âmbitos efectivos do utilizador em `permissionContext`.
 *
 * Decisão deliberada: responde 404, não 403. Dizer "proibido" confirma que o
 * recurso existe, o que por si só é informação sobre outra obra ou outro
 * armazém. Um recurso fora do âmbito é indistinguível de um recurso que não
 * existe — é a mesma regra usada na matriz de isolamento (§7.2 do plano).
 */
@Injectable()
export class ScopeGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<
      RequiredScope | undefined
    >(REQUIRE_SCOPE_KEY, [context.getHandler(), context.getClass()]);
    if (!required) return true;

    const request = context.switchToHttp().getRequest<RequestWithPermission>();
    const ctx = request.permissionContext;

    // Sem contexto de permissão não há âmbito resolvido. Falhar é deliberado:
    // deixar passar seria conceder acesso irrestrito por omissão.
    if (!ctx) {
      throw new ForbiddenDomainException(
        ErrorCode.SCOPE_NOT_RESOLVED,
        'Âmbito não resolvido — a rota exige @RequirePermission() antes de @RequireScope().',
      );
    }

    // Âmbito de empresa inteira não restringe nada dentro da empresa.
    if (ctx.ambitoEmpresaInteira) return true;

    const params = request.params as Record<string, string> | undefined;
    const recursoId = params?.[required.param];

    // Rota declarou um parâmetro que não existe: erro de programação, não de
    // autorização. Falhar alto em vez de deixar passar sem verificar.
    if (!recursoId) {
      throw new ForbiddenDomainException(
        ErrorCode.SCOPE_PARAM_MISCONFIGURED,
        `@RequireScope declara o parâmetro '${required.param}', que não existe nesta rota.`,
      );
    }

    if (!ctx.ambitoIds.includes(recursoId)) {
      throw new NotFoundException();
    }

    return true;
  }
}
