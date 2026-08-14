jest.mock('../generated/prisma/client', () => ({
  ...jest.requireActual<object>('../generated/prisma/client'),
}));

import { BadRequestException } from '@nestjs/common';
import {
  assertArtigoParentIsCapitulo,
  assertValidPlacement,
} from './no-orcamental-tree';
import { BudgetNodeLevel } from '../generated/prisma/enums';

const L = BudgetNodeLevel;

describe('assertValidPlacement — árvore de decomposição da obra (§5.2)', () => {
  describe('colocações válidas', () => {
    it('Edifício sem pai', () => {
      expect(() =>
        assertValidPlacement({ nivel: L.EDIFICIO, parentLevel: null }),
      ).not.toThrow();
    });

    it('Especialidade filha de Edifício', () => {
      expect(() =>
        assertValidPlacement({
          nivel: L.ESPECIALIDADE,
          parentLevel: L.EDIFICIO,
        }),
      ).not.toThrow();
    });

    it('Capítulo filho de Especialidade', () => {
      expect(() =>
        assertValidPlacement({
          nivel: L.CAPITULO,
          parentLevel: L.ESPECIALIDADE,
        }),
      ).not.toThrow();
    });
  });

  describe('colocações inválidas', () => {
    it('Edifício com pai é rejeitado', () => {
      expect(() =>
        assertValidPlacement({ nivel: L.EDIFICIO, parentLevel: L.EDIFICIO }),
      ).toThrow(BadRequestException);
    });

    it('Especialidade sem pai é rejeitada', () => {
      expect(() =>
        assertValidPlacement({ nivel: L.ESPECIALIDADE, parentLevel: null }),
      ).toThrow(BadRequestException);
    });

    it('Especialidade filha de Especialidade é rejeitada', () => {
      expect(() =>
        assertValidPlacement({
          nivel: L.ESPECIALIDADE,
          parentLevel: L.ESPECIALIDADE,
        }),
      ).toThrow(BadRequestException);
    });

    it('Especialidade filha de Capítulo é rejeitada', () => {
      expect(() =>
        assertValidPlacement({
          nivel: L.ESPECIALIDADE,
          parentLevel: L.CAPITULO,
        }),
      ).toThrow(BadRequestException);
    });

    it('Capítulo sem pai é rejeitado', () => {
      expect(() =>
        assertValidPlacement({ nivel: L.CAPITULO, parentLevel: null }),
      ).toThrow(BadRequestException);
    });

    it('Capítulo filho de Edifício é rejeitado (salta a Especialidade)', () => {
      expect(() =>
        assertValidPlacement({ nivel: L.CAPITULO, parentLevel: L.EDIFICIO }),
      ).toThrow(BadRequestException);
    });

    it('Capítulo filho de Capítulo é rejeitado', () => {
      expect(() =>
        assertValidPlacement({ nivel: L.CAPITULO, parentLevel: L.CAPITULO }),
      ).toThrow(BadRequestException);
    });
  });
});

describe('assertArtigoParentIsCapitulo — folha da árvore (§5.2, A2-03)', () => {
  it('aceita Capítulo', () => {
    expect(() => assertArtigoParentIsCapitulo(L.CAPITULO)).not.toThrow();
  });

  it.each([L.EDIFICIO, L.ESPECIALIDADE])('rejeita %s', (nivel) => {
    expect(() => assertArtigoParentIsCapitulo(nivel)).toThrow(
      BadRequestException,
    );
  });
});
