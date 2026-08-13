import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AuditService } from '../audit/audit.service';
import { AuditAction } from '../generated/prisma/client';
import { CreateImportantDateDto } from './dto/create-important-date.dto';
import { UpdateImportantDateDto } from './dto/update-important-date.dto';
import { ListImportantDatesQueryDto } from './dto/list-important-dates-query.dto';

/**
 * Feriados e datas sazonais (Módulo 12), também exibidas genericamente no
 * Portal do Cliente via `listPublic()`.
 */
@Injectable()
export class ImportantDatesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async create(dto: CreateImportantDateDto, userId: string) {
    const created = await this.prisma.importantDate.create({
      data: {
        name: dto.name,
        date: new Date(dto.date),
        recurring: dto.recurring,
        visibleToClients: dto.visibleToClients,
      },
    });

    await this.audit.log({
      userId,
      entityType: 'ImportantDate',
      entityId: created.id,
      action: AuditAction.CREATE,
      newValues: dto,
    });

    return created;
  }

  async findAll(query: ListImportantDatesQueryDto) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where = {
      ...(query.year && {
        date: {
          gte: new Date(`${query.year}-01-01`),
          lt: new Date(`${query.year + 1}-01-01`),
        },
      }),
      ...(query.visibleToClients !== undefined && {
        visibleToClients: query.visibleToClients,
      }),
    };

    const [data, total] = await Promise.all([
      this.prisma.importantDate.findMany({
        where,
        skip,
        take: limit,
        orderBy: { date: 'asc' },
      }),
      this.prisma.importantDate.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  async findOne(id: string) {
    const date = await this.prisma.importantDate.findUnique({ where: { id } });
    if (!date)
      throw new NotFoundException(`Data importante '${id}' não encontrada.`);
    return date;
  }

  async update(id: string, dto: UpdateImportantDateDto, userId: string) {
    const existing = await this.findOne(id);

    const updated = await this.prisma.importantDate.update({
      where: { id },
      data: {
        ...dto,
        date: dto.date ? new Date(dto.date) : undefined,
      },
    });

    await this.audit.log({
      userId,
      entityType: 'ImportantDate',
      entityId: id,
      action: AuditAction.UPDATE,
      oldValues: existing,
      newValues: dto,
    });

    return updated;
  }

  async remove(id: string, userId: string) {
    await this.findOne(id);
    await this.prisma.importantDate.delete({ where: { id } });

    await this.audit.log({
      userId,
      entityType: 'ImportantDate',
      entityId: id,
      action: AuditAction.DELETE,
    });
  }

  /** Datas visíveis ao Portal do Cliente, ordenadas cronologicamente. */
  async listPublic() {
    return this.prisma.importantDate.findMany({
      where: { visibleToClients: true },
      orderBy: { date: 'asc' },
      select: { id: true, name: true, date: true, recurring: true },
    });
  }
}
