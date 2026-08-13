import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AuditService } from '../audit/audit.service';
import { AuditAction, InvoiceDocType } from '../generated/prisma/client';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { ListInvoicesQueryDto } from './dto/list-invoices-query.dto';

@Injectable()
export class InvoicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async create(dto: CreateInvoiceDto, userId: string) {
    const project = await this.prisma.project.findUnique({
      where: { id: dto.projectId },
    });
    if (!project)
      throw new BadRequestException('O projecto seleccionado não existe.');
    if (project.clientId !== dto.clientId) {
      throw new BadRequestException(
        'O projecto não pertence ao cliente indicado.',
      );
    }

    const invoice = await this.prisma.invoice.create({
      data: {
        projectId: dto.projectId,
        clientId: dto.clientId,
        type: dto.type,
        fileUrl: dto.fileUrl,
        amountMzn: dto.amountMzn,
        issuedAt: dto.issuedAt ? new Date(dto.issuedAt) : undefined,
      },
    });

    await this.audit.log({
      userId,
      entityType: 'Invoice',
      entityId: invoice.id,
      action: AuditAction.CREATE,
      newValues: dto,
    });
    return invoice;
  }

  async findAll(query: ListInvoicesQueryDto) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where = {
      ...(query.clientId && { clientId: query.clientId }),
      ...(query.projectId && { projectId: query.projectId }),
      ...(query.type && { type: query.type }),
    };

    const [data, total] = await Promise.all([
      this.prisma.invoice.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          project: { select: { id: true, code: true, name: true } },
          client: { select: { id: true, name: true } },
        },
      }),
      this.prisma.invoice.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  async findOne(id: string) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id },
      include: {
        project: { select: { id: true, code: true, name: true } },
        client: { select: { id: true, name: true } },
      },
    });
    if (!invoice)
      throw new NotFoundException(`Factura/recibo '${id}' não encontrado.`);
    return invoice;
  }

  async remove(id: string, userId: string) {
    const existing = await this.findOne(id);
    await this.prisma.invoice.delete({ where: { id } });
    await this.audit.log({
      userId,
      entityType: 'Invoice',
      entityId: id,
      action: AuditAction.DELETE,
      oldValues: existing,
    });
    return { id, deleted: true };
  }

  async listForClient(
    clientId: string,
    query: {
      projectId?: string;
      type?: InvoiceDocType;
      page?: number;
      limit?: number;
    },
  ) {
    return this.findAll({ ...query, clientId });
  }
}
