import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { IncomingHttpHeaders } from 'http';
import { auth } from '../auth/auth.config';
import { PrismaService } from '../prisma.service';
import { AuditService } from '../audit/audit.service';
import { AuditAction, ProposalStatus } from '../generated/prisma/client';
import {
  generateTemporaryPassword,
  incomingToWebHeaders,
} from '../common/generate-temporary-password';
import { UserRole } from '../users/enums/user-role.enum';
import { UserStatus } from '../users/enums/user-status.enum';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';
import { ListClientsQueryDto } from './dto/list-clients-query.dto';
import { CreateCommunicationDto } from './dto/create-communication.dto';
import { CreateFutureBriefingDto } from './dto/create-future-briefing.dto';
import { AddTagDto } from './dto/add-tag.dto';

export type ProvisionPortalAccessResult =
  | { isFirstProject: false }
  | {
      isFirstProject: true;
      name: string;
      email: string;
      temporaryPassword: string;
    };

@Injectable()
export class ClientsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async create(dto: CreateClientDto, userId: string) {
    const existing = await this.prisma.client.findUnique({
      where: { email: dto.email },
    });
    if (existing)
      throw new ConflictException('Já existe um cliente com este email.');

    // Se omitido, infere a partir da presença de "company" (convenção já usada no formulário legado).
    const clientType =
      dto.clientType ?? (dto.company ? 'EMPRESA' : 'PESSOA_SINGULAR');

    if (clientType === 'EMPRESA' && !dto.company) {
      throw new BadRequestException(
        'O nome da empresa é obrigatório para clientes do tipo Empresa.',
      );
    }

