import { Controller, Get, Param, Post } from '@nestjs/common';
import { Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { CompaniesService } from './companies.service';

type SessionWithId = UserSession & {
  session: UserSession['session'] & { id: string };
};

@Controller('api/companies')
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  // ── GET /api/companies/mine — any authenticated user, para o selector ─────
  @Get('mine')
  listMine(@Session() session: UserSession) {
    return this.companiesService.listMyCompanies(session.user.id);
  }

  // ── POST /api/companies/:id/select — troca de contexto de empresa ─────────
  @Post(':id/select')
  select(@Param('id') companyId: string, @Session() session: SessionWithId) {
    return this.companiesService.selectCompany(
      session.session.id,
      session.user.id,
      companyId,
    );
  }
}
