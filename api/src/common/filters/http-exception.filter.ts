import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Prisma } from '../../generated/prisma/client';
import { APIError } from 'better-auth/api';

interface ErrorResponseBody {
  statusCode: number;
  message: string | string[];
  error: string;
  path: string;
  timestamp: string;
  requestId?: string;
  /** Código de erro estável e legível por máquina (§3.6) — ver DomainException. */
  code?: string;
  details?: Record<string, unknown>;
}

const PRISMA_ERROR_STATUS: Record<string, number> = {
  P2002: HttpStatus.CONFLICT, // unique constraint violation
  P2003: HttpStatus.BAD_REQUEST, // foreign key constraint violation
  P2025: HttpStatus.NOT_FOUND, // record not found
};

const PRISMA_ERROR_MESSAGE: Record<string, string> = {
  P2002: 'Já existe um registo com estes valores.',
  P2003: 'Referência inválida — o registo relacionado não existe.',
  P2025: 'Registo não encontrado.',
};

/**
 * Unified error response shape for every route in the API. Maps Prisma
 * known-request errors and Better Auth's APIError to sensible HTTP statuses
 * instead of leaking raw driver/ORM internals to the client.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const { statusCode, message, error, code, details } =
      this.resolve(exception);
    const requestIdHeader = request.headers['x-request-id'];
    const requestId = Array.isArray(requestIdHeader)
      ? requestIdHeader[0]
      : requestIdHeader;

    if (statusCode >= 500) {
      this.logger.error(
        `${request.method} ${request.url} → ${statusCode}${requestId ? ` reqId=${requestId}` : ''}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    const body: ErrorResponseBody = {
      statusCode,
      message,
      error,
      path: request.url,
      timestamp: new Date().toISOString(),
      ...(requestId && { requestId }),
      ...(code && { code }),
      ...(details && { details }),
    };
    response.status(statusCode).json(body);
  }

  private resolve(exception: unknown): {
    statusCode: number;
    message: string | string[];
    error: string;
    code?: string;
    details?: Record<string, unknown>;
  } {
    if (exception instanceof HttpException) {
      const body = exception.getResponse();
      const statusCode = exception.getStatus();
      if (typeof body === 'string') {
        return { statusCode, message: body, error: exception.name };
      }
      const b = body as Record<string, unknown>;
      return {
        statusCode,
        message: (b.message as string | string[]) ?? exception.message,
        error: (b.error as string) ?? exception.name,
        code: b.code as string | undefined,
        details: b.details as Record<string, unknown> | undefined,
      };
    }

    if (exception instanceof APIError) {
      return {
        statusCode: exception.statusCode ?? HttpStatus.UNAUTHORIZED,
        message: exception.body?.message ?? exception.message,
        error: 'AuthError',
      };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      return {
        statusCode:
          PRISMA_ERROR_STATUS[exception.code] ?? HttpStatus.BAD_REQUEST,
        message:
          PRISMA_ERROR_MESSAGE[exception.code] ?? 'Erro ao processar o pedido.',
        error: 'DatabaseError',
      };
    }

    if (exception instanceof Prisma.PrismaClientValidationError) {
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        message: 'Dados inválidos enviados ao servidor.',
        error: 'DatabaseValidationError',
      };
    }

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Erro interno do servidor.',
      error: 'InternalServerError',
    };
  }
}
