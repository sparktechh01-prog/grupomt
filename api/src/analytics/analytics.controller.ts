import { Controller, Get } from '@nestjs/common';
import { Roles } from '@thallesp/nestjs-better-auth';
import { STAFF_ROLES } from '../users/enums/user-role.enum';
import { RequireSection } from '../access-control/require-section.decorator';
import { PermissionLevel, PermissionSection } from '../generated/prisma/client';
import { AnalyticsService } from './analytics.service';

const ANALYTICS_ROLES = STAFF_ROLES;

@Controller('api/analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('dashboard')
  @Roles(ANALYTICS_ROLES)
  getDashboard() {
    return this.analyticsService.getDashboard();
  }

  @Get('finance')
  @Roles(ANALYTICS_ROLES)
  @RequireSection(PermissionSection.FINANCE_DASHBOARD, PermissionLevel.VIEW)
  getFinanceDashboard() {
    return this.analyticsService.getFinanceDashboard();
  }
}
