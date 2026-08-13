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
import { STAFF_ROLES } from '../users/enums/user-role.enum';
import { RequireSection } from '../access-control/require-section.decorator';
import { UPLOAD_OPTIONS } from '../common/upload.constants';
import { PermissionLevel, PermissionSection } from '../generated/prisma/client';
import { LeadsService } from './leads.service';
import { CreateLeadDto } from './dto/create-lead.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';
import { UpdateLeadStatusDto } from './dto/update-lead-status.dto';
import { ListLeadsQueryDto } from './dto/list-leads-query.dto';
import { CreateLeadConditionDto } from './dto/create-lead-condition.dto';

const MANAGE_ROLES = STAFF_ROLES;
const READ_ROLES = STAFF_ROLES;

@Controller('api/leads')
export class LeadsController {
  constructor(private readonly leadsService: LeadsService) {}

  @Post()
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.LEADS, PermissionLevel.EDIT)
  create(@Body() dto: CreateLeadDto, @Session() session: UserSession) {
    return this.leadsService.create(dto, session.user.id);
  }

  @Get()
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.LEADS, PermissionLevel.VIEW)
  findAll(@Query() query: ListLeadsQueryDto) {
    return this.leadsService.findAll(query);
  }

  @Get(':id')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.LEADS, PermissionLevel.VIEW)
  findOne(@Param('id') id: string) {
    return this.leadsService.findOne(id);
  }

  @Patch(':id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.LEADS, PermissionLevel.EDIT)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateLeadDto,
    @Session() session: UserSession,
  ) {
    return this.leadsService.update(id, dto, session.user.id);
  }

  @Patch(':id/status')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.LEADS, PermissionLevel.EDIT)
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateLeadStatusDto,
    @Session() session: UserSession,
  ) {
    return this.leadsService.updateStatus(id, dto, session.user.id);
  }

  @Post(':id/conditions')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.LEADS, PermissionLevel.EDIT)
  addCondition(
    @Param('id') id: string,
    @Body() dto: CreateLeadConditionDto,
    @Session() session: UserSession,
  ) {
    return this.leadsService.addCondition(id, dto, session.user.id);
  }

  @Patch(':id/conditions/:conditionId/resolve')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.LEADS, PermissionLevel.EDIT)
  resolveCondition(
    @Param('id') id: string,
    @Param('conditionId') conditionId: string,
    @Session() session: UserSession,
  ) {
    return this.leadsService.resolveCondition(id, conditionId, session.user.id);
  }

  @Post(':id/attachments')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.LEADS, PermissionLevel.EDIT)
  @UseInterceptors(FileInterceptor('file', UPLOAD_OPTIONS))
  addAttachment(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Body('displayName') displayName: string | undefined,
    @Session() session: UserSession,
  ) {
    return this.leadsService.addAttachment(
      id,
      file,
      session.user.id,
      displayName,
    );
  }

  @Delete(':id/attachments/:attachmentId')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.LEADS, PermissionLevel.EDIT)
  removeAttachment(
    @Param('id') id: string,
    @Param('attachmentId') attachmentId: string,
    @Session() session: UserSession,
  ) {
    return this.leadsService.removeAttachment(
      id,
      attachmentId,
      session.user.id,
    );
  }
}
