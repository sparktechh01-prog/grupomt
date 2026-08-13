import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { Roles, Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { STAFF_ROLES } from '../users/enums/user-role.enum';
import { RequireSection } from '../access-control/require-section.decorator';
import {
  PermissionLevel,
  PermissionSection,
  TaskContextType,
} from '../generated/prisma/client';
import { TasksService } from './tasks.service';
import { TasksPdfService } from './tasks-pdf.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { BulkCreateTaskDto } from './dto/bulk-create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { UpdateTaskStatusDto } from './dto/update-task-status.dto';
import { ListTasksQueryDto } from './dto/list-tasks-query.dto';
import { CreatePhotoProofDto } from './dto/create-photo-proof.dto';

const MANAGE_ROLES = STAFF_ROLES;
const READ_ROLES = STAFF_ROLES;

@Controller('api/tasks')
export class TasksController {
  constructor(
    private readonly tasksService: TasksService,
    private readonly tasksPdfService: TasksPdfService,
  ) {}

  @Post()
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.TASKS, PermissionLevel.EDIT)
  create(@Body() dto: CreateTaskDto, @Session() session: UserSession) {
    return this.tasksService.create(dto, session.user.id);
  }

  @Post('bulk')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.TASKS, PermissionLevel.EDIT)
  createBulk(@Body() dto: BulkCreateTaskDto, @Session() session: UserSession) {
    return this.tasksService.createBulk(dto, session.user.id);
  }

  @Get()
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.TASKS, PermissionLevel.VIEW)
  findAll(@Query() query: ListTasksQueryDto) {
    return this.tasksService.findAll(query);
  }

  @Get('pdf')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.TASKS, PermissionLevel.VIEW)
  async downloadPdf(
    @Query('contextType') contextType: TaskContextType,
    @Query('contextId') contextId: string,
    @Res() res: Response,
  ) {
    const { data } = await this.tasksService.findAll({
      contextType,
      contextId,
      page: 1,
      limit: 500,
    });
    const pdf = await this.tasksPdfService.renderTasksPdf(
      'Tarefas do Projecto',
      data,
    );
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline; filename="tarefas.pdf"',
      'Content-Length': pdf.length,
    });
    res.end(pdf);
  }

  @Get(':id')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.TASKS, PermissionLevel.VIEW)
  findOne(@Param('id') id: string) {
    return this.tasksService.findOne(id);
  }

  @Patch(':id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.TASKS, PermissionLevel.EDIT)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateTaskDto,
    @Session() session: UserSession,
  ) {
    return this.tasksService.update(id, dto, session.user.id);
  }

  @Patch(':id/status')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.TASKS, PermissionLevel.EDIT)
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateTaskStatusDto,
    @Session() session: UserSession,
  ) {
    return this.tasksService.updateStatus(id, dto, session.user.id);
  }

  @Delete(':id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.TASKS, PermissionLevel.EDIT)
  remove(@Param('id') id: string, @Session() session: UserSession) {
    return this.tasksService.remove(id, session.user.id);
  }

  @Post(':id/photo-proofs')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.TASKS, PermissionLevel.EDIT)
  addPhotoProof(
    @Param('id') id: string,
    @Body() dto: CreatePhotoProofDto,
    @Session() session: UserSession,
  ) {
    return this.tasksService.addPhotoProof(id, dto, session.user.id);
  }
}
