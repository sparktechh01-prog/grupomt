jest.mock('../generated/prisma/client', () => ({
  ...jest.requireActual<object>('../generated/prisma/client'),
  PrismaClient: jest.fn(),
}));

import { formatProjectCode, nextSequenceNumber } from './sequence';
import type { PrismaService } from '../prisma.service';

/**
 * A atomicidade real (concorrência, ON CONFLICT) foi verificada manualmente
 * contra Postgres local — não é testável com mocks, e o CI não tem serviço
 * de base de dados (ver PR desta fatia). Este teste cobre o que É unitário:
 * os parâmetros passados e o valor devolvido.
 */
describe('nextSequenceNumber', () => {
  it('devolve o value da primeira linha', async () => {
    const queryRaw = jest.fn().mockResolvedValue([{ value: 7 }]);
    const prisma = { $queryRaw: queryRaw };

    const n = await nextSequenceNumber(
      prisma as unknown as PrismaService,
      'c1',
      'PROJ',
    );

    expect(n).toBe(7);
    expect(queryRaw).toHaveBeenCalledTimes(1);
  });
});

describe('formatProjectCode', () => {
  it.each([
    [1, 'Proj-001'],
    [6, 'Proj-006'],
    [42, 'Proj-042'],
    [999, 'Proj-999'],
    [1000, 'Proj-1000'],
  ])('%i -> %s', (n, expected) => {
    expect(formatProjectCode(n)).toBe(expected);
  });
});
