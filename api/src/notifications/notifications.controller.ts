import { Controller, Get, Patch, Param, Query } from '@nestjs/common';
import { Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { IsOptional, IsBoolean, IsInt, Min, Max } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { NotificationsService } from './notifications.service';

class NotificationsQueryDto {
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  unread?: boolean;

  @IsOptional() @IsInt() @Min(1) @Type(() => Number) page?: number;
  @IsOptional() @IsInt() @Min(1) @Max(100) @Type(() => Number) limit?: number;
}

@Controller('api/notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  findOwn(
    @Session() session: UserSession,
    @Query() query: NotificationsQueryDto,
  ) {
    return this.notificationsService.findOwn(
      session.user.id,
      query.unread,
      query.page,
      query.limit,
    );
  }

  @Patch('read-all')
  markAllRead(@Session() session: UserSession) {
    return this.notificationsService.markAllRead(session.user.id);
  }

  @Patch(':id/read')
  markRead(@Param('id') id: string, @Session() session: UserSession) {
    return this.notificationsService.markRead(id, session.user.id);
  }
}