    const client = await this.prisma.client.create({
      data: {
        clientType,
        name: dto.name,
        company: dto.company,
        nuit: dto.nuit,
        email: dto.email,
        phone: dto.phone,
        lastContactAt: dto.lastContactAt
          ? new Date(dto.lastContactAt)
          : undefined,
        notes: dto.notes,
      },
    });
    await this.audit.log({
      userId,
      entityType: 'Client',
      entityId: client.id,
      action: AuditAction.CREATE,
      newValues: dto,
    });
    return client;
  }

  async findAll(query: ListClientsQueryDto) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where = {
      ...(query.lowConversionAlert !== undefined && {
        lowConversionAlert: query.lowConversionAlert,
      }),
      ...(query.tag && { tags: { some: { tag: { name: query.tag } } } }),
      ...(query.search && {
        OR: [
          { name: { contains: query.search, mode: 'insensitive' as const } },
          { company: { contains: query.search, mode: 'insensitive' as const } },
          { email: { contains: query.search, mode: 'insensitive' as const } },
        ],
      }),
    };

    const [data, total] = await Promise.all([
      this.prisma.client.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          tags: { include: { tag: true } },
          _count: { select: { leads: true, proposals: true, projects: true } },
        },
      }),
      this.prisma.client.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  async findOne(id: string) {
    const client = await this.prisma.client.findUnique({
      where: { id },
      include: {
        tags: { include: { tag: true } },
        leads: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            code: true,
            eventName: true,
            status: true,
            createdAt: true,
          },
        },
        proposals: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            code: true,
            version: true,
            status: true,
            createdAt: true,
          },
        },
        projects: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            code: true,
            name: true,
            lifecycleStatus: true,
            createdAt: true,
          },
        },
        communications: { orderBy: { occurredAt: 'desc' } },
        futureBriefings: { orderBy: { createdAt: 'desc' } },
        invoices: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!client) throw new NotFoundException(`Cliente '${id}' não encontrado.`);
    return client;
  }

  async update(id: string, dto: UpdateClientDto, userId: string) {
    const existing = await this.findOne(id);

    const updated = await this.prisma.client.update({
      where: { id },
      data: {
        ...dto,
        lastContactAt: dto.lastContactAt
          ? new Date(dto.lastContactAt)
          : undefined,
      },
    });
    await this.audit.log({
      userId,
      entityType: 'Client',
      entityId: id,
      action: AuditAction.UPDATE,
      oldValues: existing,
      newValues: dto,
    });
    return updated;
  }

  async remove(id: string, userId: string) {
    const existing = await this.findOne(id);

    const [leads, proposals, projects] = await Promise.all([
      this.prisma.lead.count({ where: { clientId: id } }),
      this.prisma.proposal.count({ where: { clientId: id } }),
      this.prisma.project.count({ where: { clientId: id } }),
    ]);

    if (leads > 0)
      throw new BadRequestException(
        `Não é possível eliminar este cliente porque tem ${leads} pedido${leads !== 1 ? 's' : ''} associado${leads !== 1 ? 's' : ''}.`,
      );
    if (proposals > 0)
      throw new BadRequestException(
        `Não é possível eliminar este cliente porque tem ${proposals} proposta${proposals !== 1 ? 's' : ''} associada${proposals !== 1 ? 's' : ''}.`,
      );
    if (projects > 0)
      throw new BadRequestException(
        `Não é possível eliminar este cliente porque tem ${projects} projecto${projects !== 1 ? 's' : ''} associado${projects !== 1 ? 's' : ''}.`,
      );

    await this.prisma.client.delete({ where: { id } });
    await this.audit.log({
      userId,
      entityType: 'Client',
      entityId: id,
      action: AuditAction.DELETE,
      oldValues: existing,
    });
  }

  /**
   * Recalcula conversionRatePct e lowConversionAlert do cliente. Chamado pelo
   * ProposalsService sempre que uma proposta é aceite/rejeitada/expira.
   */
  async recomputeConversion(clientId: string) {
    const [total, accepted, settings] = await Promise.all([
      this.prisma.proposal.count({ where: { clientId } }),
      this.prisma.proposal.count({
        where: { clientId, status: ProposalStatus.APROVADA },
      }),
      this.prisma.companySettings.findFirst(),
    ]);

    const threshold = settings?.lowConversionThreshold ?? 3;
    const conversionRatePct = total > 0 ? (accepted / total) * 100 : null;
    const lowConversionAlert = total >= threshold && accepted === 0;

    await this.prisma.client.update({
      where: { id: clientId },
      data: { conversionRatePct, lowConversionAlert },
    });
  }

  // ── Tags (propagam-se de Projecto → Cliente) ──────────────────────────────

  async addTag(clientId: string, dto: AddTagDto, userId: string) {
    await this.findOne(clientId);
    const tag = await this.prisma.tag.upsert({
      where: { name: dto.name },
      create: { name: dto.name },
      update: {},
    });
    const existing = await this.prisma.clientTag.findUnique({
      where: { clientId_tagId: { clientId, tagId: tag.id } },
    });
    if (existing) return existing;

    const clientTag = await this.prisma.clientTag.create({
      data: { clientId, tagId: tag.id },
      include: { tag: true },
    });
    await this.audit.log({
      userId,
      entityType: 'Client',
      entityId: clientId,
      action: AuditAction.UPDATE,
      newValues: { tagAdded: dto.name },
    });
    return clientTag;
  }

  async removeTag(clientId: string, tagId: string, userId: string) {
    await this.findOne(clientId);
    await this.prisma.clientTag.deleteMany({ where: { clientId, tagId } });
    await this.audit.log({
      userId,
      entityType: 'Client',
      entityId: clientId,
      action: AuditAction.DELETE,
      oldValues: { tagId },
    });
  }

  // ── Histórico de Comunicações ─────────────────────────────────────────────

  async createCommunication(
    clientId: string,
    dto: CreateCommunicationDto,
    userId: string,
  ) {
    await this.findOne(clientId);
    return this.prisma.communicationLog.create({
      data: {
        clientId,
        channel: dto.channel,
        summary: dto.summary,
        occurredAt: new Date(dto.occurredAt),
        recordedById: userId,
      },
    });
  }

  async listCommunications(clientId: string) {
    await this.findOne(clientId);
    return this.prisma.communicationLog.findMany({
      where: { clientId },
      orderBy: { occurredAt: 'desc' },
      include: { recordedBy: { select: { id: true, name: true } } },
    });
  }

  // ── Funil de Oportunidades Futuras ────────────────────────────────────────

  async createFutureBriefing(
    clientId: string,
    dto: CreateFutureBriefingDto,
    userId: string,
  ) {
    await this.findOne(clientId);
    const briefing = await this.prisma.futureBriefing.create({
      data: {
        clientId,
        description: dto.description,
        estimatedBudgetMzn: dto.estimatedBudgetMzn,
        temperature: dto.temperature,
      },
    });
    await this.audit.log({
      userId,
      entityType: 'FutureBriefing',
      entityId: briefing.id,
      action: AuditAction.CREATE,
      newValues: dto,
    });
    return briefing;
  }

  async listFutureBriefings(clientId: string) {
    await this.findOne(clientId);
    return this.prisma.futureBriefing.findMany({
      where: { clientId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /** Usado pelo LeadsService quando um Pedido nasce a partir de uma oportunidade futura. */
  async assertFutureBriefingConvertible(id: string) {
    const briefing = await this.prisma.futureBriefing.findUnique({
      where: { id },
    });
    if (!briefing)
      throw new BadRequestException('Oportunidade futura não encontrada.');
    if (briefing.convertedLeadId)
      throw new BadRequestException(
        'Esta oportunidade já foi convertida num pedido.',
      );
    return briefing;
  }

  // ── Portal do Cliente ──────────────────────────────────────────────────────

  /**
   * Provisiona o acesso do cliente ao Portal do Cliente. Chamado pelo
   * ProposalsService quando uma proposta é aceite e convertida em projecto.
   * Se o cliente já tiver conta (userId preenchido), não faz nada.
   */
  async provisionPortalAccess(
    clientId: string,
    reqHeaders: IncomingHttpHeaders,
  ): Promise<ProvisionPortalAccessResult> {
    const client = await this.prisma.client.findUnique({
      where: { id: clientId },
    });
    if (!client)
      throw new NotFoundException(`Cliente '${clientId}' não encontrado.`);

    if (client.userId) {
      return { isFirstProject: false };
    }

    const existingUser = await this.prisma.user.findUnique({
      where: { email: client.email },
    });
    if (existingUser) {
      throw new ConflictException('Já existe um utilizador com este email.');
    }

    const headers = incomingToWebHeaders(reqHeaders);
    const temporaryPassword = generateTemporaryPassword();

    let createdUser: Record<string, unknown>;
    try {
      const result = await auth.api.createUser({
        body: {
          email: client.email,
          name: client.name,
          password: temporaryPassword,
          role: UserRole.CLIENT,
          data: {
            status: UserStatus.ACTIVE,
            mustChangePassword: true,
          },
        },
        headers,
      });
      createdUser = result.user as unknown as Record<string, unknown>;
    } catch (err: unknown) {
      const e = err as {
        status?: number;
        code?: string;
        message?: string;
        body?: { message?: string };
      };
      if (
        e?.status === 409 ||
        e?.code === 'P2002' ||
        e?.body?.message?.toLowerCase().includes('already exists')
      ) {
        throw new ConflictException('Já existe um utilizador com este email.');
      }
      throw new BadRequestException(
        'Erro ao criar conta de acesso ao portal. Tente novamente.',
      );
    }

    await this.prisma.client.update({
      where: { id: clientId },
      data: { userId: createdUser.id as string },
    });

    return {
      isFirstProject: true,
      name: client.name,
      email: client.email,
      temporaryPassword,
    };
  }
}
