import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AuditService } from '../audit/audit.service';
import {
  AuditAction,
  CatalogItemOwnership,
  CatalogItemType,
} from '../generated/prisma/client';
import { CreateCatalogItemDto } from './dto/create-catalog-item.dto';
import { UpdateCatalogItemDto } from './dto/update-catalog-item.dto';
import { ListCatalogItemsQueryDto } from './dto/list-catalog-items-query.dto';
import { SetBundleItemsDto } from './dto/set-bundle-items.dto';
import { CreateEquipmentAllocationDto } from './dto/create-equipment-allocation.dto';
import { ListEquipmentAllocationsQueryDto } from './dto/list-equipment-allocations-query.dto';

@Injectable()
export class CatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private async assertOwnershipRules(
    ownership: CatalogItemOwnership | undefined,
    externalSubcategory: unknown,
    supplierId: string | undefined,
  ): Promise<{ externalSubcategory: unknown; supplierId: string | undefined }> {
    if (ownership === CatalogItemOwnership.EXTERNAL) {
      if (!externalSubcategory) {
        throw new BadRequestException(
          'A subcategoria externa é obrigatória para artigos externos.',
        );
      }
      if (supplierId) {
        const supplier = await this.prisma.supplier.findUnique({
          where: { id: supplierId },
        });
        if (!supplier)
          throw new BadRequestException(
            'O fornecedor seleccionado não existe.',
          );
      }
      return { externalSubcategory, supplierId };
    }
    // INTERNAL — nunca carrega subcategoria/fornecedor.
    return { externalSubcategory: undefined, supplierId: undefined };
  }

  async create(dto: CreateCatalogItemDto, userId: string) {
    if (dto.code) {
      const existing = await this.prisma.catalogItem.findUnique({
        where: { code: dto.code },
      });
      if (existing)
        throw new ConflictException(
          `Já existe um artigo de catálogo com o código '${dto.code}'.`,
        );
    }

    const { externalSubcategory, supplierId } = await this.assertOwnershipRules(
      dto.ownership,
      dto.externalSubcategory,
      dto.supplierId,
    );

    const item = await this.prisma.catalogItem.create({
      data: {
        code: dto.code,
        name: dto.name,
        ownership: dto.ownership,
        itemType: dto.itemType ?? CatalogItemType.SIMPLE,
        externalSubcategory: externalSubcategory as never,
        supplierId,
        baseCostMzn: dto.baseCostMzn,
        basePriceMzn: dto.basePriceMzn,
        unit: dto.unit,
        totalQuantity: dto.totalQuantity,
        description: dto.description,
        active: dto.active,
      },
    });

    await this.audit.log({
      userId,
      entityType: 'CatalogItem',
      entityId: item.id,
      action: AuditAction.CREATE,
      newValues: dto,
    });
    return item;
  }

  async findAll(query: ListCatalogItemsQueryDto) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where = {
      ...(query.ownership && { ownership: query.ownership }),
      ...(query.itemType && { itemType: query.itemType }),
      ...(query.externalSubcategory && {
        externalSubcategory: query.externalSubcategory,
      }),
      ...(query.supplierId && { supplierId: query.supplierId }),
      ...(query.active !== undefined && { active: query.active }),
      ...(query.search && {
        OR: [
          { name: { contains: query.search, mode: 'insensitive' as const } },
          { code: { contains: query.search, mode: 'insensitive' as const } },
        ],
      }),
    };

    const [data, total] = await Promise.all([
      this.prisma.catalogItem.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          supplier: { select: { id: true, name: true } },
          _count: { select: { bundleChildren: true } },
        },
      }),
      this.prisma.catalogItem.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  async findOne(id: string) {
    const item = await this.prisma.catalogItem.findUnique({
      where: { id },
      include: {
        supplier: { select: { id: true, name: true } },
        bundleChildren: {
          include: { item: { select: { id: true, name: true, unit: true } } },
        },
      },
    });
    if (!item)
      throw new NotFoundException(`Artigo de catálogo '${id}' não encontrado.`);
    return item;
  }

  async update(id: string, dto: UpdateCatalogItemDto, userId: string) {
    const existing = await this.findOne(id);

    const effectiveOwnership = dto.ownership ?? existing.ownership;
    let externalSubcategory: unknown =
      dto.externalSubcategory ?? existing.externalSubcategory;
    let supplierId: string | undefined =
      dto.supplierId ?? existing.supplierId ?? undefined;

    if (effectiveOwnership === CatalogItemOwnership.EXTERNAL) {
      const validated = await this.assertOwnershipRules(
        effectiveOwnership,
        externalSubcategory,
        dto.supplierId ?? supplierId,
      );
      externalSubcategory = validated.externalSubcategory;
      supplierId = validated.supplierId;
    } else {
      externalSubcategory = undefined;
      supplierId = undefined;
    }

    if (dto.code && dto.code !== existing.code) {
      const codeTaken = await this.prisma.catalogItem.findUnique({
        where: { code: dto.code },
      });
      if (codeTaken)
        throw new ConflictException(
          `Já existe um artigo de catálogo com o código '${dto.code}'.`,
        );
    }

    const updated = await this.prisma.catalogItem.update({
      where: { id },
      data: {
        code: dto.code,
        name: dto.name,
        ownership: dto.ownership,
        itemType: dto.itemType,
        externalSubcategory: externalSubcategory as never,
        supplierId,
        baseCostMzn: dto.baseCostMzn,
        basePriceMzn: dto.basePriceMzn,
        unit: dto.unit,
        totalQuantity: dto.totalQuantity,
        description: dto.description,
        active: dto.active,
      },
    });

    await this.audit.log({
      userId,
      entityType: 'CatalogItem',
      entityId: id,
      action: AuditAction.UPDATE,
      oldValues: existing,
      newValues: dto,
    });
    return updated;
  }

  async remove(id: string, userId: string) {
    await this.findOne(id);
    const updated = await this.prisma.catalogItem.update({
      where: { id },
      data: { active: false },
    });
    await this.audit.log({
      userId,
      entityType: 'CatalogItem',
      entityId: id,
      action: AuditAction.UPDATE,
      newValues: { deactivated: true },
    });
    return updated;
  }

  async setBundleItems(
    bundleId: string,
    dto: SetBundleItemsDto,
    userId: string,
  ) {
    const bundle = await this.findOne(bundleId);
    if (bundle.itemType !== CatalogItemType.BUNDLE) {
      throw new BadRequestException(
        'Só é possível definir subitens para artigos do tipo bundle.',
      );
    }

    for (const entry of dto.items) {
      if (entry.itemId === bundleId) {
        throw new BadRequestException(
          'Um bundle não pode conter-se a si próprio como subitem.',
        );
      }
      const child = await this.prisma.catalogItem.findUnique({
        where: { id: entry.itemId },
      });
      if (!child)
        throw new BadRequestException(
          `Artigo de catálogo '${entry.itemId}' não encontrado.`,
        );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.bundleItem.deleteMany({ where: { bundleId } });
      if (dto.items.length > 0) {
        await tx.bundleItem.createMany({
          data: dto.items.map((i) => ({
            bundleId,
            itemId: i.itemId,
            quantity: i.quantity,
          })),
        });
      }
    });

    await this.audit.log({
      userId,
      entityType: 'CatalogItem',
      entityId: bundleId,
      action: AuditAction.UPDATE,
      newValues: { bundleItems: dto.items },
    });

    const refreshed = await this.findOne(bundleId);
    return refreshed.bundleChildren;
  }

  async createEquipmentAllocation(
    dto: CreateEquipmentAllocationDto,
    userId: string,
  ) {
    const item = await this.prisma.catalogItem.findUnique({
      where: { id: dto.catalogItemId },
    });
    if (!item)
      throw new NotFoundException(
        `Artigo de catálogo '${dto.catalogItemId}' não encontrado.`,
      );

    const project = await this.prisma.project.findUnique({
      where: { id: dto.projectId },
    });
    if (!project)
      throw new BadRequestException('O projecto seleccionado não existe.');

    const startDate = new Date(dto.startDate);
    const endDate = new Date(dto.endDate);
    if (!(startDate < endDate)) {
      throw new BadRequestException(
        'A data de início deve ser anterior à data de fim.',
      );
    }

    if (item.totalQuantity != null) {
      const overlapping = await this.prisma.equipmentAllocation.findMany({
        where: {
          catalogItemId: dto.catalogItemId,
          startDate: { lt: endDate },
          endDate: { gt: startDate },
        },
      });
      const totalAllocated =
        overlapping.reduce((sum, a) => sum + a.quantity, 0) + dto.quantity;
      if (totalAllocated > item.totalQuantity) {
        throw new BadRequestException(
          `Conflito de equipamento: quantidade solicitada excede o stock disponível de '${item.name}' no período indicado.`,
        );
      }
    }

    const allocation = await this.prisma.equipmentAllocation.create({
      data: {
        catalogItemId: dto.catalogItemId,
        projectId: dto.projectId,
        quantity: dto.quantity,
        startDate,
        endDate,
      },
    });

    await this.audit.log({
      userId,
      entityType: 'EquipmentAllocation',
      entityId: allocation.id,
      action: AuditAction.CREATE,
      newValues: dto,
    });
    return allocation;
  }

  async listEquipmentAllocations(query: ListEquipmentAllocationsQueryDto) {
    const where = {
      ...(query.catalogItemId && { catalogItemId: query.catalogItemId }),
      ...(query.projectId && { projectId: query.projectId }),
      ...((query.from || query.to) && {
        AND: [
          ...(query.from ? [{ endDate: { gte: new Date(query.from) } }] : []),
          ...(query.to ? [{ startDate: { lte: new Date(query.to) } }] : []),
        ],
      }),
    };

    return this.prisma.equipmentAllocation.findMany({
      where,
      orderBy: { startDate: 'asc' },
      include: {
        catalogItem: { select: { id: true, name: true } },
        project: { select: { id: true, code: true, name: true } },
      },
    });
  }

  async removeEquipmentAllocation(id: string, userId: string) {
    const existing = await this.prisma.equipmentAllocation.findUnique({
      where: { id },
    });
    if (!existing)
      throw new NotFoundException(
        `Alocação de equipamento '${id}' não encontrada.`,
      );

    await this.prisma.equipmentAllocation.delete({ where: { id } });
    await this.audit.log({
      userId,
      entityType: 'EquipmentAllocation',
      entityId: id,
      action: AuditAction.DELETE,
      oldValues: existing,
    });
  }
}
