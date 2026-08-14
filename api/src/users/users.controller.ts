import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { Public, Roles, Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { ChangeMyPasswordDto } from './dto/change-my-password.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserRole } from './enums/user-role.enum';
import { UsersService } from './users.service';
import { callerRoleOf } from '../auth/session-user';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // ── POST /api/users — SUPER_ADMIN only ─────────────────────────────────────
  @Post()
  @Roles([UserRole.SUPER_ADMIN, UserRole.HR_MANAGER])
  create(
    @Body() dto: CreateUserDto,
    @Req() req: Request,
    @Session() session: UserSession,
  ) {
    const callerRole = callerRoleOf(session);
    return this.usersService.create(dto, req.headers, callerRole);
  }

  // ── GET /api/users — SUPER_ADMIN, HR_MANAGER and OPS_MANAGER (list only) ──
  @Get()
  @Roles([UserRole.SUPER_ADMIN, UserRole.HR_MANAGER, UserRole.OPS_MANAGER])
  findAll(@Query() query: ListUsersQueryDto) {
    return this.usersService.findAll(query);
  }

  // ── GET /api/users/me — any authenticated user ────────────────────────────
  // This route MUST be declared before /:id to avoid being swallowed by the param route.
  @Get('me')
  getMe(@Session() session: UserSession) {
    return this.usersService.findMe(session.user.id);
  }

  // ── PATCH /api/users/me — any authenticated user (limited fields) ─────────
  @Patch('me')
  updateMe(@Session() session: UserSession, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateProfile(session.user.id, dto);
  }

  // ── POST /api/users/me/change-password — any authenticated user ──────────
  // Used to replace a temporary password (issued via reset-password below)
  // with one the user chooses themselves.
  @Post('me/change-password')
  changeMyPassword(
    @Session() session: UserSession,
    @Body() dto: ChangeMyPasswordDto,
  ) {
    return this.usersService.changeMyPassword(
      session.user.id,
      dto.currentPassword,
      dto.newPassword,
    );
  }

  // ── POST /api/users/forgot-password — PUBLIC, no auth required ────────────
  // Self-service password reset: never reveals whether the email exists.
  @Public()
  @Post('forgot-password')
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.usersService.forgotPassword(dto.email);
  }

  // ── GET /api/users/:id — SUPER_ADMIN and HR_MANAGER ───────────────────────
  @Get(':id')
  @Roles([UserRole.SUPER_ADMIN, UserRole.HR_MANAGER])
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  // ── PATCH /api/users/:id — SUPER_ADMIN (all fields) or HR_MANAGER (subset) ─
  @Patch(':id')
  @Roles([UserRole.SUPER_ADMIN, UserRole.HR_MANAGER])
  update(
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
    @Session() session: UserSession,
  ) {
    const callerRole = callerRoleOf(session);
    return this.usersService.update(id, dto, callerRole, session.user.id);
  }

  // ── POST /api/users/:id/reset-password — SUPER_ADMIN, HR_MANAGER ──────────
  // Generates a temporary password and emails it to the user.
  @Post(':id/reset-password')
  @Roles([UserRole.SUPER_ADMIN, UserRole.HR_MANAGER])
  resetPassword(@Param('id') id: string) {
    return this.usersService.resetPassword(id);
  }

  // ── DELETE /api/users/:id — soft delete (SUSPENDED) ───────────────────────
  @Delete(':id')
  @Roles([UserRole.SUPER_ADMIN, UserRole.HR_MANAGER])
  remove(@Param('id') id: string, @Session() session: UserSession) {
    return this.usersService.remove(id, session.user.id);
  }
}
