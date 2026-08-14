import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();
    const res = context.switchToHttp().getResponse<Response>();
    const { method, originalUrl } = req;
    const userId = (req as unknown as { session?: { user?: { id?: string } } })
      .session?.user?.id;
    const requestId = req.headers['x-request-id'];
    const start = Date.now();

    return next.handle().pipe(
      tap({
        next: () =>
          this.log(
            method,
            originalUrl,
            res.statusCode,
            start,
            userId,
            requestId,
          ),
        error: () =>
          this.log(
            method,
            originalUrl,
            res.statusCode || 500,
            start,
            userId,
            requestId,
          ),
      }),
    );
  }

  private log(
    method: string,
    url: string,
    statusCode: number,
    start: number,
    userId?: string,
    requestId?: string | string[],
  ): void {
    const durationMs = Date.now() - start;
    const who = userId ? ` user=${userId}` : '';
    const reqIdValue = Array.isArray(requestId) ? requestId[0] : requestId;
    const reqId = reqIdValue ? ` reqId=${reqIdValue}` : '';
    this.logger.log(
      `${method} ${url} ${statusCode} ${durationMs}ms${who}${reqId}`,
    );
  }
}
