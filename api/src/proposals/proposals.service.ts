import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { IncomingHttpHeaders } from 'http';
import { PrismaService } from '../prisma.service';
import { AuditService } from '../audit/audit.service';
import { LeadsService } from '../leads/leads.service';
import { ClientsService } from '../clients/clients.service';
import { ProjectsService } from '../projects/projects.service';
import { NotificationsService } from '../notifications/notifications.service';
import { BlobStorageService } from '../common/blob-storage.service';
import { MailerService } from '../mailer/mailer.service';
import {
  AuditAction,
  NotificationType,
  ProposalStatus,
} from '../generated/prisma/client';
import { CreateProposalDto } from './dto/create-proposal.dto';
import { CreateDirectProposalDto } from './dto/create-direct-proposal.dto';
import { UpdateProposalDto } from './dto/update-proposal.dto';
import { UpdateProposalTechnicalDto } from './dto/update-proposal-technical.dto';
import { UpdateProposalFinancialDto } from './dto/update-proposal-financial.dto';
import { ReplaceProposalLinesDto } from './dto/replace-proposal-lines.dto';
import { RejectProposalDto } from './dto/reject-proposal.dto';
import { ListProposalsQueryDto } from './dto/list-proposals-query.dto';
import { ProposalLineDto } from './dto/proposal-line.dto';

interface ProposalTotals {
  subtotalMzn: number;
  totalMzn: number;
  marginPct: number | null;
}

const NON_TERMINAL_LEAD_STATUSES = new Set(['CONVERTED', 'LOST', 'CANCELLED']);
const EDITABLE_STATUSES = new Set<ProposalStatus>([
  'NAO_ENVIADA',
  'EM_PREPARACAO',
]);

@Injectable()
export class ProposalsService {
  private readonly logger = new Logger(ProposalsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly leads: LeadsService,
    private readonly clients: ClientsService,
    private readonly projects: ProjectsService,
    private readonly notifications: NotificationsService,
    private readonly blobStorage: BlobStorageService,
    private readonly mailer: MailerService,
  ) {}

  private async findOwnerContact(
    ownerId: string,
  ): Promise<{ name: string; email: string } | null> {
    const owner = await this.prisma.user.findUnique({
      where: { id: ownerId },
      select: { name: true, email: true },
    });
    return owner ?? null;
  }

  private computeTotals(
    lines: ProposalLineDto[],
    discountPct?: number,
    discountMzn?: number,
    taxPct?: number,
  ): ProposalTotals {
    const subtotalMzn = lines.reduce(
      (sum, l) => sum + l.quantity * l.unitPriceMzn,
      0,
    );
    const totalCostMzn = lines.reduce(
      (sum, l) => sum + l.quantity * l.unitCostMzn,
      0,
    );
    const discount =
      discountMzn ?? (discountPct ? (subtotalMzn * discountPct) / 100 : 0);
    const afterDiscount = Math.max(0, subtotalMzn - discount);
    const tax = taxPct ? (afterDiscount * taxPct) / 100 : 0;
    const totalMzn = afterDiscount + tax;
    const marginPct =
      subtotalMzn > 0
        ? ((subtotalMzn - totalCostMzn) / subtotalMzn) * 100
        : null;
    return { subtotalMzn, totalMzn, marginPct };
  }

  private lineData(lines: ProposalLineDto[]) {
    return lines.map((l, i) => ({
      catalogItemId: l.catalogItemId,
      description: l.description,
      quantity: l.quantity,
      unit: l.unit ?? 'un',
      unitCostMzn: l.unitCostMzn,
      unitPriceMzn: l.unitPriceMzn,
      lineTotalMzn: l.quantity * l.unitPriceMzn,
      marginPct:
        l.unitPriceMzn > 0
          ? ((l.unitPriceMzn - l.unitCostMzn) / l.unitPriceMzn) * 100
          : null,
      sortOrder: l.sortOrder ?? i,
    }));
  }

  private async generateCode(): Promise<string> {
    const year = new Date().getFullYear();
    const count = await this.prisma.proposal.count({
      where: { createdAt: { gte: new Date(`${year}-01-01T00:00:00.000Z`) } },
    });
    return `PRO-${year}-${String(count + 1).padStart(4, '0')}`;
  }

