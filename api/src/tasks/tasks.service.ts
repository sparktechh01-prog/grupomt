import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import {
  AuditAction,
  NotificationType,
  TaskContextType,
  TaskStatus,
  UserStatus,
} from '../generated/prisma/client';
import { CreateTaskDto } from './dto/create-task.dto';
import { BulkCreateTaskDto } from './dto/bulk-create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { UpdateTaskStatusDto } from './dto/update-task-status.dto';
import { ListTasksQueryDto } from './dto/list-tasks-query.dto';
import { CreatePhotoProofDto } from './dto/create-photo-proof.dto';

const ASSIGNEE_SELECT = { select: { id: true, name: true, email: true } };

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  private async syncProjectProgress(
    contextType: TaskContextType,
    contextId: string,
  ) {
    if (contextType !== TaskContextType.PROJECT) return;
    const [total, done] = await Promise.all([
      this.prisma.task.count({
        where: { contextType: TaskContextType.PROJECT, contextId },
      }),
      this.prisma.task.count({
        where: {
          contextType: TaskContextType.PROJECT,
          contextId,
          status: TaskStatus.DONE,
        },
      }),
    ]);
    const pct = total === 0 ? 0 : Math.round((done / total) * 100);
    await this.prisma.project.update({
      where: { id: contextId },
      data: { progressPct: pct },
    });
  }

  /** Valida que a entidade polimórfica referenciada (Lead | Proposal | Project) existe. */
  private async validateContext(
    contextType: TaskContextType,
    contextId: string,
  ): Promise<void> {
    let exists: unknown = null;
    switch (contextType) {
      case TaskContextType.LEAD:
        exists = await this.prisma.lead.findUnique({
          where: { id: contextId },
        });
        break;
      case TaskContextType.PROPOSAL:
        exists = await this.prisma.proposal.findUnique({
          where: { id: contextId },
        });
        break;
      case TaskContextType.PROJECT:
        exists = await this.prisma.project.findUnique({
          where: { id: contextId },
        });
        break;
    }
    if (!exists) {
      throw new BadRequestException(
        'O contexto seleccionado para a tarefa não existe.',
      );
    }
  }

  async create(dto: CreateTaskDto, userId: string) {
    await this.validateContext(dto.contextType, dto.contextId);

    if (dto.assigneeId) {
      const assignee = await this.prisma.user.findUnique({
        where: { id: dto.assigneeId },
      });
      if (!assignee)
        throw new BadRequestException('O responsável seleccionado não existe.');
    }

    const task = await this.prisma.task.create({
      data: {
        title: dto.title,
        description: dto.description,
        contextType: dto.contextType,
        contextId: dto.contextId,
        assigneeId: dto.assigneeId,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        priority: dto.priority,
        requiresPhotoProof: dto.requiresPhotoProof ?? false,
      },
    });

    if (dto.assigneeId) {
      await this.notifications.enqueue({
        userId: dto.assigneeId,
        title: 'Nova tarefa atribuída',
        message: `A tarefa "${task.title}" foi-lhe atribuída.`,
        type: NotificationType.TASK_ASSIGNED,
      });
    }

    await this.audit.log({
      userId,
      entityType: 'Task',
      entityId: task.id,
      action: AuditAction.CREATE,
      newValues: dto,
    });
    await this.syncProjectProgress(dto.contextType, dto.contextId);
    return task;
  }

  async createBulk(dto: BulkCreateTaskDto, userId: string) {
    await this.validateContext(dto.contextType, dto.contextId);

    const created = await Promise.all(
      dto.tasks.map((item) =>
        this.prisma.task.create({
          data: {
            title: item.title,
            description: item.description,
            contextType: dto.contextType,
            contextId: dto.contextId,
            assigneeId: item.assigneeId || undefined,
            dueDate: item.dueDate ? new Date(item.dueDate) : undefined,
            priority: item.priority,
            requiresPhotoProof: item.requiresPhotoProof ?? false,
          },
        }),
      ),
    );

    // Notificar responsáveis (apenas os únicos)
    const assigneeIds = [
      ...new Set(dto.tasks.map((t) => t.assigneeId).filter(Boolean)),
    ] as string[];
    await Promise.all(
      assigneeIds.map((assigneeId) =>
        this.notifications.enqueue({
          userId: assigneeId,
          title: 'Novas tarefas atribuídas',
          message: `Foram-lhe atribuídas novas tarefas no projecto.`,
          type: NotificationType.TASK_ASSIGNED,
        }),
      ),
    );

    await this.syncProjectProgress(dto.contextType, dto.contextId);
    return created;
  }

  async findAll(query: ListTasksQueryDto) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where = {
      ...(query.contextType && { contextType: query.contextType }),
      ...(query.contextId && { contextId: query.contextId }),
      ...(query.assigneeId && { assigneeId: query.assigneeId }),
      ...(query.status && { status: query.status }),
      ...(query.priority && { priority: query.priority }),
      ...(query.overdue && {
        dueDate: { lt: new Date() },
        status: { not: TaskStatus.DONE },
      }),
    };

    const [data, total] = await Promise.all([
      this.prisma.task.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          assignee: ASSIGNEE_SELECT,
          _count: { select: { photoProofs: true } },
        },
      }),
      this.prisma.task.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  async findOne(id: string) {
    const task = await this.prisma.task.findUnique({
      where: { id },
      include: {
        assignee: ASSIGNEE_SELECT,
        photoProofs: {
          include: { uploadedBy: { select: { id: true, name: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!task) throw new NotFoundException(`Tarefa '${id}' não encontrada.`);
    return task;
  }

  async update(id: string, dto: UpdateTaskDto, userId: string) {
    const existing = await this.findOne(id);

    if (dto.assigneeId) {
      const assignee = await this.prisma.user.findUnique({
        where: { id: dto.assigneeId },
      });
      if (!assignee)
        throw new BadRequestException('O responsável seleccionado não existe.');
    }

    const updated = await this.prisma.task.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        assigneeId: dto.assigneeId,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        priority: dto.priority,
        requiresPhotoProof: dto.requiresPhotoProof,
      },
    });

    if (dto.assigneeId && dto.assigneeId !== existing.assigneeId) {
      await this.notifications.enqueue({
        userId: dto.assigneeId,
        title: 'Nova tarefa atribuída',
        message: `A tarefa "${updated.title}" foi-lhe atribuída.`,
        type: NotificationType.TASK_ASSIGNED,
      });
    }

    await this.audit.log({
      userId,
      entityType: 'Task',
      entityId: id,
      action: AuditAction.UPDATE,
      oldValues: existing,
      newValues: dto,
    });
    return updated;
  }

  async updateStatus(id: string, dto: UpdateTaskStatusDto, userId: string) {
    const task = await this.findOne(id);

    const updated = await this.prisma.task.update({
      where: { id },
      data: {
        status: dto.status,
        completedAt: dto.status === TaskStatus.DONE ? new Date() : null,
      },
    });

    await this.audit.log({
      userId,
      entityType: 'Task',
      entityId: id,
      action: AuditAction.UPDATE,
      oldValues: { status: task.status },
      newValues: { status: dto.status },
    });
    await this.syncProjectProgress(task.contextType, task.contextId);
    return updated;
  }

  async remove(id: string, userId: string) {
    const existing = await this.findOne(id);
    await this.prisma.task.delete({ where: { id } });
    await this.audit.log({
      userId,
      entityType: 'Task',
      entityId: id,
      action: AuditAction.DELETE,
      oldValues: existing,
    });
    await this.syncProjectProgress(existing.contextType, existing.contextId);
  }

  async addPhotoProof(
    taskId: string,
    dto: CreatePhotoProofDto,
    userId: string,
  ) {
    await this.findOne(taskId);
    const photoProof = await this.prisma.photoProof.create({
      data: { taskId, url: dto.url, uploadedById: userId },
    });
    await this.audit.log({
      userId,
      entityType: 'Task',
      entityId: taskId,
      action: AuditAction.UPDATE,
      newValues: { photoProofAdded: dto.url },
    });
    return photoProof;
  }

  /** Tarefas em atraso (dueDate < agora, ainda não concluídas) — usado por jobs de notificação/cron. */
  async findOverdue() {
    return this.prisma.task.findMany({
      where: { dueDate: { lt: new Date() }, status: { not: TaskStatus.DONE } },
      include: { assignee: ASSIGNEE_SELECT },
    });
  }

  /**
   * Gera tarefas reais a partir do modelo de checklist configurado para a categoria
   * do Projecto (Módulo 13). Chamado pelo ProjectsService na criação do Projecto.
   */
  async generateFromChecklistTemplate(
    projectId: string,
    category: string,
    userId: string,
  ) {
    const template = await this.prisma.checklistTemplate.findFirst({
      where: { category },
      include: { items: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!template) return [];

    const tasks: Awaited<ReturnType<typeof this.prisma.task.create>>[] = [];
    for (const item of template.items) {
      let assigneeId: string | undefined;
      if (item.defaultAssigneeRole) {
        const user = await this.prisma.user.findFirst({
          where: { role: item.defaultAssigneeRole, status: UserStatus.ACTIVE },
        });
        assigneeId = user?.id;
      }

      const task = await this.prisma.task.create({
        data: {
          title: item.title,
          contextType: TaskContextType.PROJECT,
          contextId: projectId,
          requiresPhotoProof: item.requiresPhotoProof,
          assigneeId,
        },
      });

      if (assigneeId) {
        await this.notifications.enqueue({
          userId: assigneeId,
          title: 'Nova tarefa atribuída',
          message: `A tarefa "${task.title}" foi-lhe atribuída.`,
          type: NotificationType.TASK_ASSIGNED,
        });
      }

      await this.audit.log({
        userId,
        entityType: 'Task',
        entityId: task.id,
        action: AuditAction.CREATE,
        newValues: { fromChecklistTemplate: template.id },
      });
      tasks.push(task);
    }
    return tasks;
  }

  // ── Modelos de Checklist (Módulo 13) ─────────────────────────────────────────

  async createChecklistTemplate(
    dto: {
      category: string;
      name: string;
      items: {
        title: string;
        requiresPhotoProof?: boolean;
        defaultAssigneeRole?: string;
        sortOrder?: number;
      }[];
    },
    userId: string,
  ) {
    const template = await this.prisma.checklistTemplate.create({
      data: {
        category: dto.category,
        name: dto.name,
        items: {
          create: dto.items.map((item, i) => ({
            title: item.title,
            requiresPhotoProof: item.requiresPhotoProof ?? false,
            defaultAssigneeRole: item.defaultAssigneeRole as never,
            sortOrder: item.sortOrder ?? i,
          })),
        },
      },
      include: { items: { orderBy: { sortOrder: 'asc' } } },
    });
    await this.audit.log({
      userId,
      entityType: 'ChecklistTemplate',
      entityId: template.id,
      action: AuditAction.CREATE,
      newValues: dto,
    });
    return template;
  }

  async findAllChecklistTemplates(category?: string) {
    return this.prisma.checklistTemplate.findMany({
      where: { ...(category && { category }) },
      include: { items: { orderBy: { sortOrder: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOneChecklistTemplate(id: string) {
    const template = await this.prisma.checklistTemplate.findUnique({
      where: { id },
      include: { items: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!template)
      throw new NotFoundException(
        `Modelo de checklist '${id}' não encontrado.`,
      );
    return template;
  }

  async updateChecklistTemplate(
    id: string,
    dto: {
      category?: string;
      name?: string;
      items?: {
        title: string;
        requiresPhotoProof?: boolean;
        defaultAssigneeRole?: string;
        sortOrder?: number;
      }[];
    },
    userId: string,
  ) {
    const existing = await this.findOneChecklistTemplate(id);

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.items) {
        await tx.checklistTemplateItem.deleteMany({
          where: { templateId: id },
        });
      }
      return tx.checklistTemplate.update({
        where: { id },
        data: {
          category: dto.category,
          name: dto.name,
          items: dto.items
            ? {
                create: dto.items.map((item, i) => ({
                  title: item.title,
                  requiresPhotoProof: item.requiresPhotoProof ?? false,
                  defaultAssigneeRole: item.defaultAssigneeRole as never,
                  sortOrder: item.sortOrder ?? i,
                })),
              }
            : undefined,
        },
        include: { items: { orderBy: { sortOrder: 'asc' } } },
      });
    });

    await this.audit.log({
      userId,
      entityType: 'ChecklistTemplate',
      entityId: id,
      action: AuditAction.UPDATE,
      oldValues: existing,
      newValues: dto,
    });
    return updated;
  }

  async removeChecklistTemplate(id: string, userId: string) {
    const existing = await this.findOneChecklistTemplate(id);
    await this.prisma.checklistTemplate.delete({ where: { id } });
    await this.audit.log({
      userId,
      entityType: 'ChecklistTemplate',
      entityId: id,
      action: AuditAction.DELETE,
      oldValues: existing,
    });
  }
}
