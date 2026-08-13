import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Roles, Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { STAFF_ROLES } from '../users/enums/user-role.enum';
import { RequireSection } from '../access-control/require-section.decorator';
import { UPLOAD_OPTIONS } from '../common/upload.constants';
import { PermissionLevel, PermissionSection } from '../generated/prisma/client';
import { FinancialService } from './financial.service';
import { CreateFinancialEntryDto } from './dto/create-financial-entry.dto';
import { UpdateFinancialEntryDto } from './dto/update-financial-entry.dto';

const MANAGE_ROLES = STAFF_ROLES;
const READ_ROLES = STAFF_ROLES;

@Controller('api/projects/:projectId/financial')
export class FinancialController {
  constructor(private readonly financialService: FinancialService) {}

  @Get()
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.PROJECTS, PermissionLevel.VIEW)
  findAll(@Param('projectId') projectId: string) {
    return this.financialService.findAll(projectId);
  }

  @Get('summary')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.PROJECTS, PermissionLevel.VIEW)
  summary(@Param('projectId') projectId: string) {
    return this.financialService.summary(projectId);
  }

  @Get('missing-documents')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.PROJECTS, PermissionLevel.VIEW)
  missingDocuments(@Param('projectId') projectId: string) {
    return this.financialService.missingRequiredDocuments(projectId);
  }

  @Get(':id')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.PROJECTS, PermissionLevel.VIEW)
  findOne(@Param('projectId') projectId: string, @Param('id') id: string) {
    return this.financialService.findOne(projectId, id);
  }

  @Post()
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROJECTS, PermissionLevel.EDIT)
  create(
    @Param('projectId') projectId: string,
    @Body() dto: CreateFinancialEntryDto,
    @Session() session: UserSession,
  ) {
    return this.financialService.create(projectId, dto, session.user.id);
  }

  @Patch(':id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROJECTS, PermissionLevel.EDIT)
  update(
    @Param('projectId') projectId: string,
    @Param('id') id: string,
    @Body() dto: UpdateFinancialEntryDto,
    @Session() session: UserSession,
  ) {
    return this.financialService.update(projectId, id, dto, session.user.id);
  }

  @Delete(':id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROJECTS, PermissionLevel.EDIT)
  remove(
    @Param('projectId') projectId: string,
    @Param('id') id: string,
    @Session() session: UserSession,
  ) {
    return this.financialService.remove(projectId, id, session.user.id);
  }

  @Post(':id/attachments')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROJECTS, PermissionLevel.EDIT)
  @UseInterceptors(FileInterceptor('file', UPLOAD_OPTIONS))
  addAttachment(
    @Param('projectId') projectId: string,
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Body('displayName') displayName: string | undefined,
    @Session() session: UserSession,
  ) {
    return this.financialService.addAttachment(
      projectId,
      id,
      file,
      session.user.id,
      displayName,
    );
  }

  @Delete(':id/attachments/:attachmentId')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROJECTS, PermissionLevel.EDIT)
  removeAttachment(
    @Param('projectId') projectId: string,
    @Param('id') id: string,
    @Param('attachmentId') attachmentId: string,
    @Session() session: UserSession,
  ) {
    return this.financialService.removeAttachment(
      projectId,
      id,
      attachmentId,
      session.user.id,
    );
  }
}
