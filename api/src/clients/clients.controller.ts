import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Roles, Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { STAFF_ROLES } from '../users/enums/user-role.enum';
import { RequireSection } from '../access-control/require-section.decorator';
import { PermissionLevel, PermissionSection } from '../generated/prisma/client';
import { ClientsService } from './clients.service';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';
import { ListClientsQueryDto } from './dto/list-clients-query.dto';
import { CreateCommunicationDto } from './dto/create-communication.dto';
import { CreateFutureBriefingDto } from './dto/create-future-briefing.dto';
import { AddTagDto } from './dto/add-tag.dto';

const MANAGE_ROLES = STAFF_ROLES;
const READ_ROLES = STAFF_ROLES;

@Controller('api/clients')
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Post()
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.CRM, PermissionLevel.EDIT)
  create(@Body() dto: CreateClientDto, @Session() session: UserSession) {
    return this.clientsService.create(dto, session.user.id);
  }

  @Get()
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.CRM, PermissionLevel.VIEW)
  findAll(@Query() query: ListClientsQueryDto) {
    return this.clientsService.findAll(query);
  }

  @Get(':id')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.CRM, PermissionLevel.VIEW)
  findOne(@Param('id') id: string) {
    return this.clientsService.findOne(id);
  }

  @Patch(':id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.CRM, PermissionLevel.EDIT)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateClientDto,
    @Session() session: UserSession,
  ) {
    return this.clientsService.update(id, dto, session.user.id);
  }

  @Delete(':id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.CRM, PermissionLevel.EDIT)
  remove(@Param('id') id: string, @Session() session: UserSession) {
    return this.clientsService.remove(id, session.user.id);
  }

  @Post(':id/tags')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.CRM, PermissionLevel.EDIT)
  addTag(
    @Param('id') id: string,
    @Body() dto: AddTagDto,
    @Session() session: UserSession,
  ) {
    return this.clientsService.addTag(id, dto, session.user.id);
  }

  @Delete(':id/tags/:tagId')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.CRM, PermissionLevel.EDIT)
  removeTag(
    @Param('id') id: string,
    @Param('tagId') tagId: string,
    @Session() session: UserSession,
  ) {
    return this.clientsService.removeTag(id, tagId, session.user.id);
  }

  @Post(':id/communications')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.CRM, PermissionLevel.EDIT)
  createCommunication(
    @Param('id') id: string,
    @Body() dto: CreateCommunicationDto,
    @Session() session: UserSession,
  ) {
    return this.clientsService.createCommunication(id, dto, session.user.id);
  }

  @Get(':id/communications')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.CRM, PermissionLevel.VIEW)
  listCommunications(@Param('id') id: string) {
    return this.clientsService.listCommunications(id);
  }

  @Post(':id/future-briefings')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.CRM, PermissionLevel.EDIT)
  createFutureBriefing(
    @Param('id') id: string,
    @Body() dto: CreateFutureBriefingDto,
    @Session() session: UserSession,
  ) {
    return this.clientsService.createFutureBriefing(id, dto, session.user.id);
  }

  @Get(':id/future-briefings')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.CRM, PermissionLevel.VIEW)
  listFutureBriefings(@Param('id') id: string) {
    return this.clientsService.listFutureBriefings(id);
  }
}
