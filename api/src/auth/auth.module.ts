import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthModule as BetterAuthModule } from '@thallesp/nestjs-better-auth';
import { auth } from './auth.config';
import { PermissionGuard } from './permission.guard';

@Module({
  imports: [
    BetterAuthModule.forRoot({
      auth,
      isGlobal: true,
      // Registers a global AuthGuard: every route requires a session unless
      // decorated with @Public()/@AllowAnonymous(). @Roles([...]) further
      // restricts by UserRole (see admin-permissions.ts).
      disableGlobalAuthGuard: false,
    }),
  ],
  providers: [
    // Global, mas no-op sem @RequirePermission() — mesmo padrão do
    // CompanyContextGuard. Registar globalmente evita que uma rota nova fique
    // sem autorização por alguém se esquecer de a ligar.
    { provide: APP_GUARD, useClass: PermissionGuard },
  ],
})
export class AuthModule {}
