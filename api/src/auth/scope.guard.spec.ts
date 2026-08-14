import { ForbiddenException, NotFoundException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ScopeGuard } from './scope.guard';

function makeCtx(request: unknown): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => ({}),
    getClass: () => ({}),
  } as unknown as ExecutionContext;
}

function setup(metadata: unknown) {
  const reflector = new Reflector();
  jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(metadata);
  return new ScopeGuard(reflector);
}

const REQ_PROJECTO = { tipo: 'PROJECTOS', param: 'id' };

const req = (
  permissionContext: unknown,
  params: Record<string, string> = { id: 'p1' },
) => ({ permissionContext, params });

describe('ScopeGuard', () => {
  it('não interfere em rotas sem @RequireScope', () => {
    const guard = setup(undefined);
    expect(guard.canActivate(makeCtx(req(undefined)))).toBe(true);
  });

  it('recusa se @RequirePermission não correu antes', () => {
    const guard = setup(REQ_PROJECTO);
    expect(() => guard.canActivate(makeCtx(req(undefined)))).toThrow(
      ForbiddenException,
    );
  });

  it('deixa passar quando o âmbito é a empresa inteira', () => {
    const guard = setup(REQ_PROJECTO);
    const ctx = { ambitoEmpresaInteira: true, ambitoIds: [] };
    expect(guard.canActivate(makeCtx(req(ctx)))).toBe(true);
  });

  it('deixa passar quando o recurso está no âmbito', () => {
    const guard = setup(REQ_PROJECTO);
    const ctx = { ambitoEmpresaInteira: false, ambitoIds: ['p1', 'p2'] };
    expect(guard.canActivate(makeCtx(req(ctx)))).toBe(true);
  });

  // A regra que impede a fuga por enumeração: fora do âmbito responde 404,
  // não 403 — um 403 confirmaria que a obra existe.
  it('responde 404 (não 403) para recurso fora do âmbito', () => {
    const guard = setup(REQ_PROJECTO);
    const ctx = { ambitoEmpresaInteira: false, ambitoIds: ['p2'] };
    expect(() => guard.canActivate(makeCtx(req(ctx)))).toThrow(
      NotFoundException,
    );
  });

  it('responde 404 quando o âmbito está vazio', () => {
    const guard = setup(REQ_PROJECTO);
    const ctx = { ambitoEmpresaInteira: false, ambitoIds: [] };
    expect(() => guard.canActivate(makeCtx(req(ctx)))).toThrow(
      NotFoundException,
    );
  });

  it('falha alto se a rota declara um parâmetro que não existe', () => {
    const guard = setup({ tipo: 'PROJECTOS', param: 'projectoId' });
    const ctx = { ambitoEmpresaInteira: false, ambitoIds: ['p1'] };
    // params tem 'id', não 'projectoId' → erro de programação
    expect(() => guard.canActivate(makeCtx(req(ctx, { id: 'p1' })))).toThrow(
      ForbiddenException,
    );
  });

  it('não confunde ids parcialmente coincidentes', () => {
    const guard = setup(REQ_PROJECTO);
    const ctx = { ambitoEmpresaInteira: false, ambitoIds: ['p10'] };
    expect(() => guard.canActivate(makeCtx(req(ctx, { id: 'p1' })))).toThrow(
      NotFoundException,
    );
  });
});
