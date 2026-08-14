import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { RequireCompanyContext } from '../companies/require-company-context.decorator';
import { RequirePermission } from '../auth/require-permission.decorator';
import { ModuleKey, PermissionLevel } from '../generated/prisma/enums';
import { ProjectosService } from './projectos.service';
import {
  CreateProjectoDto,
  TransitionProjectoDto,
} from './dto/create-projecto.dto';

@Controller('projectos')
@RequireCompanyContext()
export class ProjectosController {
  constructor(private readonly projectos: ProjectosService) {}

  @Post()
  @RequirePermission(ModuleKey.PROJECTOS, PermissionLevel.R)
  create(@Body() dto: CreateProjectoDto, @Session() session: UserSession) {
    return this.projectos.create(dto, session.user.id);
  }

  @Get()
  @RequirePermission(ModuleKey.PROJECTOS, PermissionLevel.C)
  findAll() {
    return this.projectos.findAll();
  }

  @Get(':id')
  @RequirePermission(ModuleKey.PROJECTOS, PermissionLevel.C)
  findOne(@Param('id') id: string) {
    return this.projectos.findOne(id);
  }

  @Patch(':id/estado')
  @RequirePermission(ModuleKey.PROJECTOS, PermissionLevel.A)
  transition(
    @Param('id') id: string,
    @Body() dto: TransitionProjectoDto,
    @Session() session: UserSession,
  ) {
    return this.projectos.transition(id, dto, session.user.id);
  }
}
