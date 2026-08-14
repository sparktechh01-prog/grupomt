import { BadRequestException } from '@nestjs/common';
import { ProjectStatus } from '../generated/prisma/enums';

/**
 * Transições permitidas (Mapa Funcional §5.3). §5.1 fala em "5 estados" na
 * frase introdutória, mas a tabela de §5.3 lista Em garantia -> Encerrado
 * como transição válida — Encerrado não está nos 5 nomeados. Tratada a
 * tabela (mais detalhada) como autoritativa: 6 estados reais.
 *
 * Concluído -> Em garantia é descrita como "automática" no documento. Sem um
 * evento real (recepção provisória) a modelar ainda, fica como uma transição
 * explicitamente permitida em vez de um job agendado — construir
 * agendamento agora, sem o evento que o dispara, seria infra-estrutura
 * especulativa.
 */
const ALLOWED_TRANSITIONS: Record<ProjectStatus, ProjectStatus[]> = {
  [ProjectStatus.PLANEAMENTO]: [ProjectStatus.ACTIVO],
  [ProjectStatus.ACTIVO]: [ProjectStatus.SUSPENSO, ProjectStatus.CONCLUIDO],
  [ProjectStatus.SUSPENSO]: [ProjectStatus.ACTIVO],
  [ProjectStatus.CONCLUIDO]: [ProjectStatus.EM_GARANTIA],
  [ProjectStatus.EM_GARANTIA]: [ProjectStatus.ENCERRADO],
  [ProjectStatus.ENCERRADO]: [],
};

export interface TransitionInput {
  from: ProjectStatus;
  to: ProjectStatus;
  /** Obrigatória em Suspenso -> Activo ("mediante justificação registada"). */
  justificativa?: string;
  /** Presente quando a transição é Planeamento -> Activo. */
  dataConsignacao?: Date | null;
}

/**
 * Valida uma transição de estado do projecto. Lança se não for permitida ou
 * se faltar uma pré-condição exigida pela transição específica — nunca
 * silenciosamente ignora uma regra.
 */
export function assertValidTransition(input: TransitionInput): void {
  const { from, to } = input;

  if (from === to) {
    throw new BadRequestException(`O projecto já está no estado ${from}.`);
  }

  const permitidos = ALLOWED_TRANSITIONS[from];
  if (!permitidos.includes(to)) {
    throw new BadRequestException(
      `Transição ${from} → ${to} não é permitida. A partir de ${from} só é possível ir para: ${
        permitidos.length ? permitidos.join(', ') : 'nenhum estado — é terminal'
      }.`,
    );
  }

  if (from === ProjectStatus.PLANEAMENTO && to === ProjectStatus.ACTIVO) {
    if (!input.dataConsignacao) {
      throw new BadRequestException(
        'Transição para Activo exige o registo da data de consignação.',
      );
    }
  }

  if (from === ProjectStatus.SUSPENSO && to === ProjectStatus.ACTIVO) {
    if (!input.justificativa?.trim()) {
      throw new BadRequestException(
        'Retomar um projecto suspenso exige justificação registada.',
      );
    }
  }
}

/** `dataConsignacao + prazoDias` (dias de calendário, §5.1). */
export function calcularDataConclusaoPrevista(
  dataConsignacao: Date,
  prazoDias: number,
): Date {
  const d = new Date(dataConsignacao);
  d.setDate(d.getDate() + prazoDias);
  return d;
}
