import { ForbiddenException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import { CompanyContextGuard } from './company-context.guard';
import type { PrismaService } from '../prisma.service';

function makeContext(sessionValue: unknown) {
  const request: Record<string, unknown> = { session: sessionValue };
  return {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => ({}),
    getClass: () => ({}),
    _request: request,
  } as unknown as ExecutionContext & { _request: typeof request };
}

describe('CompanyContextGuard', () => {
  const membership = { active: true, role: 'MEMBER' };
  const company = { active: true };

  function makeGuard(required: boolean | undefined) {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(required),
    } as unknown as Reflector;
    const prisma = {
      companyMembership: {
        findUnique: jest.fn().mockResolvedValue(membership),
      },
      company: { findUnique: jest.fn().mockResolvedValue(company) },
    };
    return {
      guard: new CompanyContextGuard(
        reflector,
        prisma as unknown as PrismaService,
      ),
      prisma,
    };
  }

  it('passa sem verificar quando a rota não tem @RequireCompanyContext()', async () => {
    const { guard } = makeGuard(undefined);
    const ctx = makeContext({ user: { id: 'u1' }, session: {} });
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
  });

  it('rejeita quando não há empresa activa na sessão', async () => {
    const { guard } = makeGuard(true);
    const ctx = makeContext({ user: { id: 'u1' }, session: {} });
    await expect(guard.canActivate(ctx)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('rejeita quando não há CompanyMembership activa', async () => {
    const { guard, prisma } = makeGuard(true);
    prisma.companyMembership.findUnique.mockResolvedValueOnce(null);
    const ctx = makeContext({
      user: { id: 'u1' },
      session: { activeCompanyId: 'c1' },
    });
    await expect(guard.canActivate(ctx)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('rejeita quando a empresa está inactiva', async () => {
    const { guard, prisma } = makeGuard(true);
    prisma.company.findUnique.mockResolvedValueOnce({ active: false });
    const ctx = makeContext({
      user: { id: 'u1' },
      session: { activeCompanyId: 'c1' },
    });
    await expect(guard.canActivate(ctx)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('aceita e expõe request.companyContext quando tudo é válido', async () => {
    const { guard } = makeGuard(true);
    const ctx = makeContext({
      user: { id: 'u1' },
      session: { activeCompanyId: 'c1' },
    });
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(ctx._request.companyContext).toEqual({
      companyId: 'c1',
      role: 'MEMBER',
    });
  });
});
