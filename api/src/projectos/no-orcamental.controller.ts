import { Controller, Get, Param } from '@nestjs/common';
import { RequireCompanyContext } from '../companies/require-company-context.decorator';
import { RequirePermission } from '../auth/require-permission.decorator';
import { ModuleKey, PermissionLevel } from '../generated/prisma/enums';
import { NoOrcamentalService } from './no-orcamental.service';

// A árvore de decomposição (§5.2) pertence ao módulo PROJECTOS da matriz
// §23 — a matriz não tem uma linha separada para "no_orcamental".
@Controller('nos')
@RequireCompanyContext()
export class NoOrcamentalController {
  constructor(private readonly nos: NoOrcamentalService) {}

  @Get(':id')
  @RequirePermission(ModuleKey.PROJECTOS, PermissionLevel.C)
  findOne(@Param('id') id: string) {
    return this.nos.findOne(id);
  }
}
