import { BadRequestException } from '@nestjs/common';
import { BudgetNodeLevel } from '../generated/prisma/enums';

/**
 * Nível do pai exigido por cada nível (§5.2): Edifício é filho directo do
 * Projecto (sem pai); Especialidade tem de ter um Edifício como pai;
 * Capítulo tem de ter uma Especialidade como pai. `null` significa "sem
 * pai" — só válido para Edifício.
 */
const REQUIRED_PARENT_LEVEL: Record<BudgetNodeLevel, BudgetNodeLevel | null> = {
  [BudgetNodeLevel.EDIFICIO]: null,
  [BudgetNodeLevel.ESPECIALIDADE]: BudgetNodeLevel.EDIFICIO,
  [BudgetNodeLevel.CAPITULO]: BudgetNodeLevel.ESPECIALIDADE,
};

export interface NodePlacementInput {
  nivel: BudgetNodeLevel;
  /** Nível do nó pai, ou null se não houver pai (Edifício). */
  parentLevel: BudgetNodeLevel | null;
}

/**
 * Valida que um nó está a ser colocado no lugar certo da árvore (§5.2).
 * Lança se o nível do pai não corresponder ao exigido — nunca deixa a árvore
 * ficar com um Capítulo a filho de um Edifício, por exemplo.
 */
export function assertValidPlacement(input: NodePlacementInput): void {
  const exigido = REQUIRED_PARENT_LEVEL[input.nivel];

  if (exigido === null) {
    if (input.parentLevel !== null) {
      throw new BadRequestException(
        `${input.nivel} não pode ter nó pai — é o nível de topo da árvore, filho directo do projecto.`,
      );
    }
    return;
  }

  if (input.parentLevel !== exigido) {
    throw new BadRequestException(
      `${input.nivel} só pode ser filho de ${exigido}. ${
        input.parentLevel
          ? `O pai indicado é ${input.parentLevel}.`
          : 'Nenhum pai foi indicado.'
      }`,
    );
  }
}

/**
 * Um Artigo (folha da árvore, A2-03) só pode ligar-se a um nó de nível
 * Capítulo — nunca directamente a um Edifício ou Especialidade. O exemplo do
 * próprio documento confirma: artigo 2.2.2.1 sob o capítulo 2.2.
 */
export function assertArtigoParentIsCapitulo(nivel: BudgetNodeLevel): void {
  if (nivel !== BudgetNodeLevel.CAPITULO) {
    throw new BadRequestException(
      `Um artigo só pode ser criado sob um nó de nível ${BudgetNodeLevel.CAPITULO}. O nó indicado é ${nivel}.`,
    );
  }
}
