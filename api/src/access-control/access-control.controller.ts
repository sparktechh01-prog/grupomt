import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Put,
} from '@nestjs/common';
import { Roles, Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { UserRole } from '../users/enums/user-role.enum';
import { PermissionSection } from '../generated/prisma/client';
import { AccessControlService } from './access-control.service';
import { SetUserPermissionDto } from './dto/set-user-permission.dto';
import { BulkSetPermissionsDto } from './dto/bulk-set-permissions.dto';

const MANAGE_ROLES = [UserRole.SUPER_ADMIN, UserRole.DIRECTOR];

@Controller('api/access-control')
@Roles(MANAGE_ROLES)
export class AccessControlController {
  constructor(private readonly accessControlService: AccessControlService) {}

  @Get('users/:userId')
  listForUser(@Param('userId') userId: string) {
    return this.accessControlService.listForUser(userId);
  }

  @Put('users/:userId')
  setBulk(
    @Param('userId') userId: string,
    @Body() dto: BulkSetPermissionsDto,
    @Session() session: UserSession,
  ) {
    return this.accessControlService.setBulk(userId, dto, session.user.id);
  }

  @Patch('users/:userId')
  setOne(
    @Param('userId') userId: string,
    @Body() dto: SetUserPermissionDto,
    @Session() session: UserSession,
  ) {
    return this.accessControlService.setOne(userId, dto, session.user.id);
  }

  @Delete('users/:userId/:section')
  removeOne(
    @Param('userId') userId: string,
    @Param('section') section: string,
    @Session() session: UserSession,
  ) {
    if (!(section in PermissionSection)) {
      throw new BadRequestException(
        `Secção de permissão inválida: '${section}'.`,
      );
    }
    return this.accessControlService.removeOne(
      userId,
      section as PermissionSection,
      session.user.id,
    );
  }
}
