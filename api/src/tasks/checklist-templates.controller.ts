import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { Roles, Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { STAFF_ROLES } from '../users/enums/user-role.enum';
import { RequireSection } from '../access-control/require-section.decorator';
import { PermissionLevel, PermissionSection } from '../generated/prisma/client';
import { TasksService } from './tasks.service';
import { CreateChecklistTemplateDto } from './dto/create-checklist-template.dto';
import { UpdateChecklistTemplateDto } from './dto/update-checklist-template.dto';
import { ListChecklistTemplatesQueryDto } from './dto/list-checklist-templates-query.dto';

const MANAGE_ROLES = STAFF_ROLES;
const READ_ROLES = STAFF_ROLES;

@Controller('api/checklist-templates')
export class ChecklistTemplatesController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.TASKS, PermissionLevel.EDIT)
  create(
    @Body() dto: CreateChecklistTemplateDto,
    @Session() session: UserSession,
  ) {
    return this.tasksService.createChecklistTemplate(dto, session.user.id);
  }

  @Get()
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.TASKS, PermissionLevel.VIEW)
  findAll(@Query() query: ListChecklistTemplatesQueryDto) {
    return this.tasksService.findAllChecklistTemplates(query.category);
  }

  @Get(':id')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.TASKS, PermissionLevel.VIEW)
  findOne(@Param('id') id: string) {
    return this.tasksService.findOneChecklistTemplate(id);
  }

  @Put(':id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.TASKS, PermissionLevel.EDIT)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateChecklistTemplateDto,
    @Session() session: UserSession,
  ) {
    return this.tasksService.updateChecklistTemplate(id, dto, session.user.id);
  }

  @Delete(':id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.TASKS, PermissionLevel.EDIT)
  remove(@Param('id') id: string, @Session() session: UserSession) {
    return this.tasksService.removeChecklistTemplate(id, session.user.id);
  }
}
