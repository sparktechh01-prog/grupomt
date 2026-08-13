import {
  CallHandler,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Request } from 'express';
import { Observable } from 'rxjs';

/**
 * Once a user is issued a temporary password (initial creation or
 * resetPassword), every route except the password-change flow itself must
 * be locked out until they set their own password. Enforced here instead of
 * per-controller so no new route can accidentally forget the check.
 */
const ALLOWED_PATH_SUFFIXES = [
  '/api/users/me/change-password',
  '/api/users/me',
  '/api/auth',
];

@Injectable()
export class MustChangePasswordInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();
    const session = (
      req as unknown as {
        session?: { user?: { mustChangePassword?: boolean } };
      }
    ).session;

    const mustChange = session?.user?.mustChangePassword;
    const isAllowedPath = ALLOWED_PATH_SUFFIXES.some((p) =>
      req.path.startsWith(p),
    );

    if (mustChange && !isAllowedPath) {
      throw new HttpException(
        'É necessário definir uma nova palavra-passe antes de continuar.',
        HttpStatus.LOCKED,
      );
    }

    return next.handle();
  }
}
