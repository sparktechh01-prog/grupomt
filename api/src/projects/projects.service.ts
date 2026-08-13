import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AuditService } from '../audit/audit.service';
import { ClientsService } from '../clients/clients.service';
import { BlobStorageService } from '../common/blob-storage.service';
import {
  AuditAction,
  ProjectLifecycleStatus,
} from '../generated/prisma/client';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { UpdateProjectStatusDto } from './dto/update-project-status.dto';
import { UpdateProjectProgressDto } from './dto/update-project-progress.dto';
import { AddProjectTagDto } from './dto/add-project-tag.dto';
import { CreateClientPaymentDto } from './dto/create-client-payment.dto';

export const PROJECT_MANAGER_ROLE_LABEL = 'Gestor de Projecto';
export const PROJECT_TEAM_ROLE_OPTIONS = [
  PROJECT_MANAGER_ROLE_LABEL,
  'Gestor Financeiro',
  'Gestor Operacional',
  'Consultor',
  'Membro da Equipa',
] as const;

const DATE_FIELDS = [
  'setupStartDate',
  'setupEndDate',
  'eventStartDate',
  'eventEndDate',
  'teardownStartDate',
  'teardownEndDate',
] as const;

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly clients: ClientsService,
    private readonly blobStorage: BlobStorageService,
  ) {}

  async create(dto: CreateProjectDto, userId: string) {
    const existing = await this.prisma.project.findUnique({
      where: { code: dto.code },
    });
    if (existing)
      throw new ConflictException(
        `Já existe um projecto com o código '${dto.code}'.`,
      );

    const supervisorId = dto.supervisorId?.trim() || undefined;
    if (supervisorId) {
      const supervisor = await this.prisma.user.findUnique({
        where: { id: supervisorId },
      });
      if (!supervisor)
        throw new BadRequestException('O supervisor seleccionado não existe.');
    }
    if (dto.clientId) {
      const client = await this.prisma.client.findUnique({
        where: { id: dto.clientId },
      });
      if (!client)
        throw new BadRequestException('O cliente seleccionado não existe.');
    }

    const rest = { ...dto };
    delete rest.supervisorId;
    const project = await this.prisma.project.create({
      data: {
        ...rest,
        supervisorId,
        ...this.parseDates(dto),
        receivableMzn: dto.totalValueMzn ?? undefined,
      },
    });
    await this.audit.log({
      userId,
      entityType: 'Project',
      entityId: project.id,
      action: AuditAction.CREATE,
      newValues: dto,
    });
    return project;
  }

  private parseDates(
    dto: Partial<Record<(typeof DATE_FIELDS)[number], string | undefined>>,
  ) {
    const parsed: Record<string, Date> = {};
    for (const field of DATE_FIELDS) {
      const value = dto[field];
      if (value) parsed[field] = new Date(value);
    }
    return parsed;
  }

  async findAll(params: {
    lifecycleStatus?: ProjectLifecycleStatus;
    category?: string;
    supervisorId?: string;
    clientId?: string;
    projectIds?: string[];
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const page = params.page ?? 1;
    const limit = Math.min(params.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where = {
      ...(params.projectIds?.length && { id: { in: params.projectIds } }),
      ...(params.lifecycleStatus && {
        lifecycleStatus: params.lifecycleStatus,
      }),
      ...(params.category && { category: params.category }),
      ...(params.supervisorId && { supervisorId: params.supervisorId }),
      ...(params.clientId && { clientId: params.clientId }),
      ...(params.search && {
        OR: [
          { name: { contains: params.search, mode: 'insensitive' as const } },
          { code: { contains: params.search, mode: 'insensitive' as const } },
          {
            client: {
              name: { contains: params.search, mode: 'insensitive' as const },
            },
          },
        ],
      }),
    };

    const [data, total] = await Promise.all([
      this.prisma.project.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          client: { select: { id: true, name: true, company: true } },
          supervisor: { select: { id: true, name: true } },
          _count: { select: { team: true } },
        },
      }),
      this.prisma.project.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  async findOne(id: string) {
    const project = await this.prisma.project.findUnique({
      where: { id },
      include: {
        client: true,
        supervisor: { select: { id: true, name: true, email: true } },
        team: {
          include: {
            user: { select: { id: true, name: true, email: true, role: true } },
          },
        },
        tags: { include: { tag: true } },
        proposal: { select: { id: true, code: true, leadId: true } },
        statusHistory: { orderBy: { createdAt: 'desc' }, take: 20 },
        documents: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!project)
      throw new NotFoundException(`Projecto '${id}' não encontrado.`);
    return project;
  }

  async update(id: string, dto: UpdateProjectDto, userId: string) {
    const project = await this.findOne(id);

    const updateData: Record<string, unknown> = { ...dto };

    if ('supervisorId' in updateData) {
      const raw = updateData.supervisorId as string | null | undefined;
      updateData.supervisorId =
        raw === '' || raw === null || raw === undefined
          ? null
          : raw.trim() || null;
      if (updateData.supervisorId) {
        const supervisor = await this.prisma.user.findUnique({
          where: { id: updateData.supervisorId as string },
        });
        if (!supervisor)
          throw new BadRequestException(
            'O supervisor seleccionado não existe.',
          );
      }
    }
    if (dto.clientId) {
      const client = await this.prisma.client.findUnique({
        where: { id: dto.clientId },
      });
      if (!client)
        throw new BadRequestException('O cliente seleccionado não existe.');
    }

    Object.assign(updateData, this.parseDates(dto));

    const totalValueMzn =
      dto.totalValueMzn ??
      (project.totalValueMzn ? Number(project.totalValueMzn) : undefined);
    if (dto.totalValueMzn !== undefined) {
      updateData.receivableMzn =
        totalValueMzn !== undefined
          ? totalValueMzn - Number(project.paidAmountMzn)
          : undefined;
    }

    const updated = await this.prisma.project.update({
      where: { id },
      data: updateData,
    });
    await this.audit.log({
      userId,
      entityType: 'Project',
      entityId: id,
      action: AuditAction.UPDATE,
      oldValues: project,
      newValues: dto,
    });
    return updated;
  }

  async updateStatus(id: string, dto: UpdateProjectStatusDto, userId: string) {
    const project = await this.findOne(id);

    if (!Object.values(ProjectLifecycleStatus).includes(dto.value)) {
      throw new BadRequestException(`Estado inválido: '${dto.value}'.`);
    }

    const oldValue = project.lifecycleStatus;

    const [updated] = await this.prisma.$transaction([
      this.prisma.project.update({
        where: { id },
        data: { lifecycleStatus: dto.value },
      }),
      this.prisma.projectStatusHistory.create({
        data: {
          projectId: id,
          fieldChanged: 'lifecycleStatus',
          oldValue,
          newValue: dto.value,
          note: dto.note,
          changedById: userId,
        },
      }),
    ]);

    await this.audit.log({
      userId,
      entityType: 'Project',
      entityId: id,
      action: AuditAction.UPDATE,
      oldValues: { lifecycleStatus: oldValue },
      newValues: { lifecycleStatus: dto.value },
    });
    return updated;
  }

  async updateProgress(
    id: string,
    dto: UpdateProjectProgressDto,
    userId: string,
  ) {
    await this.findOne(id);
    const updated = await this.prisma.project.update({
      where: { id },
      data: dto,
    });
    await this.audit.log({
      userId,
      entityType: 'Project',
      entityId: id,
      action: AuditAction.UPDATE,
      newValues: dto,
    });
    return updated;
  }

  // ── Tags — propagam-se para o Cliente associado (nunca ao contrário) ──────

  async addTag(id: string, dto: AddProjectTagDto, userId: string) {
    const project = await this.findOne(id);
    const tag = await this.prisma.tag.upsert({
      where: { name: dto.name },
      create: { name: dto.name },
      update: {},
    });
    const existing = await this.prisma.projectTag.findUnique({
      where: { projectId_tagId: { projectId: id, tagId: tag.id } },
    });
    if (!existing) {
      await this.prisma.projectTag.create({
        data: { projectId: id, tagId: tag.id },
      });
      await this.audit.log({
        userId,
        entityType: 'Project',
        entityId: id,
        action: AuditAction.UPDATE,
        newValues: { tagAdded: dto.name },
      });
    }
    if (project.clientId) {
      await this.clients.addTag(project.clientId, { name: dto.name }, userId);
    }
    return this.prisma.projectTag.findUnique({
      where: { projectId_tagId: { projectId: id, tagId: tag.id } },
      include: { tag: true },
    });
  }

  async removeTag(id: string, tagId: string, userId: string) {
    await this.findOne(id);
    await this.prisma.projectTag.deleteMany({
      where: { projectId: id, tagId },
    });
    await this.audit.log({
      userId,
      entityType: 'Project',
      entityId: id,
      action: AuditAction.DELETE,
      oldValues: { tagId },
    });
  }

  // ── Equipa ──────────────────────────────────────────────────────────────

  private static readonly ASSIGNABLE_ROLES = [
    'PROJECT_MANAGER',
    'OPS_MANAGER',
    'SALES_MANAGER',
  ] as const;

  async listAssignableUsers(projectId: string) {
    await this.findOne(projectId);

    const teamIds = (
      await this.prisma.projectTeam.findMany({
        where: { projectId },
        select: { userId: true },
      })
    ).map((t) => t.userId);

    return this.prisma.user.findMany({
      where: {
        status: 'ACTIVE',
        role: { in: [...ProjectsService.ASSIGNABLE_ROLES] },
        ...(teamIds.length > 0 && { id: { notIn: teamIds } }),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        functionalArea: true,
        phone: true,
        avatarUrl: true,
        image: true,
      },
      orderBy: { name: 'asc' },
      take: 200,
    });
  }

  async assertProjectTeamMembers(projectId: string, userIds: string[]) {
    const unique = [...new Set(userIds.filter(Boolean))];
    if (unique.length === 0) return;

    const count = await this.prisma.projectTeam.count({
      where: { projectId, userId: { in: unique } },
    });
    if (count !== unique.length) {
      throw new BadRequestException(
        'Um ou mais utilizadores não pertencem à equipa do projecto.',
      );
    }
  }

  async addTeamMember(id: string, userId: string, callerId: string) {
    await this.findOne(id);
    const existing = await this.prisma.projectTeam.findUnique({
      where: { projectId_userId: { projectId: id, userId } },
    });
    if (existing)
      throw new ConflictException('Utilizador já é membro deste projecto.');

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, status: true },
    });
    if (!user || user.status !== 'ACTIVE') {
      throw new BadRequestException('Utilizador inválido ou inactivo.');
    }

    const member = await this.prisma.projectTeam.create({
      data: { projectId: id, userId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            phone: true,
            functionalArea: true,
            avatarUrl: true,
            image: true,
          },
        },
      },
    });
    await this.audit.log({
      userId: callerId,
      entityType: 'ProjectTeam',
      entityId: id,
      action: AuditAction.UPDATE,
      newValues: { userId },
    });
    return member;
  }

  async addTeamToProject(projectId: string, teamId: string, callerId: string) {
    await this.findOne(projectId);

    const team = await this.prisma.team.findUnique({
      where: { id: teamId },
      include: {
        members: {
          include: { staff: { select: { id: true, fullName: true } } },
        },
      },
    });
    if (!team) throw new NotFoundException('Equipa não encontrada.');

    let added = 0;
    for (const member of team.members) {
      const existing = await this.prisma.staffAllocation.findFirst({
        where: { projectId, staffId: member.staff.id },
      });
      if (!existing) {
        await this.prisma.staffAllocation.create({
          data: { projectId, staffId: member.staff.id, allocatedDays: 0 },
        });
        added++;
      }
    }

    await this.audit.log({
      userId: callerId,
      entityType: 'StaffAllocation',
      entityId: projectId,
      action: AuditAction.UPDATE,
      newValues: { teamId, teamName: team.name, addedCount: added },
    });

    return { added, teamName: team.name };
  }

  async listStaffAllocations(projectId: string) {
    return this.prisma.staffAllocation.findMany({
      where: { projectId },
      include: {
        staff: {
          select: {
            id: true,
            fullName: true,
            role: true,
            active: true,
            userId: true,
            user: { select: { id: true, name: true, email: true } },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async updateTeamMemberRole(
    id: string,
    userId: string,
    roleOnProject: string | null,
    callerId: string,
  ) {
    const existing = await this.prisma.projectTeam.findUnique({
      where: { projectId_userId: { projectId: id, userId } },
    });
    if (!existing)
      throw new NotFoundException('Este utilizador não é membro do projecto.');

    const updated = await this.prisma.projectTeam.update({
      where: { projectId_userId: { projectId: id, userId } },
      data: { roleOnProject },
      include: {
        user: {
          select: { id: true, name: true, email: true, role: true },
        },
      },
    });

    // "Gestor de Projecto" é sempre único — atribuir a alguém substitui o
    // supervisor anterior no campo Project.supervisorId (visível na Visão Geral).
    if (roleOnProject === PROJECT_MANAGER_ROLE_LABEL) {
      await this.prisma.project.update({
        where: { id },
        data: { supervisorId: userId },
      });
    }

    await this.audit.log({
      userId: callerId,
      entityType: 'ProjectTeam',
      entityId: id,
      action: AuditAction.UPDATE,
      oldValues: { roleOnProject: existing.roleOnProject },
      newValues: { roleOnProject },
    });

    return updated;
  }

  async removeTeamMember(id: string, userId: string, callerId: string) {
    await this.findOne(id);
    await this.prisma.projectTeam.deleteMany({
      where: { projectId: id, userId },
    });
    await this.audit.log({
      userId: callerId,
      entityType: 'ProjectTeam',
      entityId: id,
      action: AuditAction.DELETE,
      oldValues: { userId },
    });
  }

  async addDocument(
    id: string,
    file: Express.Multer.File,
    userId: string,
    category?: string,
  ) {
    await this.findOne(id);
    const stored = await this.blobStorage.upload(file, 'projects');
    const doc = await this.prisma.projectDocument.create({
      data: {
        projectId: id,
        url: stored.url,
        name: stored.filename,
        mimeType: stored.mimeType,
        category: category || null,
      },
    });
    await this.audit.log({
      userId,
      entityType: 'ProjectDocument',
      entityId: id,
      action: AuditAction.CREATE,
      newValues: { filename: stored.filename },
    });
    return doc;
  }

  async removeDocument(id: string, documentId: string, userId: string) {
    await this.findOne(id);
    await this.prisma.projectDocument.deleteMany({
      where: { id: documentId, projectId: id },
    });
    await this.audit.log({
      userId,
      entityType: 'ProjectDocument',
      entityId: id,
      action: AuditAction.DELETE,
      oldValues: { documentId },
    });
  }

  // ── Client Payments ────────────────────────────────────────────────────────

  async listClientPayments(projectId: string) {
    await this.findOne(projectId);
    return this.prisma.clientPayment.findMany({
      where: { projectId },
      include: { user: { select: { id: true, name: true } } },
      orderBy: { paidAt: 'desc' },
    });
  }

  async createClientPayment(
    projectId: string,
    dto: CreateClientPaymentDto,
    userId: string,
    file?: Express.Multer.File,
  ) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
    });
    if (!project) throw new NotFoundException('Projecto não encontrado.');

    let proofUrl: string | undefined;
    let proofFilename: string | undefined;
    if (file) {
      const stored = await this.blobStorage.upload(file, 'client-payments');
      proofUrl = stored.url;
      proofFilename = stored.filename;
    }

    const payment = await this.prisma.clientPayment.create({
      data: {
        projectId,
        createdBy: userId,
        amountMzn: dto.amountMzn,
        paidAt: new Date(dto.paidAt),
        reference: dto.reference,
        notes: dto.notes,
        proofUrl,
        proofFilename,
      },
      include: { user: { select: { id: true, name: true } } },
    });

    const agg = await this.prisma.clientPayment.aggregate({
      where: { projectId },
      _sum: { amountMzn: true },
    });
    const totalPaid = agg._sum.amountMzn ?? 0;
    const receivable = project.totalValueMzn
      ? Number(project.totalValueMzn) - Number(totalPaid)
      : null;

    await this.prisma.project.update({
      where: { id: projectId },
      data: { paidAmountMzn: totalPaid, receivableMzn: receivable },
    });

    return payment;
  }

  async deleteClientPayment(projectId: string, paymentId: string) {
    const payment = await this.prisma.clientPayment.findFirst({
      where: { id: paymentId, projectId },
    });
    if (!payment) throw new NotFoundException('Pagamento não encontrado.');

    await this.prisma.clientPayment.delete({ where: { id: paymentId } });

    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
    });
    const agg = await this.prisma.clientPayment.aggregate({
      where: { projectId },
      _sum: { amountMzn: true },
    });
    const totalPaid = agg._sum.amountMzn ?? 0;
    const receivable = project?.totalValueMzn
      ? Number(project.totalValueMzn) - Number(totalPaid)
      : null;

    await this.prisma.project.update({
      where: { id: projectId },
      data: { paidAmountMzn: totalPaid, receivableMzn: receivable },
    });
  }
}
