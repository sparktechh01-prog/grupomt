import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AccessControlController } from './access-control.controller';
import { AccessControlService } from './access-control.service';
import { SectionAccessGuard } from './section-access.guard';

@Module({
  controllers: [AccessControlController],
  providers: [
    AccessControlService,
    { provide: APP_GUARD, useClass: SectionAccessGuard },
  ],
  exports: [AccessControlService],
})
export class AccessControlModule {}
