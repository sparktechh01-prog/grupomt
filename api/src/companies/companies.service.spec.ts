import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { CompaniesService } from './companies.service';
import type { PrismaService } from '../prisma.service';

describe('CompaniesService', () => {
  function makeService() {
    const prisma = {
      companyMembership: { findMany: jest.fn(), findUnique: jest.fn() },
      company: { findUnique: jest.fn() },
      session: { update: jest.fn() },
    };
    return {
      service: new CompaniesService(prisma as unknown as PrismaService),
      prisma,
    };
  }

  describe('listMyCompanies', () => {
    it('devolve só empresas com membership e empresa activas', async () => {
      const { service, prisma } = makeService();
      prisma.companyMembership.findMany.mockResolvedValue([
        {
          companyId: 'c1',
          role: 'MEMBER',
          company: {
            legalName: 'M&T Serviços, Lda',
            shortName: 'M&T Serviços',
            logoUrl: null,
            brandColor: null,
          },
        },
      ]);

      const result = await service.listMyCompanies('u1');

      expect(prisma.companyMembership.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 'u1', active: true, company: { active: true } },
        }),
      );
      expect(result).toEqual([
        {
          companyId: 'c1',
          role: 'MEMBER',
          legalName: 'M&T Serviços, Lda',
          shortName: 'M&T Serviços',
          logoUrl: null,
          brandColor: null,
        },
      ]);
    });
  });

  describe('selectCompany', () => {
    it('rejeita sem CompanyMembership activa', async () => {
      const { service, prisma } = makeService();
      prisma.companyMembership.findUnique.mockResolvedValue(null);

      await expect(
        service.selectCompany('s1', 'u1', 'c1'),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(prisma.session.update).not.toHaveBeenCalled();
    });

    it('rejeita empresa inexistente ou inactiva', async () => {
      const { service, prisma } = makeService();
      prisma.companyMembership.findUnique.mockResolvedValue({
        active: true,
        role: 'MEMBER',
      });
      prisma.company.findUnique.mockResolvedValue(null);

      await expect(
        service.selectCompany('s1', 'u1', 'c1'),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.session.update).not.toHaveBeenCalled();
    });

    it('actualiza a sessão quando a atribuição é válida', async () => {
      const { service, prisma } = makeService();
      prisma.companyMembership.findUnique.mockResolvedValue({
        active: true,
        role: 'COMPANY_ADMIN',
      });
      prisma.company.findUnique.mockResolvedValue({
        active: true,
        shortName: 'M&T Serviços',
      });

      const result = await service.selectCompany('s1', 'u1', 'c1');

      expect(prisma.session.update).toHaveBeenCalledWith({
        where: { id: 's1' },
        data: { activeCompanyId: 'c1' },
      });
      expect(result).toEqual({
        companyId: 'c1',
        role: 'COMPANY_ADMIN',
        shortName: 'M&T Serviços',
      });
    });
  });
});
