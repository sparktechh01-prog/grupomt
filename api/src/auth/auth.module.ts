import { Module } from '@nestjs/common';
import { AuthModule as BetterAuthModule } from '@thallesp/nestjs-better-auth';
import { auth } from './auth.config';
import { ScopeModule } from './scope.module';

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
    ScopeModule,
  ],
  exports: [ScopeModule],
})
export class AuthModule {}
