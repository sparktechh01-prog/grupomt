import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { RequireCompanyContext } from '../companies/require-company-context.decorator';
import { RequirePermission } from '../auth/require-permission.decorator';
import { ModuleKey, PermissionLevel } from '../generated/prisma/enums';
import { NoOrcamentalService } from './no-orcamental.service';
import { ArtigosService } from './artigos.service';
import { CreateArtigoDto } from './dto/create-artigo.dto';

// A árvore de decomposição (§5.2) pertence ao módulo PROJECTOS da matriz
// §23 — a matriz não tem uma linha separada para "no_orcamental" nem para
// "artigo_mapa_quantidades".
@Controller('nos')
@RequireCompanyContext()
export class NoOrcamentalController {
  constructor(
    private readonly nos: NoOrcamentalService,
    private readonly artigos: ArtigosService,
  ) {}

  @Get(':id')
  @RequirePermission(ModuleKey.PROJECTOS, PermissionLevel.C)
  findOne(@Param('id') id: string) {
    return this.nos.findOne(id);
  }

  // ── Artigos do mapa de quantidades (§5.2) — sempre filhos de um Capítulo ──

  @Post(':id/artigos')
  @RequirePermission(ModuleKey.PROJECTOS, PermissionLevel.R)
  createArtigo(
    @Param('id') capituloId: string,
    @Body() dto: CreateArtigoDto,
    @Session() session: UserSession,
  ) {
    return this.artigos.create(capituloId, dto, session.user.id);
  }

  @Get(':id/artigos')
  @RequirePermission(ModuleKey.PROJECTOS, PermissionLevel.C)
  findAllArtigos(@Param('id') capituloId: string) {
    return this.artigos.findAllForCapitulo(capituloId);
  }
}
