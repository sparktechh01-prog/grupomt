import { Global, Module, Controller, Get } from '@nestjs/common';
import { Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { ScopeService } from './scope.service';

@Controller('api/scope')
class ScopeController {
  constructor(private readonly scopeService: ScopeService) {}

  @Get()
  getScope(@Session() session: UserSession) {
    const role = (session.user as any).role as string;
    return this.scopeService.getScope(session.user.id, role);
  }
}

@Global()
@Module({
  controllers: [ScopeController],
  providers: [ScopeService],
  exports: [ScopeService],
})
export class ScopeModule {}
