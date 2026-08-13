import { Module } from '@nestjs/common';
import { BearerAuthGuard } from './bearer-auth.guard';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';

@Module({
  controllers: [HealthController],
  providers: [HealthService, BearerAuthGuard],
})
export class HealthModule {}
