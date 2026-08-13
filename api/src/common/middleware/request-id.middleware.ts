import { Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'crypto';

const HEADER = 'x-request-id';

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    const incoming = req.headers[HEADER];
    const requestId =
      typeof incoming === 'string' && incoming.trim() ? incoming : randomUUID();
    req.headers[HEADER] = requestId;
    res.setHeader(HEADER, requestId);
    next();
  }
}