  private buildCreateData(
    dto: CreateProposalDto,
    code: string,
    version: number,
    category: string,
    clientId: string,
    leadId: string | undefined,
    userId: string,
    leadDefaults?: { briefing?: string; requirementItemIds?: string[] },
  ) {
    const lines = dto.financial?.lines ?? [];
    const { subtotalMzn, totalMzn, marginPct } = this.computeTotals(
      lines,
      dto.financial?.discountPct,
      dto.financial?.discountMzn,
      dto.financial?.taxPct,
    );

    return {
      code,
      leadId,
      clientId,
      category: category as never,
      version,
      title: dto.title,
      validUntil: dto.validUntil ? new Date(dto.validUntil) : undefined,
      eventDate: dto.eventDate ? new Date(dto.eventDate) : undefined,
      setupDate: dto.setupDate ? new Date(dto.setupDate) : undefined,
      teardownDate: dto.teardownDate ? new Date(dto.teardownDate) : undefined,
      preparedById: userId,
      // As duas secções são sempre criadas automaticamente, mesmo vazias.
      technical: {
        create: {
          // Herda o briefing do pedido como ponto de partida — sempre editável.
          scopeDescription:
            dto.technical?.scopeDescription ?? leadDefaults?.briefing,
          technicalRequirements: dto.technical?.technicalRequirements,
          equipmentNotes: dto.technical?.equipmentNotes,
          staffNotes: dto.technical?.staffNotes,
          // Requisitos já seleccionados no pedido vêm pré-marcados — continuam editáveis.
          items: leadDefaults?.requirementItemIds?.length
            ? {
                create: leadDefaults.requirementItemIds.map((itemId) => ({
                  itemId,
                  checked: true,
                })),
              }
            : undefined,
        },
      },
      financial: {
        create: {
          discountPct: dto.financial?.discountPct,
          discountMzn: dto.financial?.discountMzn,
          taxPct: dto.financial?.taxPct,
          paymentTermType: dto.financial?.paymentTermType,
          paymentTermsDescription: dto.financial?.paymentTermsDescription,
          depositPct: dto.financial?.depositPct,
          subtotalMzn,
          totalMzn,
          marginPct: marginPct ?? undefined,
          lines: lines.length ? { create: this.lineData(lines) } : undefined,
        },
      },
    };
  }

  async createFromLead(leadId: string, dto: CreateProposalDto, userId: string) {
    const lead = await this.prisma.lead.findUnique({
      where: { id: leadId },
      include: { requirementItems: true },
    });
    if (!lead)
      throw new NotFoundException(`Pedido '${leadId}' não encontrado.`);
    if (NON_TERMINAL_LEAD_STATUSES.has(lead.status)) {
      throw new BadRequestException(
        'Não é possível criar propostas para um pedido já encerrado.',
      );
    }

    const version =
      (await this.prisma.proposal.count({ where: { leadId } })) + 1;
    const code = await this.generateCode();

    const proposal = await this.prisma.proposal.create({
      data: this.buildCreateData(
        dto,
        code,
        version,
        lead.category,
        lead.clientId,
        leadId,
        userId,
        {
          briefing: lead.briefing,
          requirementItemIds: lead.requirementItems.map((r) => r.itemId),
        },
      ),
      include: {
        technical: { include: { items: { include: { item: true } } } },
        financial: { include: { lines: true } },
      },
    });

    await this.audit.log({
      userId,
      entityType: 'Proposal',
      entityId: proposal.id,
      action: AuditAction.CREATE,
      newValues: dto,
    });
    return proposal;
  }

  /** Cria uma proposta directamente, sem Pedido de origem (regra 3.3). */
  async createDirect(dto: CreateDirectProposalDto, userId: string) {
    const client = await this.prisma.client.findUnique({
      where: { id: dto.clientId },
    });
    if (!client)
      throw new BadRequestException('O cliente seleccionado não existe.');

    const code = await this.generateCode();
    const proposal = await this.prisma.proposal.create({
      data: this.buildCreateData(
        dto,
        code,
        1,
        dto.category,
        dto.clientId,
        undefined,
        userId,
      ),
      include: { technical: true, financial: { include: { lines: true } } },
    });

    await this.audit.log({
      userId,
      entityType: 'Proposal',
      entityId: proposal.id,
      action: AuditAction.CREATE,
      newValues: dto,
    });
    return proposal;
  }

