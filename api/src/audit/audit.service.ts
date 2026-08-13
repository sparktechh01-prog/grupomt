import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AuditAction } from '../generated/prisma/client';

export interface AuditLogInput {
  userId?: string | null;
  entityType: string;
  entityId: string;
  action: AuditAction;
  oldValues?: unknown;
  newValues?: unknown;
}

/**
 * Persists audit trail entries. Never throws — an audit failure must not
 * block the business operation that triggered it.
 */
@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  async log(input: AuditLogInput): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          userId: input.userId ?? null,
          entityType: input.entityType,
          entityId: input.entityId,
          action: input.action,
          oldValues: input.oldValues as never,
          newValues: input.newValues as never,
        },
      });
    } catch (err) {
      this.logger.error(
        `Falha ao gravar audit log (${input.entityType}/${input.entityId}):`,
        err,
      );
    }
  }
}
