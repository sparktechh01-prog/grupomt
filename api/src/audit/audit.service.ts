import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AuditAction } from '../generated/prisma/client';

export interface AuditLogInput {
  userId?: string | null;
  /** Nulo para eventos de entidades de grupo (User, Papel, ...). */
  companyId?: string | null;
  entityType: string;
  entityId: string;
  action: AuditAction;
  oldValues?: unknown;
  newValues?: unknown;
}

export interface StateTransitionInput {
  /** Autor da transição — nunca opcional: §24.2 exige "autor e momento". */
  actorId: string;
  companyId?: string | null;
  entityType: string;
  entityId: string;
  /** Nome do campo que mudou, ex. 'status'. */
  field: string;
  from: string | number | null;
  to: string | number | null;
  /**
   * Contexto adicional mesclado em `newValues` — ex. a justificação exigida
   * ao retomar um projecto suspenso (§5.3). Opcional: a maioria das
   * transições não precisa de mais que from/to.
   */
  context?: Record<string, unknown>;
}

/**
 * Regista o rasto de auditoria (Mapa Funcional §24.2 regra 3: "toda a
 * alteração de estado gera entrada no registo de auditoria, com valor
 * anterior, valor novo, autor e momento").
 *
 * Append-only por desenho: esta classe só expõe `log()`/`logStateTransition()`
 * — nenhum método actualiza ou apaga uma entrada existente (verificado por
 * audit.service.spec.ts). Impedir a escrita directa ao nível da base de
 * dados (REVOKE UPDATE/DELETE) é um passo de infra-estrutura adicional,
 * deferido até D0-06 resolver quem tem acesso à base de dados de produção —
 * a mesma lógica que adiou RLS no isolamento de empresa (§3.2 do plano).
 *
 * Nunca lança — uma falha ao gravar auditoria não pode bloquear a operação
 * de negócio que a originou.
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
          companyId: input.companyId ?? null,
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

  /**
   * Forma conveniente para a transição de estado de uma máquina de estados
   * (Projecto, Requisição, Auto de Medição, BAM, ...) — em vez de cada
   * serviço montar `oldValues`/`newValues` à mão, com o risco de o fazer de
   * forma diferente de módulo para módulo.
   */
  async logStateTransition(input: StateTransitionInput): Promise<void> {
    await this.log({
      userId: input.actorId,
      companyId: input.companyId,
      entityType: input.entityType,
      entityId: input.entityId,
      action: AuditAction.UPDATE,
      oldValues: { [input.field]: input.from },
      newValues: { [input.field]: input.to, ...input.context },
    });
  }
}
