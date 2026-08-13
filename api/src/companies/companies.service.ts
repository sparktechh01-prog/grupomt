import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class CompaniesService {
  constructor(private readonly prisma: PrismaService) {}

  /** Empresas a que o utilizador tem acesso activo — para o selector de contexto (Mapa Funcional §3.1). */
  async listMyCompanies(userId: string) {
    const memberships = await this.prisma.companyMembership.findMany({
      where: { userId, active: true, company: { active: true } },
      include: { company: true },
      orderBy: { company: { shortName: 'asc' } },
    });
    return memberships.map((m) => ({
      companyId: m.companyId,
      role: m.role,
      legalName: m.company.legalName,
      shortName: m.company.shortName,
      logoUrl: m.company.logoUrl,
      brandColor: m.company.brandColor,
    }));
  }

  /**
   * Troca de contexto (Mapa Funcional §3.1 "5. Troca de contexto") — valida
   * a atribuição antes de escrever na sessão. activeCompanyId tem
   * input:false em auth.config.ts (não é escrito via API pública do Better
   * Auth), por isso a escrita é feita directamente via Prisma aqui.
   */
  async selectCompany(sessionId: string, userId: string, companyId: string) {
    const membership = await this.prisma.companyMembership.findUnique({
      where: { userId_companyId: { userId, companyId } },
    });
    if (!membership || !membership.active) {
      throw new ForbiddenException('Sem acesso a esta empresa.');
    }

    const company = await this.prisma.company.findUnique({
      where: { id: companyId },
    });
    if (!company || !company.active) {
      throw new NotFoundException('Empresa não encontrada ou inactiva.');
    }

    await this.prisma.session.update({
      where: { id: sessionId },
      data: { activeCompanyId: companyId },
    });

    return {
      companyId,
      role: membership.role,
      shortName: company.shortName,
    };
  }
}
