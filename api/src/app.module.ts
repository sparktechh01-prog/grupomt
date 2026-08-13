import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { HealthModule } from './health/health.module';
import { PrismaModule } from './prisma.module';
import { AuditModule } from './audit/audit.module';
import { AuthModule } from './auth/auth.module';
import { MustChangePasswordInterceptor } from './auth/must-change-password.interceptor';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware';
import { MailerModule } from './mailer/mailer.module';
import { NotificationsModule } from './notifications/notifications.module';
import { UsersModule } from './users/users.module';
import { ClientsModule } from './clients/clients.module';
import { ProjectsModule } from './projects/projects.module';
import { LeadsModule } from './leads/leads.module';
import { ProposalsModule } from './proposals/proposals.module';
import { TasksModule } from './tasks/tasks.module';
import { StaffModule } from './staff/staff.module';
import { AccessControlModule } from './access-control/access-control.module';
import { SettingsModule } from './settings/settings.module';
import { CatalogModule } from './catalog/catalog.module';
import { SuppliersModule } from './suppliers/suppliers.module';
import { ClientPortalModule } from './client-portal/client-portal.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { FinancialModule } from './financial/financial.module';
import { CompaniesModule } from './companies/companies.module';

@Module({
  imports: [
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 120 }],
    }),
    // Infra transversal — @Global(), disponível em todos os módulos abaixo.
    PrismaModule,
    AuditModule,

    // Auth — Better Auth + guard global de sessão/roles + scope (âmbito).
    AuthModule,

    MailerModule,
    NotificationsModule,

    // Domínio
    UsersModule,
    ClientsModule,
    ProjectsModule,
    LeadsModule,
    ProposalsModule,
    TasksModule,
    StaffModule,
    AccessControlModule,
    CompaniesModule,
    SettingsModule,
    CatalogModule,
    SuppliersModule,
    ClientPortalModule,
    FinancialModule,
    AnalyticsModule,

    HealthModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    { provide: APP_INTERCEPTOR, useClass: MustChangePasswordInterceptor },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestIdMiddleware).forRoutes('*');
  }
}
