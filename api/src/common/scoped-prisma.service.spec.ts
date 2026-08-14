jest.mock('../generated/prisma/client', () => ({
  ...jest.requireActual<object>('../generated/prisma/client'),
  PrismaClient: jest.fn(),
}));

import { ForbiddenException } from '@nestjs/common';
import { ScopedPrismaService } from './scoped-prisma.service';
import type { PrismaService } from '../prisma.service';
import type { RequestWithCompanyContext } from '../companies/company-context.guard';

/**
 * Captura os argumentos com que a extensão chama `query`, para verificar o que
 * chegaria à base de dados. Simula o contrato de `$extends` do Prisma sem
 * precisar de ligação real.
 */
// `null` = sessão sem empresa activa. Não `undefined`: passar undefined
// a um parâmetro com valor por omissão activa o próprio valor por omissão.
function makeService(companyId: string | null = 'c1') {
  const chamadas: { model?: string; operation: string; args: unknown }[] = [];

  const prisma = {
    $extends: (ext: {
      query: {
        $allModels: {
          $allOperations: (p: {
            model?: string;
            operation: string;
            args: unknown;
            query: (a: unknown) => unknown;
          }) => unknown;
        };
      };
    }) => ({
      // Devolve um invocador que reproduz o que o Prisma faria.
      run: (model: string, operation: string, args: unknown) =>
        ext.query.$allModels.$allOperations({
          model,
          operation,
          args,
          query: (a) => {
            chamadas.push({ model, operation, args: a });
            return a;
          },
        }),
    }),
  };

  const request = {
    companyContext: companyId ? { companyId, role: 'MEMBER' } : undefined,
  } as RequestWithCompanyContext;

  const service = new ScopedPrismaService(
    prisma as unknown as PrismaService,
    request,
  );
  return { service, chamadas };
}

type Runner = { run: (m: string, o: string, a: unknown) => unknown };

describe('ScopedPrismaService', () => {
  it('lança se a rota não resolveu contexto de empresa', () => {
    const { service } = makeService(null);
    expect(() => service.companyId).toThrow(ForbiddenException);
  });

  it('injecta companyId no where das leituras', () => {
    const { service, chamadas } = makeService();
    (service.client as unknown as Runner).run('BankAccount', 'findMany', {
      where: { active: true },
    });
    expect(chamadas[0].args).toEqual({
      where: { active: true, companyId: 'c1' },
    });
  });

  it('injecta companyId em findUnique sem where prévio', () => {
    const { service, chamadas } = makeService();
    (service.client as unknown as Runner).run('BankAccount', 'findUnique', {
      where: { id: 'b1' },
    });
    expect(chamadas[0].args).toEqual({ where: { id: 'b1', companyId: 'c1' } });
  });

  it('injecta companyId no data das criações', () => {
    const { service, chamadas } = makeService();
    (service.client as unknown as Runner).run('BankAccount', 'create', {
      data: { bankName: 'BCI' },
    });
    expect(chamadas[0].args).toEqual({
      data: { bankName: 'BCI', companyId: 'c1' },
    });
  });

  it('injecta companyId em cada linha de createMany', () => {
    const { service, chamadas } = makeService();
    (service.client as unknown as Runner).run('BankAccount', 'createMany', {
      data: [{ bankName: 'BCI' }, { bankName: 'Millennium' }],
    });
    expect(chamadas[0].args).toEqual({
      data: [
        { bankName: 'BCI', companyId: 'c1' },
        { bankName: 'Millennium', companyId: 'c1' },
      ],
    });
  });

  it('injecta nos dois lados de um upsert', () => {
    const { service, chamadas } = makeService();
    (service.client as unknown as Runner).run('BankAccount', 'upsert', {
      where: { id: 'b1' },
      create: { bankName: 'BCI' },
      update: { bankName: 'BCI' },
    });
    expect(chamadas[0].args).toEqual({
      where: { id: 'b1', companyId: 'c1' },
      create: { bankName: 'BCI', companyId: 'c1' },
      update: { bankName: 'BCI' },
    });
  });

  it('aplica o filtro também a delete e updateMany', () => {
    const { service, chamadas } = makeService();
    const c = service.client as unknown as Runner;
    c.run('BankAccount', 'delete', { where: { id: 'b1' } });
    c.run('BankAccount', 'updateMany', { where: { active: true } });
    expect(chamadas[0].args).toEqual({ where: { id: 'b1', companyId: 'c1' } });
    expect(chamadas[1].args).toEqual({
      where: { active: true, companyId: 'c1' },
    });
  });

  it('não toca em modelos sem âmbito de empresa', () => {
    const { service, chamadas } = makeService();
    (service.client as unknown as Runner).run('User', 'findMany', {
      where: { email: 'a@b.mz' },
    });
    expect(chamadas[0].args).toEqual({ where: { email: 'a@b.mz' } });
  });

  // A regra central de §3.2: companyId nunca vem do cliente.
  it('recusa companyId de outra empresa vindo no where', () => {
    const { service } = makeService();
    expect(() =>
      (service.client as unknown as Runner).run('BankAccount', 'findMany', {
        where: { companyId: 'OUTRA-EMPRESA' },
      }),
    ).toThrow(ForbiddenException);
  });

  it('recusa companyId de outra empresa vindo no data', () => {
    const { service } = makeService();
    expect(() =>
      (service.client as unknown as Runner).run('BankAccount', 'create', {
        data: { bankName: 'X', companyId: 'OUTRA-EMPRESA' },
      }),
    ).toThrow(ForbiddenException);
  });

  it('aceita companyId redundante se for o da própria sessão', () => {
    const { service, chamadas } = makeService();
    (service.client as unknown as Runner).run('BankAccount', 'findMany', {
      where: { companyId: 'c1' },
    });
    expect(chamadas[0].args).toEqual({ where: { companyId: 'c1' } });
  });

  it('recusa operação desconhecida em vez de a deixar passar sem filtro', () => {
    const { service } = makeService();
    expect(() =>
      (service.client as unknown as Runner).run(
        'BankAccount',
        'operacaoNovaDoPrisma',
        {},
      ),
    ).toThrow(ForbiddenException);
  });
});
