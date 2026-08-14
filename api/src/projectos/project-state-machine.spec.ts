jest.mock('../generated/prisma/client', () => ({
  ...jest.requireActual<object>('../generated/prisma/client'),
}));

import { BadRequestException } from '@nestjs/common';
import {
  assertValidTransition,
  calcularDataConclusaoPrevista,
} from './project-state-machine';
import { ProjectStatus } from '../generated/prisma/enums';

const S = ProjectStatus;

describe('assertValidTransition — máquina de estados §5.3', () => {
  describe('transições permitidas', () => {
    it.each([
      [S.PLANEAMENTO, S.ACTIVO],
      [S.ACTIVO, S.SUSPENSO],
      [S.ACTIVO, S.CONCLUIDO],
      [S.SUSPENSO, S.ACTIVO],
      [S.CONCLUIDO, S.EM_GARANTIA],
      [S.EM_GARANTIA, S.ENCERRADO],
    ])('%s → %s não lança', (from, to) => {
      expect(() =>
        assertValidTransition({
          from,
          to,
          dataConsignacao: new Date(),
          justificativa: 'motivo',
        }),
      ).not.toThrow();
    });
  });

  describe('transições proibidas', () => {
    it.each([
      [S.PLANEAMENTO, S.SUSPENSO],
      [S.PLANEAMENTO, S.CONCLUIDO],
      [S.PLANEAMENTO, S.EM_GARANTIA],
      [S.PLANEAMENTO, S.ENCERRADO],
      [S.ACTIVO, S.PLANEAMENTO],
      [S.ACTIVO, S.EM_GARANTIA],
      [S.ACTIVO, S.ENCERRADO],
      [S.SUSPENSO, S.CONCLUIDO],
      [S.SUSPENSO, S.PLANEAMENTO],
      [S.SUSPENSO, S.EM_GARANTIA],
      [S.CONCLUIDO, S.ACTIVO],
      [S.CONCLUIDO, S.SUSPENSO],
      [S.CONCLUIDO, S.ENCERRADO],
      [S.EM_GARANTIA, S.ACTIVO],
      [S.EM_GARANTIA, S.CONCLUIDO],
      [S.ENCERRADO, S.ACTIVO],
      [S.ENCERRADO, S.PLANEAMENTO],
    ])('%s → %s lança BadRequestException', (from, to) => {
      expect(() =>
        assertValidTransition({
          from,
          to,
          dataConsignacao: new Date(),
          justificativa: 'motivo',
        }),
      ).toThrow(BadRequestException);
    });

    // Encerrado é terminal — nenhuma transição de saída.
    it('Encerrado não tem nenhuma transição de saída', () => {
      for (const to of Object.values(S)) {
        if (to === S.ENCERRADO) continue;
        expect(() => assertValidTransition({ from: S.ENCERRADO, to })).toThrow(
          BadRequestException,
        );
      }
    });
  });

  it('rejeita transição para o mesmo estado', () => {
    expect(() =>
      assertValidTransition({ from: S.ACTIVO, to: S.ACTIVO }),
    ).toThrow(BadRequestException);
  });

  describe('pré-condições específicas', () => {
    it('Planeamento → Activo exige dataConsignacao', () => {
      expect(() =>
        assertValidTransition({
          from: S.PLANEAMENTO,
          to: S.ACTIVO,
          dataConsignacao: null,
        }),
      ).toThrow(/consignação/);
    });

    it('Suspenso → Activo exige justificativa', () => {
      expect(() =>
        assertValidTransition({ from: S.SUSPENSO, to: S.ACTIVO }),
      ).toThrow(/justificação/);
    });

    it('Suspenso → Activo rejeita justificativa em branco', () => {
      expect(() =>
        assertValidTransition({
          from: S.SUSPENSO,
          to: S.ACTIVO,
          justificativa: '   ',
        }),
      ).toThrow(/justificação/);
    });

    it('Activo → Suspenso não exige justificativa (não é pedida em §5.3)', () => {
      expect(() =>
        assertValidTransition({ from: S.ACTIVO, to: S.SUSPENSO }),
      ).not.toThrow();
    });
  });
});

describe('calcularDataConclusaoPrevista', () => {
  it('soma prazoDias em dias de calendário', () => {
    const inicio = new Date('2026-01-01T00:00:00.000Z');
    const fim = calcularDataConclusaoPrevista(inicio, 90);
    expect(fim.toISOString().slice(0, 10)).toBe('2026-03-31');
  });

  it('atravessa mudança de ano correctamente', () => {
    const inicio = new Date('2026-12-01T00:00:00.000Z');
    const fim = calcularDataConclusaoPrevista(inicio, 60);
    expect(fim.toISOString().slice(0, 10)).toBe('2027-01-30');
  });
});
