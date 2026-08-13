import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { PrismaService } from '../prisma.service';
import { REQUIRE_COMPANY_CONTEXT_KEY } from './require-company-context.decorator';

export interface CompanyContext {
  companyId: string;
  role: 'COMPANY_ADMIN' | 'MEMBER';
}

interface RequestSession {
  user?: { id?: string };
  session?: { activeCompanyId?: string | null };
}

export type RequestWithCompanyContext = Request & {
  session?: RequestSession;
  companyContext?: CompanyContext;
};

/**
 * Guard global: aplica-se apenas a handlers decorados com
 * @RequireCompanyContext() — mesmo padrão de SectionAccessGuard. Confirma
 * que a sessão tem uma empresa activa e que o utilizador tem uma
 * CompanyMembership activa nessa empresa; em caso de sucesso, expõe o
 * resultado em request.companyContext para @ActiveCompany() ler.
 *
 * Não substitui SectionAccessGuard/RequireSection — este guard só resolve
 * "em que empresa está o utilizador", não "o que pode fazer lá dentro".
 */
@Injectable()
export class CompanyContextGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<boolean | undefined>(
      REQUIRE_COMPANY_CONTEXT_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!required) return true;

    const request = context
      .switchToHttp()
      .getRequest<RequestWithCompanyContext>();
    const userId = request.session?.user?.id;
    const activeCompanyId = request.session?.session?.activeCompanyId;

    if (!userId) return true; // AuthGuard já teria bloqueado um pedido anónimo

    if (!activeCompanyId) {
      throw new ForbiddenException(
        'Nenhuma empresa activa nesta sessão — seleccione uma empresa primeiro (POST /api/companies/:id/select).',
      );
    }

    const membership = await this.prisma.companyMembership.findUnique({
      where: { userId_companyId: { userId, companyId: activeCompanyId } },
    });
    if (!membership || !membership.active) {
      throw new ForbiddenException(
        'Sem acesso activo à empresa seleccionada nesta sessão.',
      );
    }

    const company = await this.prisma.company.findUnique({
      where: { id: activeCompanyId },
    });
    if (!company || !company.active) {
      throw new ForbiddenException('A empresa seleccionada está inactiva.');
    }

    request.companyContext = {
      companyId: activeCompanyId,
      role: membership.role,
    } satisfies CompanyContext;
    return true;
  }
}
