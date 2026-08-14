import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../prisma.service';
import { PermissionLevel } from '../generated/prisma/enums';
import type { RequestWithCompanyContext } from '../companies/company-context.guard';
import { ForbiddenDomainException } from '../common/domain-exception';
import { ErrorCode } from '../common/error-codes';
import {
  REQUIRE_PERMISSION_KEY,
  type RequiredPermission,
} from './require-permission.decorator';

/**
 * Ordem dos níveis da matriz §23. Cada nível contém os anteriores: quem pode
 * aprovar também pode consultar. A legenda de §23 ("T total incluindo
 * eliminar") diz explicitamente que T é o topo.
 */
const RANK: Record<PermissionLevel, number> = {
  [PermissionLevel.C]: 1,
  [PermissionLevel.R]: 2,
  [PermissionLevel.A]: 3,
  [PermissionLevel.T]: 4,
};

/** Contexto de autorização resolvido, exposto para os serviços lerem. */
export interface PermissionContext {
  module: string;
  level: PermissionLevel;
  /** Maior limite de aprovação entre as atribuições que concederam o acesso. */
  limiteAprovacao: string;
  /** Âmbitos que restringem o acesso; vazio = empresa inteira. */
  ambitoIds: string[];
  ambitoEmpresaInteira: boolean;
}

export type RequestWithPermission = RequestWithCompanyContext & {
  permissionContext?: PermissionContext;
};

/**
 * Guard global: aplica-se apenas a handlers decorados com
 * @RequirePermission(...) — mesmo padrão de CompanyContextGuard.
 *
 * Resolve as atribuições activas e válidas do utilizador na empresa activa,
 * junta as permissões dos papéis correspondentes e compara com o nível
 * exigido. Um utilizador pode acumular vários papéis na mesma empresa (§3.2),
 * por isso vale o nível mais alto entre eles.
 */
@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<
      RequiredPermission | undefined
    >(REQUIRE_PERMISSION_KEY, [context.getHandler(), context.getClass()]);
    if (!required) return true;

    const request = context.switchToHttp().getRequest<RequestWithPermission>();
    const userId = request.session?.user?.id;
    if (!userId) return true; // pedido anónimo já teria sido bloqueado antes

    // Sem contexto de empresa não há sobre o que autorizar. Falhar aqui é
    // deliberado: adivinhar uma empresa seria exactamente a fuga que §2.3
    // proíbe.
    const companyId = request.companyContext?.companyId;
    if (!companyId) {
      throw new ForbiddenDomainException(
        ErrorCode.COMPANY_CONTEXT_NOT_RESOLVED,
        'Contexto de empresa não resolvido — a rota exige @RequireCompanyContext() antes de @RequirePermission().',
      );
    }

    const agora = new Date();
    const atribuicoes = await this.prisma.atribuicaoAcesso.findMany({
      where: {
        userId,
        companyId,
        active: true,
        // valido_de / valido_ate (§3.2) — acessos temporários expiram sozinhos.
        AND: [
          { OR: [{ validoDe: null }, { validoDe: { lte: agora } }] },
          { OR: [{ validoAte: null }, { validoAte: { gte: agora } }] },
        ],
      },
      include: {
        papel: {
          include: { permissions: { where: { module: required.module } } },
        },
      },
    });

    const concedentes = atribuicoes.filter((a) =>
      a.papel.permissions.some((p) => RANK[p.level] >= RANK[required.level]),
    );

    if (concedentes.length === 0) {
      throw new ForbiddenDomainException(
        ErrorCode.PERMISSION_DENIED,
        `Sem permissão ${required.level} sobre ${required.module} nesta empresa.`,
        { module: required.module, level: required.level },
      );
    }

    // Nível efectivo e limite de aprovação: o mais alto entre as atribuições
    // que concederam o acesso.
    let nivel = required.level;
    let limite = 0n;
    let empresaInteira = false;
    const ambitoIds: string[] = [];

    for (const a of concedentes) {
      for (const p of a.papel.permissions) {
        if (RANK[p.level] > RANK[nivel]) nivel = p.level;
      }
      // Decimal → comparação sem perder precisão: 4 casas por §24.2.
      const l = BigInt(a.limiteAprovacao.mul(10_000).toFixed(0));
      if (l > limite) limite = l;

      if (a.ambitoTipo === 'EMPRESA') empresaInteira = true;
      else ambitoIds.push(...a.ambitoIds);
    }

    request.permissionContext = {
      module: required.module,
      level: nivel,
      limiteAprovacao: (Number(limite) / 10_000).toFixed(4),
      ambitoIds: empresaInteira ? [] : [...new Set(ambitoIds)],
      ambitoEmpresaInteira: empresaInteira,
    } satisfies PermissionContext;

    return true;
  }
}