  async findAll(query: ListProposalsQueryDto) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where = {
      ...(query.leadId && { leadId: query.leadId }),
      ...(query.clientId && { clientId: query.clientId }),
      ...(query.status && { status: query.status }),
      ...(query.category && { category: query.category }),
    };

    const [data, total] = await Promise.all([
      this.prisma.proposal.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          lead: { select: { id: true, code: true, eventName: true } },
          client: { select: { id: true, name: true, company: true } },
          preparedBy: { select: { id: true, name: true } },
          technical: { select: { status: true } },
          financial: {
            select: {
              status: true,
              totalMzn: true,
              _count: { select: { lines: true } },
            },
          },
        },
      }),
      this.prisma.proposal.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  async findOne(id: string) {
    const proposal = await this.prisma.proposal.findUnique({
      where: { id },
      include: {
        lead: true,
        client: true,
        technical: { include: { items: { include: { item: true } } } },
        financial: { include: { lines: { orderBy: { sortOrder: 'asc' } } } },
        attachments: { orderBy: { createdAt: 'desc' } },
        preparedBy: { select: { id: true, name: true, email: true } },
        approvedBy: { select: { id: true, name: true, email: true } },
        convertedProject: { select: { id: true, code: true, name: true } },
      },
    });
    if (!proposal)
      throw new NotFoundException(`Proposta '${id}' não encontrada.`);
    return proposal;
  }

  async update(id: string, dto: UpdateProposalDto, userId: string) {
    const existing = await this.findOne(id);
    if (!EDITABLE_STATUSES.has(existing.status)) {
      throw new BadRequestException(
        'Só é possível editar propostas em rascunho.',
      );
    }

    const updated = await this.prisma.proposal.update({
      where: { id },
      data: {
        title: dto.title,
        validUntil: dto.validUntil ? new Date(dto.validUntil) : undefined,
        eventDate: dto.eventDate ? new Date(dto.eventDate) : undefined,
        setupDate: dto.setupDate ? new Date(dto.setupDate) : undefined,
        teardownDate: dto.teardownDate ? new Date(dto.teardownDate) : undefined,
      },
    });
    await this.audit.log({
      userId,
      entityType: 'Proposal',
      entityId: id,
      action: AuditAction.UPDATE,
      oldValues: existing,
      newValues: dto,
    });
    return updated;
  }

  async updateTechnical(
    id: string,
    dto: UpdateProposalTechnicalDto,
    userId: string,
  ) {
    const existing = await this.findOne(id);
    if (!EDITABLE_STATUSES.has(existing.status)) {
      throw new BadRequestException(
        'Só é possível editar propostas em rascunho.',
      );
    }

    const { itemIds, ...rest } = dto;
    const updated = await this.prisma.proposalTechnical.update({
      where: { proposalId: id },
      data: {
        ...rest,
        items: itemIds
          ? {
              deleteMany: {},
              create: itemIds.map((itemId) => ({ itemId, checked: true })),
            }
          : undefined,
      },
      include: { items: true },
    });
    await this.audit.log({
      userId,
      entityType: 'Proposal',
      entityId: id,
      action: AuditAction.UPDATE,
      newValues: { technical: dto },
    });
    return updated;
  }

  async updateFinancial(
    id: string,
    dto: UpdateProposalFinancialDto,
    userId: string,
  ) {
    const existing = await this.findOne(id);
    if (!EDITABLE_STATUSES.has(existing.status)) {
      throw new BadRequestException(
        'Só é possível editar propostas em rascunho.',
      );
    }

    const existingLines =
      existing.financial?.lines.map((l) => ({
        catalogItemId: l.catalogItemId ?? undefined,
        description: l.description,
        quantity: Number(l.quantity),
        unit: l.unit,
        unitCostMzn: Number(l.unitCostMzn),
        unitPriceMzn: Number(l.unitPriceMzn),
        sortOrder: l.sortOrder,
      })) ?? [];

    const { subtotalMzn, totalMzn, marginPct } = this.computeTotals(
      existingLines,
      dto.discountPct ??
        (existing.financial
          ? Number(existing.financial.discountPct ?? 0)
          : undefined),
      dto.discountMzn ??
        (existing.financial?.discountMzn
          ? Number(existing.financial.discountMzn)
          : undefined),
      dto.taxPct ??
        (existing.financial
          ? Number(existing.financial.taxPct ?? 0)
          : undefined),
    );

    const updated = await this.prisma.proposalFinancial.update({
      where: { proposalId: id },
      data: {
        ...dto,
        subtotalMzn,
        totalMzn,
        marginPct: marginPct ?? undefined,
      },
    });
    await this.audit.log({
      userId,
      entityType: 'Proposal',
      entityId: id,
      action: AuditAction.UPDATE,
      newValues: { financial: dto },
    });
    return updated;
  }

  async replaceLines(id: string, dto: ReplaceProposalLinesDto, userId: string) {
    const existing = await this.findOne(id);
    if (!EDITABLE_STATUSES.has(existing.status)) {
      throw new BadRequestException(
        'Só é possível editar as linhas de propostas em rascunho.',
      );
    }
    if (!existing.financial)
      throw new NotFoundException('Secção financeira não encontrada.');

    const { subtotalMzn, totalMzn, marginPct } = this.computeTotals(
      dto.lines,
      existing.financial.discountPct
        ? Number(existing.financial.discountPct)
        : undefined,
      existing.financial.discountMzn
        ? Number(existing.financial.discountMzn)
        : undefined,
      existing.financial.taxPct ? Number(existing.financial.taxPct) : undefined,
    );

    const financialId = existing.financial.id;
    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.proposalLine.deleteMany({ where: { financialId } });
      return tx.proposalFinancial.update({
        where: { id: financialId },
        data: {
          subtotalMzn,
          totalMzn,
          marginPct: marginPct ?? undefined,
          lines: { create: this.lineData(dto.lines) },
        },
        include: { lines: true },
      });
    });

    await this.audit.log({
      userId,
      entityType: 'Proposal',
      entityId: id,
      action: AuditAction.UPDATE,
      newValues: { lines: dto.lines },
    });
    return updated;
  }

  async send(id: string, userId: string) {
    const proposal = await this.findOne(id);
    if (!EDITABLE_STATUSES.has(proposal.status)) {
      throw new BadRequestException(
        'Só é possível enviar propostas não enviadas ou em preparação.',
      );
    }

    const updated = await this.prisma.proposal.update({
      where: { id },
      data: { status: ProposalStatus.ENVIADA, sentAt: new Date() },
    });

    if (proposal.lead?.ownerId) {
      await this.notifications.enqueue({
        userId: proposal.lead.ownerId,
        title: 'Proposta enviada',
        message: `A proposta ${proposal.code} para "${proposal.lead.eventName}" foi enviada ao cliente.`,
        type: NotificationType.PROPOSAL_SENT,
      });
    }

    await this.audit.log({
      userId,
      entityType: 'Proposal',
      entityId: id,
      action: AuditAction.UPDATE,
      newValues: { status: 'ENVIADA' },
    });
    return updated;
  }

  async accept(id: string, userId: string, reqHeaders: IncomingHttpHeaders) {
    const proposal = await this.findOne(id);
    if (proposal.status !== 'ENVIADA') {
      throw new BadRequestException(
        'Só é possível aprovar propostas enviadas.',
      );
    }
    if (!proposal.financial)
      throw new BadRequestException('A proposta não tem secção financeira.');

    const lead = proposal.lead;
    const projectCode = await this.generateProjectCode();
    const estimatedCostMzn = proposal.financial.lines.reduce(
      (sum, l) => sum + Number(l.quantity) * Number(l.unitCostMzn),
      0,
    );

    const result = await this.prisma.$transaction(async (tx) => {
      const project = await tx.project.create({
        data: {
          code: projectCode,
          name: lead?.eventName ?? proposal.title,
          clientId: proposal.clientId,
          category: proposal.category,
          location: lead?.venueAddress ?? lead?.venueName,
          latitude: lead?.latitude,
          longitude: lead?.longitude,
          eventStartDate:
            proposal.eventDate ?? lead?.eventStartDate ?? lead?.eventDate,
          eventEndDate: lead?.eventEndDate ?? undefined,
          setupStartDate: proposal.setupDate ?? lead?.setupDate,
          teardownStartDate: proposal.teardownDate ?? lead?.teardownDate,
          description: proposal.technical?.scopeDescription ?? lead?.briefing,
          totalValueMzn: proposal.financial!.totalMzn,
          receivableMzn: proposal.financial!.totalMzn,
          estimatedCostMzn,
        },
      });

      const updatedProposal = await tx.proposal.update({
        where: { id },
        data: {
          status: ProposalStatus.APROVADA,
          isLocked: true,
          respondedAt: new Date(),
          approvedById: userId,
          convertedProjectId: project.id,
        },
      });

      return { project, proposal: updatedProposal };
    });

    if (proposal.leadId) {
      await this.leads.markConverted(proposal.leadId, userId);
    }
    await this.clients.recomputeConversion(proposal.clientId);

    void this.mailer
      .send('contract-celebration', proposal.client.email, {
        clientName: proposal.client.name,
        projectName: result.project.name,
        projectCode: result.project.code,
        portalUrl: `${process.env.WEB_ORIGIN}/portal/dashboard`,
      })
      .catch(() => undefined);

    // O provisionamento de acesso ao portal nunca deve impedir a conversão da
    // proposta em projecto nem o email de celebração acima — se falhar (ex.
    // já existe um utilizador com o mesmo email), fica registado e a conta
    // pode ser provisionada manualmente depois.
    let portalAccess: Awaited<
      ReturnType<typeof this.clients.provisionPortalAccess>
    >;
    try {
      portalAccess = await this.clients.provisionPortalAccess(
        proposal.clientId,
        reqHeaders,
      );
    } catch (err) {
      this.logger.error(
        `Falha ao provisionar acesso ao portal para o cliente ${proposal.clientId}:`,
        err,
      );
      portalAccess = { isFirstProject: false };
    }

    if (portalAccess.isFirstProject) {
      const loginUrl = `${process.env.WEB_ORIGIN}/portal/login?email=${encodeURIComponent(portalAccess.email)}`;
      void this.mailer
        .send('client-welcome', portalAccess.email, {
          name: portalAccess.name,
          email: portalAccess.email,
          loginUrl,
        })
        .catch(() => undefined);
      void this.mailer
        .send('initial-password', portalAccess.email, {
          name: portalAccess.name,
          email: portalAccess.email,
          temporaryPassword: portalAccess.temporaryPassword,
          loginUrl,
        })
        .catch(() => undefined);
    }

    if (lead?.ownerId) {
      await this.notifications.enqueue({
        userId: lead.ownerId,
        title: 'Proposta aceite',
        message: `A proposta ${proposal.code} foi aceite e o projecto ${result.project.code} foi criado.`,
        type: NotificationType.PROPOSAL_ACCEPTED,
      });

      const owner = await this.findOwnerContact(lead.ownerId);
      if (owner) {
        void this.mailer
          .send('proposal-accepted-internal', owner.email, {
            ownerName: owner.name,
            proposalCode: proposal.code,
            proposalTitle: proposal.title,
            clientName: proposal.client.name,
            totalMzn: Number(proposal.financial.totalMzn),
            projectCode: result.project.code,
            projectUrl: `${process.env.WEB_ORIGIN}/projects/${result.project.id}`,
          })
          .catch(() => undefined);
      }
    }

    await this.audit.log({
      userId,
      entityType: 'Proposal',
      entityId: id,
      action: AuditAction.UPDATE,
      newValues: { status: 'APROVADA', convertedProjectId: result.project.id },
    });
    return result;
  }

  /** Marca a proposta aprovada como estando em execução no projecto. */
  async markExecuting(id: string, userId: string) {
    const proposal = await this.findOne(id);
    if (proposal.status !== 'APROVADA') {
      throw new BadRequestException(
        'Só é possível marcar como "Em Execução" propostas aprovadas.',
      );
    }
    const updated = await this.prisma.proposal.update({
      where: { id },
      data: { status: ProposalStatus.EM_EXECUCAO },
    });

    if (proposal.convertedProjectId) {
      await this.projects.updateStatus(
        proposal.convertedProjectId,
        {
          value: 'IN_PROGRESS',
          note: `Proposta ${proposal.code} marcada como Em Execução.`,
        },
        userId,
      );
    }

    await this.audit.log({
      userId,
      entityType: 'Proposal',
      entityId: id,
      action: AuditAction.UPDATE,
      newValues: { status: 'EM_EXECUCAO' },
    });
    return updated;
  }

  /** Reverte uma proposta enviada — exige um motivo pré-configurado (checklist). */
  async reject(id: string, dto: RejectProposalDto, userId: string) {
    const proposal = await this.findOne(id);
    if (proposal.status !== 'ENVIADA') {
      throw new BadRequestException(
        'Só é possível reverter propostas enviadas.',
      );
    }

    const rejectionReasonItem = await this.prisma.settingListItem.findFirst({
      where: { id: dto.rejectionReasonItemId, category: 'REJECTION_REASON' },
    });
    if (!rejectionReasonItem)
      throw new BadRequestException('Motivo de recusa inválido.');

    const updated = await this.prisma.proposal.update({
      where: { id },
      data: {
        status: ProposalStatus.REVERTIDA,
        respondedAt: new Date(),
        rejectionReasonItemId: dto.rejectionReasonItemId,
        rejectionReason: dto.rejectionReason,
      },
    });

    if (proposal.leadId) {
      await this.leads.markLostIfNoActiveProposals(proposal.leadId, userId);
    }
    await this.clients.recomputeConversion(proposal.clientId);

    if (proposal.lead?.ownerId) {
      await this.notifications.enqueue({
        userId: proposal.lead.ownerId,
        title: 'Proposta rejeitada',
        message: `A proposta ${proposal.code} foi revertida: ${rejectionReasonItem.label}`,
        type: NotificationType.PROPOSAL_REJECTED,
      });

      const owner = await this.findOwnerContact(proposal.lead.ownerId);
      if (owner) {
        void this.mailer
          .send('proposal-rejected-internal', owner.email, {
            ownerName: owner.name,
            proposalCode: proposal.code,
            proposalTitle: proposal.title,
            clientName: proposal.client.name,
            rejectionReason: rejectionReasonItem.label,
            proposalUrl: `${process.env.WEB_ORIGIN}/proposals/${proposal.id}`,
          })
          .catch(() => undefined);
      }
    }

    await this.audit.log({
      userId,
      entityType: 'Proposal',
      entityId: id,
      action: AuditAction.UPDATE,
      newValues: {
        status: 'REVERTIDA',
        rejectionReasonItemId: dto.rejectionReasonItemId,
      },
    });
    return updated;
  }

  private async generateProjectCode(): Promise<string> {
    const year = new Date().getFullYear();
    const count = await this.prisma.project.count({
      where: { createdAt: { gte: new Date(`${year}-01-01T00:00:00.000Z`) } },
    });
    return `PRJ-${year}-${String(count + 1).padStart(4, '0')}`;
  }

  // ── Documentos ──────────────────────────────────────────────────────────────

  async addAttachment(
    id: string,
    file: Express.Multer.File,
    userId: string,
    displayName?: string,
  ) {
    const existing = await this.findOne(id);
    if (existing.isLocked) {
      throw new BadRequestException(
        'Não é possível anexar documentos a uma proposta aprovada.',
      );
    }
    const stored = await this.blobStorage.upload(file, 'proposals');
    const attachment = await this.prisma.proposalAttachment.create({
      data: {
        proposalId: id,
        url: stored.url,
        filename: stored.filename,
        displayName,
        mimeType: stored.mimeType,
      },
    });
    await this.audit.log({
      userId,
      entityType: 'Proposal',
      entityId: id,
      action: AuditAction.UPDATE,
      newValues: { attachmentAdded: stored.filename },
    });
    return attachment;
  }

  async removeAttachment(id: string, attachmentId: string, userId: string) {
    const existing = await this.findOne(id);
    if (existing.isLocked) {
      throw new BadRequestException(
        'Não é possível remover documentos de uma proposta aprovada.',
      );
    }
    await this.prisma.proposalAttachment.deleteMany({
      where: { id: attachmentId, proposalId: id },
    });
    await this.audit.log({
      userId,
      entityType: 'Proposal',
      entityId: id,
      action: AuditAction.DELETE,
      oldValues: { attachmentId },
    });
  }
}
