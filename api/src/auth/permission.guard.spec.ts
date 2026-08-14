jest.mock('../generated/prisma/client', () => ({
  ...jest.requireActual<object>('../generated/prisma/client'),
  PrismaClient: jest.fn(),
}));

import { ForbiddenException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionGuard } from './permission.guard';
import { ModuleKey, PermissionLevel } from '../generated/prisma/enums';
import type { PrismaService } from '../prisma.service';

/** Decimal-like mínimo: o guard só chama .mul().toFixed(). */
const dec = (v: number) => ({
  mul: (f: number) => ({ toFixed: () => String(Math.round(v * f)) }),
});

function makeGuard(atribuicoes: unknown[]) {
  const prisma = {
    atribuicaoAcesso: { findMany: jest.fn().mockResolvedValue(atribuicoes) },
  };
  const reflector = new Reflector();
  return {
    guard: new PermissionGuard(reflector, prisma as unknown as PrismaService),
    reflector,
    prisma,
  };
}

function makeCtx(request: unknown): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => ({}),
    getClass: () => ({}),
  } as unknown as ExecutionContext;
}

const atribuicao = (level: PermissionLevel, extra: object = {}) => ({
  ambitoTipo: 'EMPRESA',
  ambitoIds: [],
  limiteAprovacao: dec(0),
  papel: { permissions: [{ module: ModuleKey.REQUISICOES, level }] },
  ...extra,
});

const req = () => ({
  session: { user: { id: 'u1' } },
  companyContext: { companyId: 'c1', role: 'MEMBER' },
});

describe('PermissionGuard', () => {
  it('não interfere em rotas sem @RequirePermission', async () => {
    const { guard, reflector } = makeGuard([]);
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    await expect(guard.canActivate(makeCtx(req()))).resolves.toBe(true);
  });

  it('recusa se o contexto de empresa não foi resolvido', async () => {
    const { guard, reflector } = makeGuard([]);
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue({
      module: ModuleKey.REQUISICOES,
      level: PermissionLevel.C,
    });
    const r = { session: { user: { id: 'u1' } } }; // sem companyContext
    await expect(guard.canActivate(makeCtx(r))).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('recusa quando o utilizador não tem atribuição na empresa', async () => {
    const { guard, reflector } = makeGuard([]);
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue({
      module: ModuleKey.REQUISICOES,
      level: PermissionLevel.C,
    });
    await expect(guard.canActivate(makeCtx(req()))).rejects.toThrow(
      ForbiddenException,
    );
  });

  // Os níveis são cumulativos (§23: T é "total").
  it.each([
    [PermissionLevel.T, PermissionLevel.A, true],
    [PermissionLevel.A, PermissionLevel.R, true],
    [PermissionLevel.R, PermissionLevel.C, true],
    [PermissionLevel.C, PermissionLevel.C, true],
    [PermissionLevel.C, PermissionLevel.R, false],
    [PermissionLevel.R, PermissionLevel.A, false],
    [PermissionLevel.A, PermissionLevel.T, false],
  ])('quem tem %s perante exigência %s → %s', async (tem, exige, esperado) => {
    const { guard, reflector } = makeGuard([atribuicao(tem)]);
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue({ module: ModuleKey.REQUISICOES, level: exige });

    if (esperado) {
      await expect(guard.canActivate(makeCtx(req()))).resolves.toBe(true);
    } else {
      await expect(guard.canActivate(makeCtx(req()))).rejects.toThrow(
        ForbiddenException,
      );
    }
  });

  it('acumula papéis: vale o nível mais alto (§3.2)', async () => {
    const { guard, reflector } = makeGuard([
      atribuicao(PermissionLevel.C),
      atribuicao(PermissionLevel.A),
    ]);
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue({
      module: ModuleKey.REQUISICOES,
      level: PermissionLevel.R,
    });
    const r = req();
    await expect(guard.canActivate(makeCtx(r))).resolves.toBe(true);
    expect(
      (r as { permissionContext?: { level: string } }).permissionContext?.level,
    ).toBe(PermissionLevel.A);
  });

  it('expõe o maior limite de aprovação entre as atribuições', async () => {
    const { guard, reflector } = makeGuard([
      atribuicao(PermissionLevel.A, { limiteAprovacao: dec(50_000) }),
      atribuicao(PermissionLevel.A, { limiteAprovacao: dec(250_000.5) }),
    ]);
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue({
      module: ModuleKey.REQUISICOES,
      level: PermissionLevel.A,
    });
    const r = req();
    await guard.canActivate(makeCtx(r));
    expect(
      (r as { permissionContext?: { limiteAprovacao: string } })
        .permissionContext?.limiteAprovacao,
    ).toBe('250000.5000');
  });

  it('âmbito de empresa inteira anula a lista de âmbitos', async () => {
    const { guard, reflector } = makeGuard([
      atribuicao(PermissionLevel.C, {
        ambitoTipo: 'PROJECTOS',
        ambitoIds: ['p1'],
      }),
      atribuicao(PermissionLevel.C, { ambitoTipo: 'EMPRESA', ambitoIds: [] }),
    ]);
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue({
      module: ModuleKey.REQUISICOES,
      level: PermissionLevel.C,
    });
    const r = req();
    await guard.canActivate(makeCtx(r));
    const ctx = (
      r as {
        permissionContext?: {
          ambitoIds: string[];
          ambitoEmpresaInteira: boolean;
        };
      }
    ).permissionContext;
    expect(ctx?.ambitoEmpresaInteira).toBe(true);
    expect(ctx?.ambitoIds).toEqual([]);
  });

  it('filtra atribuições expiradas na consulta à base de dados', async () => {
    const { guard, reflector, prisma } = makeGuard([
      atribuicao(PermissionLevel.T),
    ]);
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue({
      module: ModuleKey.REQUISICOES,
      level: PermissionLevel.C,
    });
    await guard.canActivate(makeCtx(req()));

    const [[args]] = prisma.atribuicaoAcesso.findMany.mock.calls as [
      [{ where: Record<string, unknown> }],
    ];
    const { where } = args;
    expect(where.active).toBe(true);
    expect(where.userId).toBe('u1');
    expect(where.companyId).toBe('c1');
    // validoDe/validoAte têm de entrar no WHERE, não ser filtrados depois.
    expect(JSON.stringify(where)).toContain('validoDe');
    expect(JSON.stringify(where)).toContain('validoAte');
  });
});
