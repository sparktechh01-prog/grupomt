// better-auth ships ESM-only builds Jest's CJS runner can't require()
// directly (mesmo padrão de app.e2e-spec.ts e users.service.spec.ts). O
// filtro só usa `instanceof APIError`, por isso um construtor mínimo chega.
jest.mock(
  'better-auth/api',
  () => ({
    APIError: class APIError extends Error {
      statusCode?: number;
      body?: { message?: string };
    },
  }),
  { virtual: true },
);

import type { ArgumentsHost } from '@nestjs/common';
import { AllExceptionsFilter } from './http-exception.filter';
import { ForbiddenDomainException } from '../domain-exception';
import { ErrorCode } from '../error-codes';

function makeHost(headers: Record<string, string> = {}) {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const response = { status };
  const request = { method: 'GET', url: '/api/v1/x', headers };

  const host = {
    switchToHttp: () => ({
      getResponse: () => response,
      getRequest: () => request,
    }),
  } as unknown as ArgumentsHost;

  return { host, status, json };
}

describe('AllExceptionsFilter — códigos de erro (§3.6)', () => {
  it('propaga code e details de um ForbiddenDomainException', () => {
    const filter = new AllExceptionsFilter();
    const { host, status, json } = makeHost();

    filter.catch(
      new ForbiddenDomainException(ErrorCode.PERMISSION_DENIED, 'Sem acesso.', {
        module: 'REQUISICOES',
        level: 'A',
      }),
      host,
    );

    expect(status).toHaveBeenCalledWith(403);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        code: ErrorCode.PERMISSION_DENIED,
        message: 'Sem acesso.',
        details: { module: 'REQUISICOES', level: 'A' },
      }),
    );
  });

  it('não inclui code/details quando a excepção não é de domínio', () => {
    const filter = new AllExceptionsFilter();
    const { host, json } = makeHost();

    filter.catch(new Error('falha qualquer'), host);

    const [[body]] = json.mock.calls as [[Record<string, unknown>]];
    expect(body.code).toBeUndefined();
    expect(body.details).toBeUndefined();
  });

  it('inclui requestId quando o cabeçalho está presente', () => {
    const filter = new AllExceptionsFilter();
    const { host, json } = makeHost({ 'x-request-id': 'req-123' });

    filter.catch(
      new ForbiddenDomainException(ErrorCode.SCOPE_NOT_RESOLVED, 'x'),
      host,
    );

    const [[body]] = json.mock.calls as [[Record<string, unknown>]];
    expect(body.requestId).toBe('req-123');
  });
});
