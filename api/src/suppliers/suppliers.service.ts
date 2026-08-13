import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AuditService } from '../audit/audit.service';
import { AuditAction, SupplyStatus } from '../generated/prisma/client';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';
import { ListSuppliersQueryDto } from './dto/list-suppliers-query.dto';
import { CreateSupplierPaymentDto } from './dto/create-supplier-payment.dto';
import { UpdateSupplierPaymentStatusDto } from './dto/update-supplier-payment-status.dto';
import { ListSupplierPaymentsQueryDto } from './dto/list-supplier-payments-query.dto';

@Injectable()
export class SuppliersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async getKpis() {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOf30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [totalSuppliers, newThisMonth, totalCatalogItems, usedLast30Days] =
      await Promise.all([
        this.prisma.supplier.count(),
        this.prisma.supplier.count({
          where: { createdAt: { gte: startOfMonth } },
        }),
        this.prisma.catalogItem.count({
          where: { supplierId: { not: null } },
        }),
        // Fornecedores cujos itens foram alocados a projectos nos últimos 30 dias
        this.prisma.supplier.count({
          where: {
            catalogItems: {
              some: {
                equipmentAllocations: {
                  some: { startDate: { gte: startOf30Days } },
                },
              },
            },
          },
        }),
      ]);

    return { totalSuppliers, newThisMonth, totalCatalogItems, usedLast30Days };
  }

  async create(dto: CreateSupplierDto, userId: string) {
    const supplier = await this.prisma.supplier.create({
      data: {
        name: dto.name,
        contactName: dto.contactName,
        email: dto.email,
        phone: dto.phone,
        subcategories: dto.subcategories ?? [],
        notes: dto.notes,
      },
    });
    await this.audit.log({
      userId,
      entityType: 'Supplier',
      entityId: supplier.id,
      action: AuditAction.CREATE,
      newValues: dto,
    });
    return supplier;
  }

  async findAll(query: ListSuppliersQueryDto) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where = {
      ...(query.subcategory && { subcategories: { has: query.subcategory } }),
      ...(query.search && {
        OR: [
          { name: { contains: query.search, mode: 'insensitive' as const } },
          {
            contactName: {
              contains: query.search,
              mode: 'insensitive' as const,
            },
          },
          { email: { contains: query.search, mode: 'insensitive' as const } },
        ],
      }),
    };

    const [data, total] = await Promise.all([
      this.prisma.supplier.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: { select: { catalogItems: true, payments: true } },
        },
      }),
      this.prisma.supplier.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  async findOne(id: string) {
    const [supplier, allocations] = await Promise.all([
      this.prisma.supplier.findUnique({
        where: { id },
        include: {
          catalogItems: {
            select: {
              id: true,
              code: true,
              name: true,
              externalSubcategory: true,
              unit: true,
              baseCostMzn: true,
              basePriceMzn: true,
              active: true,
            },
            orderBy: { name: 'asc' },
          },
          payments: {
            orderBy: { createdAt: 'desc' },
            include: { project: { select: { id: true, name: true } } },
          },
        },
      }),
      this.prisma.equipmentAllocation.findMany({
        where: { catalogItem: { supplierId: id } },
        include: {
          catalogItem: { select: { id: true, name: true, code: true } },
          project: { select: { id: true, name: true, code: true } },
        },
        orderBy: { startDate: 'desc' },
      }),
    ]);
    if (!supplier)
      throw new NotFoundException(`Fornecedor '${id}' não encontrado.`);
    return { ...supplier, allocations };
  }

  async update(id: string, dto: UpdateSupplierDto, userId: string) {
    const existing = await this.findOne(id);
    const updated = await this.prisma.supplier.update({
      where: { id },
      data: {
        name: dto.name,
        contactName: dto.contactName,
        email: dto.email,
        phone: dto.phone,
        subcategories: dto.subcategories,
        notes: dto.notes,
      },
    });
    await this.audit.log({
      userId,
      entityType: 'Supplier',
      entityId: id,
      action: AuditAction.UPDATE,
      oldValues: existing,
      newValues: dto,
    });
    return updated;
  }

  async remove(id: string, userId: string) {
    const existing = await this.findOne(id);

    const [catalogItems, payments] = await Promise.all([
      this.prisma.catalogItem.count({ where: { supplierId: id } }),
      this.prisma.supplierPayment.count({ where: { supplierId: id } }),
    ]);

    if (catalogItems > 0)
      throw new BadRequestException(
        `Não é possível eliminar este fornecedor porque tem ${catalogItems} item${catalogItems !== 1 ? 'ns' : ''} no catálogo associado${catalogItems !== 1 ? 's' : ''}.`,
      );
    if (payments > 0)
      throw new BadRequestException(
        `Não é possível eliminar este fornecedor porque tem ${payments} pagamento${payments !== 1 ? 's' : ''} registado${payments !== 1 ? 's' : ''}.`,
      );

    await this.prisma.supplier.delete({ where: { id } });
    await this.audit.log({
      userId,
      entityType: 'Supplier',
      entityId: id,
      action: AuditAction.DELETE,
      oldValues: existing,
    });
  }

  async createPayment(dto: CreateSupplierPaymentDto, userId: string) {
    const supplier = await this.prisma.supplier.findUnique({
      where: { id: dto.supplierId },
    });
    if (!supplier)
      throw new NotFoundException(
        `Fornecedor '${dto.supplierId}' não encontrado.`,
      );

    if (dto.projectId) {
      const project = await this.prisma.project.findUnique({
        where: { id: dto.projectId },
      });
      if (!project)
        throw new BadRequestException('O projecto seleccionado não existe.');
    }

    const payment = await this.prisma.supplierPayment.create({
      data: {
        supplierId: dto.supplierId,
        projectId: dto.projectId,
        amountMzn: dto.amountMzn,
        reference: dto.reference,
        notes: dto.notes,
      },
    });

    await this.audit.log({
      userId,
      entityType: 'SupplierPayment',
      entityId: payment.id,
      action: AuditAction.CREATE,
      newValues: dto,
    });
    return payment;
  }

  async listPayments(query: ListSupplierPaymentsQueryDto) {
    const where = {
      ...(query.supplierId && { supplierId: query.supplierId }),
      ...(query.projectId && { projectId: query.projectId }),
      ...(query.status && { status: query.status }),
    };

    return this.prisma.supplierPayment.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        supplier: { select: { id: true, name: true } },
        project: { select: { id: true, code: true, name: true } },
      },
    });
  }

  async updatePaymentStatus(
    id: string,
    dto: UpdateSupplierPaymentStatusDto,
    userId: string,
  ) {
    const payment = await this.prisma.supplierPayment.findUnique({
      where: { id },
    });
    if (!payment)
      throw new NotFoundException(
        `Pagamento a fornecedor '${id}' não encontrado.`,
      );

    const updated = await this.prisma.supplierPayment.update({
      where: { id },
      data: {
        status: dto.status,
        paidAt: dto.status === SupplyStatus.PAID ? new Date() : payment.paidAt,
      },
    });

    await this.audit.log({
      userId,
      entityType: 'SupplierPayment',
      entityId: id,
      action: AuditAction.UPDATE,
      oldValues: { status: payment.status },
      newValues: { status: dto.status },
    });
    return updated;
  }
}
