import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AuditService } from '../audit/audit.service';
import { AuditAction } from '../generated/prisma/client';
import {
  CreateSettingListItemDto,
  type SettingCategory,
} from './dto/create-setting-list-item.dto';

@Injectable()
export class SettingListItemsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  findAll(category: SettingCategory) {
    return this.prisma.settingListItem.findMany({
      where: { category },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async create(dto: CreateSettingListItemDto, userId: string) {
    const existing = await this.prisma.settingListItem.findUnique({
      where: { category_label: { category: dto.category, label: dto.label } },
    });
    if (existing)
      throw new ConflictException(
        `Já existe um item '${dto.label}' nesta categoria.`,
      );

    const maxOrder = await this.prisma.settingListItem.aggregate({
      where: { category: dto.category },
      _max: { sortOrder: true },
    });

    const item = await this.prisma.settingListItem.create({
      data: {
        category: dto.category,
        label: dto.label,
        sortOrder: dto.sortOrder ?? (maxOrder._max.sortOrder ?? -1) + 1,
        required: dto.required ?? false,
      },
    });

    await this.audit.log({
      userId,
      entityType: 'SettingListItem',
      entityId: item.id,
      action: AuditAction.CREATE,
      newValues: dto,
    });

    return item;
  }

  async remove(id: string, userId: string) {
    const existing = await this.prisma.settingListItem.findUnique({
      where: { id },
    });
    if (!existing) throw new NotFoundException(`Item '${id}' não encontrado.`);

    await this.prisma.settingListItem.delete({ where: { id } });

    await this.audit.log({
      userId,
      entityType: 'SettingListItem',
      entityId: id,
      action: AuditAction.DELETE,
      oldValues: existing,
    });
  }
}
