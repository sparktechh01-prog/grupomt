import { Injectable, NotFoundException } from '@nestjs/common';
import { ScopedPrismaService } from '../common/scoped-prisma.service';
import { PrismaService } from '../prisma.service';
import { AuditService } from '../audit/audit.service';
import { formatProjectCode, nextSequenceNumber } from '../common/sequence';
import {
  assertValidTransition,
  calcularDataConclusaoPrevista,
} from './project-state-machine';
import {
  CreateProjectoDto,
  TransitionProjectoDto,
} from './dto/create-projecto.dto';
import { ProjectStatus } from '../generated/prisma/enums';

@Injectable()
export class ProjectosService {
  constructor(
    private readonly scoped: ScopedPrismaService,
    // O código sequencial usa $queryRaw fora do cliente estendido — a
    // extensão do ScopedPrismaService cobre $allOperations do query engine,
    // não SQL em bruto, por isso a geração de código usa o PrismaService
    // directamente (não escreve nada por si só, só lê/incrementa o contador).
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async create(dto: CreateProjectoDto, actorId: string) {
    const companyId = this.scoped.companyId;
    const n = await nextSequenceNumber(this.prisma, companyId, 'PROJ');
    const codigo = formatProjectCode(n);

    const projecto = await this.scoped.client.projecto.create({
      data: {
        // companyId explícito para satisfazer o tipo gerado pelo Prisma — o
        // ScopedPrismaService injecta-o em runtime, mas $extends não muda os
        // tipos dos métodos, só o comportamento. Fornecê-lo aqui, igual ao
        // da sessão, é seguro (ver scoped-prisma.service.spec.ts: "aceita
        // companyId redundante se for o da própria sessão").
        companyId,
        codigo,
        designacao: dto.designacao,
        donoObra: dto.donoObra,
        financiador: dto.financiador,
        fiscalizacao: dto.fiscalizacao,
        tipo: dto.tipo,
        localizacao: dto.localizacao,
        latitude: dto.latitude,
        longitude: dto.longitude,
        valorContratado: dto.valorContratado,
        percentagemAdiantamento: dto.percentagemAdiantamento,
        percentagemContingencias: dto.percentagemContingencias,
        ...(dto.taxaIva !== undefined && { taxaIva: dto.taxaIva }),
        prazoDias: dto.prazoDias,
        gestorProjectoId: dto.gestorProjectoId,
        periodoGarantiaMeses: dto.periodoGarantiaMeses,
        estado: ProjectStatus.PLANEAMENTO,
        criadoPor: actorId,
        actualizadoPor: actorId,
      },
    });

    void this.audit.log({
      userId: actorId,
      companyId,
      entityType: 'Projecto',
      entityId: projecto.id,
      action: 'CREATE',
      newValues: projecto,
    });

    return projecto;
  }

  async findAll() {
    return this.scoped.client.projecto.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const projecto = await this.scoped.client.projecto.findUnique({
      where: { id },
    });
    if (!projecto) throw new NotFoundException('Projecto não encontrado.');
    return projecto;
  }

  /**
   * Transição de estado (§5.3). Único ponto de escrita de `estado` — nenhum
   * outro método deste serviço muda o campo, para a máquina de estados nunca
   * ser contornada.
   */
  async transition(id: string, dto: TransitionProjectoDto, actorId: string) {
    const companyId = this.scoped.companyId;
    const projecto = await this.findOne(id);

    const dataConsignacao = dto.dataConsignacao
      ? new Date(dto.dataConsignacao)
      : projecto.dataConsignacao;

    assertValidTransition({
      from: projecto.estado,
      to: dto.estado,
      dataConsignacao,
      justificativa: dto.justificativa,
    });

    const data: Record<string, unknown> = {
      estado: dto.estado,
      actualizadoPor: actorId,
    };

    // Planeamento -> Activo: regista a consignação e calcula o prazo.
    if (
      projecto.estado === ProjectStatus.PLANEAMENTO &&
      dto.estado === ProjectStatus.ACTIVO &&
      dataConsignacao
    ) {
      data.dataConsignacao = dataConsignacao;
      data.dataConclusaoPrevista = calcularDataConclusaoPrevista(
        dataConsignacao,
        projecto.prazoDias,
      );
    }

    const atualizado = await this.scoped.client.projecto.update({
      where: { id },
      data,
    });

    void this.audit.logStateTransition({
      actorId,
      companyId,
      entityType: 'Projecto',
      entityId: id,
      field: 'estado',
      from: projecto.estado,
      to: dto.estado,
      ...(dto.justificativa && {
        context: { justificativa: dto.justificativa },
      }),
    });

    return atualizado;
  }
}
