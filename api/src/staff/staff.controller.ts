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
import { StaffService } from './staff.service';
import { CreateStaffDto } from './dto/create-staff.dto';
import { UpdateStaffDto } from './dto/update-staff.dto';
import { ListStaffQueryDto } from './dto/list-staff-query.dto';
import { CreateTeamDto } from './dto/create-team.dto';
import { CreateStaffAllocationDto } from './dto/create-staff-allocation.dto';
import { UpdateStaffAllocationDto } from './dto/update-staff-allocation.dto';

const MANAGE_ROLES = STAFF_ROLES;
const READ_ROLES = STAFF_ROLES;
const ALLOCATION_MANAGE_ROLES = STAFF_ROLES;

class AddTeamMemberDto {
  staffId: string;
}

@Controller('api/staff')
export class StaffController {
  constructor(private readonly staffService: StaffService) {}

  @Post()
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.STAFF, PermissionLevel.EDIT)
  create(@Body() dto: CreateStaffDto, @Session() session: UserSession) {
    return this.staffService.create(dto, session.user.id);
  }

  @Get()
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.STAFF, PermissionLevel.VIEW)
  findAll(@Query() query: ListStaffQueryDto) {
    return this.staffService.findAll(query);
  }

  @Get('teams')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.STAFF, PermissionLevel.VIEW)
  listTeams() {
    return this.staffService.listTeams();
  }

  @Post('teams')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.STAFF, PermissionLevel.EDIT)
  createTeam(@Body() dto: CreateTeamDto, @Session() session: UserSession) {
    return this.staffService.createTeam(dto, session.user.id);
  }

  @Get('teams/:id')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.STAFF, PermissionLevel.VIEW)
  findTeam(@Param('id') id: string) {
    return this.staffService.findTeam(id);
  }

  @Patch('teams/:id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.STAFF, PermissionLevel.EDIT)
  updateTeam(
    @Param('id') id: string,
    @Body() dto: CreateTeamDto,
    @Session() session: UserSession,
  ) {
    return this.staffService.updateTeam(id, dto, session.user.id);
  }

  @Post('teams/:id/members')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.STAFF, PermissionLevel.EDIT)
  addTeamMember(
    @Param('id') id: string,
    @Body() dto: AddTeamMemberDto,
    @Session() session: UserSession,
  ) {
    return this.staffService.addTeamMember(id, dto.staffId, session.user.id);
  }

  @Delete('teams/:id/members/:staffId')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.STAFF, PermissionLevel.EDIT)
  removeTeamMember(
    @Param('id') id: string,
    @Param('staffId') staffId: string,
    @Session() session: UserSession,
  ) {
    return this.staffService.removeTeamMember(id, staffId, session.user.id);
  }

  @Delete('teams/:id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.STAFF, PermissionLevel.EDIT)
  deleteTeam(@Param('id') id: string, @Session() session: UserSession) {
    return this.staffService.deleteTeam(id, session.user.id);
  }

  @Post('allocations')
  @Roles(ALLOCATION_MANAGE_ROLES)
  @RequireSection(PermissionSection.STAFF, PermissionLevel.EDIT)
  createAllocation(
    @Body() dto: CreateStaffAllocationDto,
    @Session() session: UserSession,
  ) {
    return this.staffService.createAllocation(dto, session.user.id);
  }

  @Get('allocations')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.STAFF, PermissionLevel.VIEW)
  listAllocations(
    @Query('staffId') staffId?: string,
    @Query('projectId') projectId?: string,
  ) {
    return this.staffService.listAllocations({ staffId, projectId });
  }

  @Patch('allocations/:id')
  @Roles(ALLOCATION_MANAGE_ROLES)
  @RequireSection(PermissionSection.STAFF, PermissionLevel.EDIT)
  updateAllocation(
    @Param('id') id: string,
    @Body() dto: UpdateStaffAllocationDto,
    @Session() session: UserSession,
  ) {
    return this.staffService.updateAllocation(id, dto, session.user.id);
  }

  @Delete('allocations/:id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.STAFF, PermissionLevel.EDIT)
  removeAllocation(@Param('id') id: string, @Session() session: UserSession) {
    return this.staffService.removeAllocation(id, session.user.id);
  }

  @Get(':id')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.STAFF, PermissionLevel.VIEW)
  findOne(@Param('id') id: string) {
    return this.staffService.findOne(id);
  }

  @Patch(':id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.STAFF, PermissionLevel.EDIT)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateStaffDto,
    @Session() session: UserSession,
  ) {
    return this.staffService.update(id, dto, session.user.id);
  }

  @Delete(':id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.STAFF, PermissionLevel.EDIT)
  remove(@Param('id') id: string, @Session() session: UserSession) {
    return this.staffService.remove(id, session.user.id);
  }
}
