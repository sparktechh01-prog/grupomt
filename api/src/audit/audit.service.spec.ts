jest.mock('../generated/prisma/client', () => ({
  ...jest.requireActual<object>('../generated/prisma/client'),
  PrismaClient: jest.fn(),
}));

import { AuditService } from './audit.service';
import { AuditAction } from '../generated/prisma/client';
import type { PrismaService } from '../prisma.service';

function makeService() {
  const prisma = { auditLog: { create: jest.fn().mockResolvedValue({}) } };
  return {
    service: new AuditService(prisma as unknown as PrismaService),
    prisma,
  };
}

describe('AuditService', () => {
  it('grava um evento genérico com todos os campos', async () => {
    const { service, prisma } = makeService();
    await service.log({
      userId: 'u1',
      companyId: 'c1',
      entityType: 'User',
      entityId: 'u2',
      action: AuditAction.CREATE,
      oldValues: null,
      newValues: { name: 'Novo' },
    });

    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: {
        userId: 'u1',
        companyId: 'c1',
        entityType: 'User',
        entityId: 'u2',
        action: AuditAction.CREATE,
        oldValues: null,
        newValues: { name: 'Novo' },
      },
    });
  });

  it('companyId e userId nulos por omissão — eventos de entidade de grupo', async () => {
    const { service, prisma } = makeService();
    await service.log({
      entityType: 'Papel',
      entityId: 'p1',
      action: AuditAction.UPDATE,
    });

    const [[{ data }]] = prisma.auditLog.create.mock.calls as [
      [{ data: { userId: unknown; companyId: unknown } }],
    ];
    expect(data.userId).toBeNull();
    expect(data.companyId).toBeNull();
  });

  it('nunca lança — uma falha ao gravar não pode bloquear a operação', async () => {
    const { service, prisma } = makeService();
    prisma.auditLog.create.mockRejectedValueOnce(new Error('DB fora'));

    await expect(
      service.log({
        entityType: 'User',
        entityId: 'u1',
        action: AuditAction.UPDATE,
      }),
    ).resolves.toBeUndefined();
  });

  describe('logStateTransition', () => {
    it('monta oldValues/newValues a partir do campo, com acção UPDATE', async () => {
      const { service, prisma } = makeService();
      await service.logStateTransition({
        actorId: 'u1',
        companyId: 'c1',
        entityType: 'User',
        entityId: 'u2',
        field: 'status',
        from: 'ACTIVE',
        to: 'SUSPENDED',
      });

      expect(prisma.auditLog.create).toHaveBeenCalledWith({
        data: {
          userId: 'u1',
          companyId: 'c1',
          entityType: 'User',
          entityId: 'u2',
          action: AuditAction.UPDATE,
          oldValues: { status: 'ACTIVE' },
          newValues: { status: 'SUSPENDED' },
        },
      });
    });

    it('mescla context em newValues quando fornecido', async () => {
      const { service, prisma } = makeService();
      await service.logStateTransition({
        actorId: 'u1',
        entityType: 'Projecto',
        entityId: 'p1',
        field: 'estado',
        from: 'SUSPENSO',
        to: 'ACTIVO',
        context: { justificativa: 'Financiamento reposto.' },
      });

      const [[{ data }]] = prisma.auditLog.create.mock.calls as [
        [{ data: { newValues: unknown } }],
      ];
      expect(data.newValues).toEqual({
        estado: 'ACTIVO',
        justificativa: 'Financiamento reposto.',
      });
    });

    it('actorId é obrigatório em TypeScript — §24.2 exige autor', () => {
      // Verificação de tipo, não de runtime: StateTransitionInput.actorId
      // não é opcional. Se alguém o tornar opcional, isto deixa de compilar.
      type ActorRequired = Parameters<
        AuditService['logStateTransition']
      >[0]['actorId'] extends string
        ? true
        : never;
      const check: ActorRequired = true;
      expect(check).toBe(true);
    });
  });

  // Append-only por desenho (ver comentário na classe): nenhum método de
  // actualizar ou apagar uma entrada existente pode aparecer aqui sem que
  // alguém o note na revisão de código.
  it('só expõe log() e logStateTransition() — nada de update/delete', () => {
    const metodos = Object.getOwnPropertyNames(AuditService.prototype).filter(
      (m) => m !== 'constructor',
    );
    expect(metodos.sort()).toEqual(['log', 'logStateTransition']);
  });
});
