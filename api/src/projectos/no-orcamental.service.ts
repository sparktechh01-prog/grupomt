import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ScopedPrismaService } from '../common/scoped-prisma.service';
import { AuditService } from '../audit/audit.service';
import { assertValidPlacement } from './no-orcamental-tree';
import { CreateNoOrcamentalDto } from './dto/create-no-orcamental.dto';
import type { BudgetNodeLevel } from '../generated/prisma/enums';

@Injectable()
export class NoOrcamentalService {
  constructor(
    private readonly scoped: ScopedPrismaService,
    private readonly audit: AuditService,
  ) {}

  async create(
    projectoId: string,
    dto: CreateNoOrcamentalDto,
    actorId: string,
  ) {
    const companyId = this.scoped.companyId;

    const projecto = await this.scoped.client.projecto.findUnique({
      where: { id: projectoId },
    });
    if (!projecto) throw new NotFoundException('Projecto não encontrado.');

    let parentLevel: BudgetNodeLevel | null = null;
    if (dto.parentId) {
      const parent = await this.scoped.client.noOrcamental.findUnique({
        where: { id: dto.parentId },
      });
      if (!parent) throw new NotFoundException('Nó pai não encontrado.');
      if (parent.projectoId !== projectoId) {
        throw new ConflictException(
          'O nó pai indicado pertence a outro projecto.',
        );
      }
      parentLevel = parent.nivel;
    }

    assertValidPlacement({ nivel: dto.nivel, parentLevel });

    // Unicidade ao nível Edifício (parentId nulo) — a constraint da BD não
    // apanha isto, porque Postgres não trata NULL como igual a NULL em
    // UNIQUE (ver comentário em schema.prisma sobre NoOrcamental). Para
    // Especialidade/Capítulo (parentId real), a constraint @@unique já
    // cobre — este check é redundante mas inofensivo aí.
    const irmaoDuplicado = await this.scoped.client.noOrcamental.findFirst({
      where: { projectoId, parentId: dto.parentId ?? null, codigo: dto.codigo },
    });
    if (irmaoDuplicado) {
      throw new ConflictException(
        `Já existe um nó com o código '${dto.codigo}' neste ponto da árvore.`,
      );
    }

    const no = await this.scoped.client.noOrcamental.create({
      data: {
        companyId,
        projectoId,
        parentId: dto.parentId ?? null,
        nivel: dto.nivel,
        codigo: dto.codigo,
        designacao: dto.designacao,
        criadoPor: actorId,
        actualizadoPor: actorId,
      },
    });

    void this.audit.log({
      userId: actorId,
      companyId,
      entityType: 'NoOrcamental',
      entityId: no.id,
      action: 'CREATE',
      newValues: no,
    });

    return no;
  }

  async findAllForProjecto(projectoId: string) {
    return this.scoped.client.noOrcamental.findMany({
      where: { projectoId },
      orderBy: [{ nivel: 'asc' }, { codigo: 'asc' }],
    });
  }

  async findOne(id: string) {
    const no = await this.scoped.client.noOrcamental.findUnique({
      where: { id },
    });
    if (!no) throw new NotFoundException('Nó orçamental não encontrado.');
    return no;
  }
}
