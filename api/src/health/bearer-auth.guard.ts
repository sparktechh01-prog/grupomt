import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';

@Injectable()
export class BearerAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const expected = process.env.SERVICE_ACCESS_TOKEN ?? '';
    if (!expected.trim()) {
      throw new UnauthorizedException(
        'SERVICE_ACCESS_TOKEN não configurado no servidor.',
      );
    }
    const req = context.switchToHttp().getRequest<Request>();
    const header = req.headers.authorization ?? '';
    const match = /^Bearer\s+(.+)$/i.exec(header);
    if (!match?.[1] || match[1] !== expected) {
      throw new UnauthorizedException('Bearer inválido ou em falta.');
    }
    return true;
  }
}
