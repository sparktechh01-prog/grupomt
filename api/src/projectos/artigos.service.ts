import { Injectable, NotFoundException } from '@nestjs/common';
import { ScopedPrismaService } from '../common/scoped-prisma.service';
import { AuditService } from '../audit/audit.service';
import { assertArtigoParentIsCapitulo } from './no-orcamental-tree';
import {
  calcularPercentagemExecutada,
  calcularQuantidadePorFacturar,
  calcularValorTotal,
} from './artigo-calculos';
import { CreateArtigoDto } from './dto/create-artigo.dto';
import type { ArtigoMapaQuantidades } from '../generated/prisma/client';

/**
 * Acrescenta os campos calculados que o schema deliberadamente não persiste
 * (percentagem_executada, quantidade_por_facturar — ver comentário em
 * ArtigoMapaQuantidades no schema.prisma). Único sítio que os calcula, para
 * toda a API devolver sempre os mesmos números a partir dos mesmos dados.
 */
export function comCalculados(artigo: ArtigoMapaQuantidades) {
  return {
    ...artigo,
    percentagemExecutada: calcularPercentagemExecutada(
      artigo.quantidadeContratada,
      artigo.quantidadeExecutada,
    ),
    quantidadePorFacturar: calcularQuantidadePorFacturar(
      artigo.quantidadeContratada,
      artigo.quantidadeExecutada,
    ),
  };
}

@Injectable()
export class ArtigosService {
  constructor(
    private readonly scoped: ScopedPrismaService,
    private readonly audit: AuditService,
  ) {}

  async create(capituloId: string, dto: CreateArtigoDto, actorId: string) {
    const companyId = this.scoped.companyId;

    const capitulo = await this.scoped.client.noOrcamental.findUnique({
      where: { id: capituloId },
    });
    if (!capitulo) throw new NotFoundException('Capítulo não encontrado.');
    assertArtigoParentIsCapitulo(capitulo.nivel);

    const valorTotal = calcularValorTotal(
      dto.quantidadeContratada,
      dto.precoUnitario,
    );

    const artigo = await this.scoped.client.artigoMapaQuantidades.create({
      data: {
        companyId,
        projectoId: capitulo.projectoId,
        capituloId,
        codigoArtigo: dto.codigoArtigo,
        descricao: dto.descricao,
        unidade: dto.unidade,
        quantidadeContratada: dto.quantidadeContratada,
        precoUnitario: dto.precoUnitario,
        valorTotal,
        criadoPor: actorId,
        actualizadoPor: actorId,
      },
    });

    void this.audit.log({
      userId: actorId,
      companyId,
      entityType: 'ArtigoMapaQuantidades',
      entityId: artigo.id,
      action: 'CREATE',
      newValues: artigo,
    });

    return comCalculados(artigo);
  }

  async findAllForCapitulo(capituloId: string) {
    const artigos = await this.scoped.client.artigoMapaQuantidades.findMany({
      where: { capituloId },
      orderBy: { codigoArtigo: 'asc' },
    });
    return artigos.map(comCalculados);
  }

  async findOne(id: string) {
    const artigo = await this.scoped.client.artigoMapaQuantidades.findUnique({
      where: { id },
    });
    if (!artigo) throw new NotFoundException('Artigo não encontrado.');
    return comCalculados(artigo);
  }
}
