import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Roles, Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { IsOptional, IsString, IsEnum, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { UPLOAD_OPTIONS } from '../common/upload.constants';
import {
  PermissionLevel,
  PermissionSection,
  ProjectLifecycleStatus,
} from '../generated/prisma/client';
import { UserRole, STAFF_ROLES } from '../users/enums/user-role.enum';
import { RequireSection } from '../access-control/require-section.decorator';
import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { UpdateProjectStatusDto } from './dto/update-project-status.dto';
import { UpdateProjectProgressDto } from './dto/update-project-progress.dto';
import { AddProjectTagDto } from './dto/add-project-tag.dto';
import { CreateClientPaymentDto } from './dto/create-client-payment.dto';

class ListProjectsQueryDto {
  @IsOptional()
  @IsEnum(ProjectLifecycleStatus)
  lifecycleStatus?: ProjectLifecycleStatus;
  @IsOptional() @IsString() category?: string;
  @IsOptional() @IsString() supervisorId?: string;
  @IsOptional() @IsString() clientId?: string;
  @IsOptional() @IsString() search?: string;
  @IsOptional() @IsInt() @Min(1) @Type(() => Number) page?: number;
  @IsOptional() @IsInt() @Min(1) @Max(100) @Type(() => Number) limit?: number;
}

const MANAGE_ROLES = STAFF_ROLES;
const READ_ROLES = STAFF_ROLES;

@Controller('api/projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Post()
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROJECTS, PermissionLevel.EDIT)
  create(@Body() dto: CreateProjectDto, @Session() session: UserSession) {
    return this.projectsService.create(dto, session.user.id);
  }

  @Get()
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.PROJECTS, PermissionLevel.VIEW)
  async findAll(
    @Query() query: ListProjectsQueryDto,
    @Session() session: UserSession,
  ) {
    const role = session.user.role;
    if (role === 'PROJECT_MANAGER' && !query.supervisorId) {
      return this.projectsService.findAll({
        ...query,
        supervisorId: session.user.id,
      });
    }
    return this.projectsService.findAll(query);
  }

  @Get(':id')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.PROJECTS, PermissionLevel.VIEW)
  findOne(@Param('id') id: string) {
    return this.projectsService.findOne(id);
  }

  @Get(':id/assignable-users')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROJECTS, PermissionLevel.EDIT)
  listAssignableUsers(@Param('id') id: string) {
    return this.projectsService.listAssignableUsers(id);
  }

  @Patch(':id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROJECTS, PermissionLevel.EDIT)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateProjectDto,
    @Session() session: UserSession,
  ) {
    return this.projectsService.update(id, dto, session.user.id);
  }

  @Patch(':id/status')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROJECTS, PermissionLevel.EDIT)
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateProjectStatusDto,
    @Session() session: UserSession,
  ) {
    return this.projectsService.updateStatus(id, dto, session.user.id);
  }

  @Patch(':id/progress')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROJECTS, PermissionLevel.EDIT)
  updateProgress(
    @Param('id') id: string,
    @Body() dto: UpdateProjectProgressDto,
    @Session() session: UserSession,
  ) {
    return this.projectsService.updateProgress(id, dto, session.user.id);
  }

  @Post(':id/tags')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROJECTS, PermissionLevel.EDIT)
  addTag(
    @Param('id') id: string,
    @Body() dto: AddProjectTagDto,
    @Session() session: UserSession,
  ) {
    return this.projectsService.addTag(id, dto, session.user.id);
  }

  @Delete(':id/tags/:tagId')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROJECTS, PermissionLevel.EDIT)
  removeTag(
    @Param('id') id: string,
    @Param('tagId') tagId: string,
    @Session() session: UserSession,
  ) {
    return this.projectsService.removeTag(id, tagId, session.user.id);
  }

  // ── Documentos ────────────────────────────────────────────────────────────

  @Post(':id/documents')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROJECTS, PermissionLevel.EDIT)
  @UseInterceptors(FileInterceptor('file', UPLOAD_OPTIONS))
  addDocument(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Body('category') category: string,
    @Session() session: UserSession,
  ) {
    return this.projectsService.addDocument(
      id,
      file,
      session.user.id,
      category || undefined,
    );
  }

  @Delete(':id/documents/:documentId')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROJECTS, PermissionLevel.EDIT)
  removeDocument(
    @Param('id') id: string,
    @Param('documentId') documentId: string,
    @Session() session: UserSession,
  ) {
    return this.projectsService.removeDocument(id, documentId, session.user.id);
  }

  @Post(':id/team')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROJECTS, PermissionLevel.EDIT)
  addTeamMember(
    @Param('id') id: string,
    @Body() body: { userId: string },
    @Session() session: UserSession,
  ) {
    return this.projectsService.addTeamMember(id, body.userId, session.user.id);
  }

  @Post(':id/team/from-team')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROJECTS, PermissionLevel.EDIT)
  addTeamToProject(
    @Param('id') id: string,
    @Body() body: { teamId: string },
    @Session() session: UserSession,
  ) {
    return this.projectsService.addTeamToProject(
      id,
      body.teamId,
      session.user.id,
    );
  }

  @Get(':id/staff')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.PROJECTS, PermissionLevel.VIEW)
  listStaffAllocations(@Param('id') id: string) {
    return this.projectsService.listStaffAllocations(id);
  }

  @Patch(':id/team/:userId')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROJECTS, PermissionLevel.EDIT)
  updateTeamMemberRole(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @Body() body: { roleOnProject: string | null },
    @Session() session: UserSession,
  ) {
    return this.projectsService.updateTeamMemberRole(
      id,
      userId,
      body.roleOnProject,
      session.user.id,
    );
  }

  @Delete(':id/team/:userId')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROJECTS, PermissionLevel.EDIT)
  removeTeamMember(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @Session() session: UserSession,
  ) {
    return this.projectsService.removeTeamMember(id, userId, session.user.id);
  }

  @Get(':id/payments')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.PROJECTS, PermissionLevel.VIEW)
  listPayments(@Param('id') id: string) {
    return this.projectsService.listClientPayments(id);
  }

  @Post(':id/payments')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROJECTS, PermissionLevel.EDIT)
  @UseInterceptors(FileInterceptor('file', UPLOAD_OPTIONS))
  createPayment(
    @Param('id') id: string,
    @Body() dto: CreateClientPaymentDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Session() session: UserSession,
  ) {
    return this.projectsService.createClientPayment(
      id,
      dto,
      session.user.id,
      file,
    );
  }

  @Delete(':id/payments/:paymentId')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROJECTS, PermissionLevel.EDIT)
  deletePayment(
    @Param('id') id: string,
    @Param('paymentId') paymentId: string,
  ) {
    return this.projectsService.deleteClientPayment(id, paymentId);
  }
}
