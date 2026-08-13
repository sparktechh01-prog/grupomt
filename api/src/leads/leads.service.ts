import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AuditService } from '../audit/audit.service';
import { BlobStorageService } from '../common/blob-storage.service';
import { AuditAction, LeadStatus } from '../generated/prisma/client';
import { CreateLeadDto } from './dto/create-lead.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';
import { UpdateLeadStatusDto } from './dto/update-lead-status.dto';
import { ListLeadsQueryDto } from './dto/list-leads-query.dto';
import { CreateLeadConditionDto } from './dto/create-lead-condition.dto';

/**
 * Valid forward transitions para o pipeline comercial. CANCELLED é sempre
 * alcançável a partir de qualquer estado não-terminal (tratado à parte).
 */
const ALLOWED_TRANSITIONS: Record<LeadStatus, LeadStatus[]> = {
  NEW: ['QUALIFYING', 'CANCELLED'],
  QUALIFYING: ['NEGOTIATION', 'CANCELLED'],
  NEGOTIATION: ['QUALIFYING', 'CONVERTED', 'LOST', 'CANCELLED'],
  CONVERTED: [],
  LOST: [],
  CANCELLED: [],
};

@Injectable()
export class LeadsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly blobStorage: BlobStorageService,
  ) {}

  private async generateCode(): Promise<string> {
    const year = new Date().getFullYear();
    const count = await this.prisma.lead.count({
      where: { createdAt: { gte: new Date(`${year}-01-01T00:00:00.000Z`) } },
    });
    return `PED-${year}-${String(count + 1).padStart(4, '0')}`;
  }

  async create(dto: CreateLeadDto, userId: string) {
    const client = await this.prisma.client.findUnique({
      where: { id: dto.clientId },
    });
    if (!client)
      throw new BadRequestException('O cliente seleccionado não existe.');

    if (dto.ownerId) {
      const owner = await this.prisma.user.findUnique({
        where: { id: dto.ownerId },
      });
      if (!owner)
        throw new BadRequestException(
          'O responsável comercial seleccionado não existe.',
        );
    }

    let futureBriefing: { id: string; convertedLeadId: string | null } | null =
      null;
    if (dto.futureBriefingId) {
      futureBriefing = await this.prisma.futureBriefing.findUnique({
        where: { id: dto.futureBriefingId },
      });
      if (!futureBriefing)
        throw new BadRequestException('Oportunidade futura não encontrada.');
      if (futureBriefing.convertedLeadId)
        throw new BadRequestException(
          'Esta oportunidade já foi convertida num pedido.',
        );
    }

    const code = await this.generateCode();
    const lead = await this.prisma.$transaction(async (tx) => {
      const created = await tx.lead.create({
        data: {
          code,
          clientId: dto.clientId,
          category: dto.category,
          eventName: dto.eventName,
          eventType: dto.eventType,
          briefing: dto.briefing,
          requirements: dto.requirements,
          expectedGuests: dto.expectedGuests,
          venueName: dto.venueName,
          venueAddress: dto.venueAddress,
          latitude: dto.latitude,
          longitude: dto.longitude,
          eventDate: dto.eventDate ? new Date(dto.eventDate) : undefined,
          eventStartDate: dto.eventStartDate
            ? new Date(dto.eventStartDate)
            : undefined,
          eventEndDate: dto.eventEndDate
            ? new Date(dto.eventEndDate)
            : undefined,
          setupDate: dto.setupDate ? new Date(dto.setupDate) : undefined,
          teardownDate: dto.teardownDate
            ? new Date(dto.teardownDate)
            : undefined,
          clientRequestedDate: dto.clientRequestedDate
            ? new Date(dto.clientRequestedDate)
            : undefined,
          companyPlannedDate: dto.companyPlannedDate
            ? new Date(dto.companyPlannedDate)
            : undefined,
          estimatedBudgetMzn: dto.estimatedBudgetMzn,
          requiredCategories: dto.requiredCategories ?? [],
          priority: dto.priority,
          source: dto.source,
          ownerId: dto.ownerId ?? userId,
          notes: dto.notes,
          conditions: dto.conditions?.length
            ? {
                create: dto.conditions.map((c) => ({
                  description: c.description,
                })),
              }
            : undefined,
          requirementItems: dto.requirementItemIds?.length
            ? {
                create: dto.requirementItemIds.map((itemId) => ({ itemId })),
              }
            : undefined,
        },
        include: { conditions: true, requirementItems: true },
      });

      if (futureBriefing) {
        await tx.futureBriefing.update({
          where: { id: futureBriefing.id },
          data: { convertedLeadId: created.id },
        });
      }

      return created;
    });

    await this.audit.log({
      userId,
      entityType: 'Lead',
      entityId: lead.id,
      action: AuditAction.CREATE,
      newValues: dto,
    });
    return lead;
  }

  async findAll(query: ListLeadsQueryDto) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where = {
      ...(query.status && { status: query.status }),
      ...(query.priority && { priority: query.priority }),
      ...(query.category && { category: query.category }),
      ...(query.ownerId && { ownerId: query.ownerId }),
      ...(query.clientId && { clientId: query.clientId }),
      ...(query.search && {
        OR: [
          { code: { contains: query.search, mode: 'insensitive' as const } },
          {
            eventName: { contains: query.search, mode: 'insensitive' as const },
          },
          {
            client: {
              name: { contains: query.search, mode: 'insensitive' as const },
            },
          },
        ],
      }),
    };

    const [data, total] = await Promise.all([
      this.prisma.lead.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          client: {
            select: { id: true, name: true, company: true, email: true },
          },
          owner: { select: { id: true, name: true, email: true } },
          _count: { select: { proposals: true } },
        },
      }),
      this.prisma.lead.count({ where }),
    ]);

    const TERMINAL = new Set(['CONVERTED', 'LOST', 'CANCELLED']);
    data.sort((a, b) => {
      const aT = TERMINAL.has(a.status) ? 1 : 0;
      const bT = TERMINAL.has(b.status) ? 1 : 0;
      return aT - bT;
    });

    return { data, total, page, limit };
  }

  async findOne(id: string) {
    const lead = await this.prisma.lead.findUnique({
      where: { id },
      include: {
        client: true,
        owner: { select: { id: true, name: true, email: true } },
        conditions: true,
        attachments: true,
        requirementItems: { include: { item: true } },
        proposals: {
          orderBy: { version: 'desc' },
          select: {
            id: true,
            code: true,
            version: true,
            status: true,
            createdAt: true,
          },
        },
      },
    });
    if (!lead) throw new NotFoundException(`Pedido '${id}' não encontrado.`);
    return lead;
  }

  async update(id: string, dto: UpdateLeadDto, userId: string) {
    const existing = await this.findOne(id);

    if (existing.status === 'CONVERTED') {
      throw new BadRequestException(
        'Não é possível editar um pedido já convertido em proposta.',
      );
    }

    if (dto.clientId) {
      const client = await this.prisma.client.findUnique({
        where: { id: dto.clientId },
      });
      if (!client)
        throw new BadRequestException('O cliente seleccionado não existe.');
    }

    const { requirementItemIds, ...rest } = dto;
    const updated = await this.prisma.lead.update({
      where: { id },
      data: {
        ...rest,
        eventDate: dto.eventDate ? new Date(dto.eventDate) : undefined,
        eventStartDate: dto.eventStartDate
          ? new Date(dto.eventStartDate)
          : undefined,
        eventEndDate: dto.eventEndDate ? new Date(dto.eventEndDate) : undefined,
        setupDate: dto.setupDate ? new Date(dto.setupDate) : undefined,
        teardownDate: dto.teardownDate ? new Date(dto.teardownDate) : undefined,
        clientRequestedDate: dto.clientRequestedDate
          ? new Date(dto.clientRequestedDate)
          : undefined,
        companyPlannedDate: dto.companyPlannedDate
          ? new Date(dto.companyPlannedDate)
          : undefined,
        requirementItems: requirementItemIds
          ? {
              deleteMany: {},
              create: requirementItemIds.map((itemId) => ({ itemId })),
            }
          : undefined,
      },
    });
    await this.audit.log({
      userId,
      entityType: 'Lead',
      entityId: id,
      action: AuditAction.UPDATE,
      oldValues: existing,
      newValues: dto,
    });
    return updated;
  }

  async updateStatus(id: string, dto: UpdateLeadStatusDto, userId: string) {
    const lead = await this.findOne(id);

    const isCancel = dto.status === 'CANCELLED';
    const allowed = ALLOWED_TRANSITIONS[lead.status] ?? [];
    if (!isCancel && !allowed.includes(dto.status)) {
      throw new BadRequestException(
        `Transição de estado inválida: '${lead.status}' → '${dto.status}'.`,
      );
    }
    if (isCancel && (lead.status === 'CONVERTED' || lead.status === 'LOST')) {
      throw new BadRequestException(
        'Não é possível cancelar um pedido já encerrado.',
      );
    }

    if (dto.status === 'LOST' && !dto.lostReason) {
      throw new BadRequestException(
        'É obrigatório indicar o motivo de perda do pedido.',
      );
    }

    const updated = await this.prisma.lead.update({
      where: { id },
      data: {
        status: dto.status,
        lostReason: dto.status === 'LOST' ? dto.lostReason : undefined,
        convertedAt: dto.status === 'CONVERTED' ? new Date() : undefined,
      },
    });
    await this.audit.log({
      userId,
      entityType: 'Lead',
      entityId: id,
      action: AuditAction.UPDATE,
      oldValues: { status: lead.status },
      newValues: { status: dto.status },
    });
    return updated;
  }

  /** Marca o pedido como CONVERTED — chamado pelo ProposalsService quando uma proposta é aceite. */
  async markConverted(id: string, userId: string) {
    await this.prisma.lead.update({
      where: { id },
      data: { status: 'CONVERTED', convertedAt: new Date() },
    });
    await this.audit.log({
      userId,
      entityType: 'Lead',
      entityId: id,
      action: AuditAction.UPDATE,
      newValues: { status: 'CONVERTED' },
    });
  }

  /** Marca o pedido como LOST quando a última proposta activa é rejeitada — chamado pelo ProposalsService. */
  async markLostIfNoActiveProposals(id: string, userId: string) {
    const activeCount = await this.prisma.proposal.count({
      where: {
        leadId: id,
        status: {
          in: ['NAO_ENVIADA', 'EM_PREPARACAO', 'ENVIADA', 'EM_EXECUCAO'],
        },
      },
    });
    if (activeCount === 0) {
      await this.prisma.lead.update({
        where: { id },
        data: { status: 'LOST' },
      });
      await this.audit.log({
        userId,
        entityType: 'Lead',
        entityId: id,
        action: AuditAction.UPDATE,
        newValues: { status: 'LOST' },
      });
    }
  }

  // ── Condicionantes ─────────────────────────────────────────────────────────

  async addCondition(id: string, dto: CreateLeadConditionDto, userId: string) {
    await this.findOne(id);
    const condition = await this.prisma.leadCondition.create({
      data: { leadId: id, description: dto.description },
    });
    await this.audit.log({
      userId,
      entityType: 'Lead',
      entityId: id,
      action: AuditAction.UPDATE,
      newValues: { conditionAdded: dto.description },
    });
    return condition;
  }

  async resolveCondition(id: string, conditionId: string, userId: string) {
    const condition = await this.prisma.leadCondition.findFirst({
      where: { id: conditionId, leadId: id },
    });
    if (!condition)
      throw new NotFoundException('Condicionante não encontrada.');

    const updated = await this.prisma.leadCondition.update({
      where: { id: conditionId },
      data: { resolved: true, resolvedAt: new Date() },
    });
    await this.audit.log({
      userId,
      entityType: 'Lead',
      entityId: id,
      action: AuditAction.UPDATE,
      newValues: { conditionResolved: conditionId },
    });
    return updated;
  }

  // ── Anexos ──────────────────────────────────────────────────────────────────

  async addAttachment(
    id: string,
    file: Express.Multer.File,
    userId: string,
    displayName?: string,
  ) {
    await this.findOne(id);
    const stored = await this.blobStorage.upload(file, 'leads');
    const attachment = await this.prisma.leadAttachment.create({
      data: {
        leadId: id,
        url: stored.url,
        filename: stored.filename,
        displayName,
        mimeType: stored.mimeType,
      },
    });
    await this.audit.log({
      userId,
      entityType: 'Lead',
      entityId: id,
      action: AuditAction.UPDATE,
      newValues: { attachmentAdded: stored.filename },
    });
    return attachment;
  }

  async removeAttachment(id: string, attachmentId: string, userId: string) {
    await this.prisma.leadAttachment.deleteMany({
      where: { id: attachmentId, leadId: id },
    });
    await this.audit.log({
      userId,
      entityType: 'Lead',
      entityId: id,
      action: AuditAction.DELETE,
      oldValues: { attachmentId },
    });
  }
}
