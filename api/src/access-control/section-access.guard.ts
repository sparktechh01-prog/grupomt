import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AccessControlService } from './access-control.service';
import {
  PERMISSION_SECTION_KEY,
  RequiredSection,
} from './require-section.decorator';

/**
 * Guard global: aplica-se apenas a handlers decorados com @RequireSection().
 * Corre depois do AuthGuard do @thallesp/nestjs-better-auth (que já populou
 * request.user e validou @Roles()), por isso confia que request.user existe.
 */
@Injectable()
export class SectionAccessGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly accessControlService: AccessControlService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<
      RequiredSection | undefined
    >(PERMISSION_SECTION_KEY, [context.getHandler(), context.getClass()]);
    if (!required) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user) return true; // AuthGuard já teria bloqueado um pedido anónimo

    const allowed = await this.accessControlService.hasAccess(
      user.id,
      user.role,
      required.section,
      required.level,
    );
    if (!allowed) {
      throw new ForbiddenException(
        `Sem permissão para aceder à secção '${required.section}'.`,
      );
    }
    return true;
  }
}
