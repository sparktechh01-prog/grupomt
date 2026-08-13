import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AuditService } from '../audit/audit.service';
import { AuditAction } from '../generated/prisma/client';

@Injectable()
export class TagsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  findAll() {
    return this.prisma.tag.findMany({ orderBy: { name: 'asc' } });
  }

  async create(name: string, userId: string) {
    const existing = await this.prisma.tag.findUnique({ where: { name } });
    if (existing)
      throw new ConflictException(`Já existe uma tag com o nome '${name}'.`);

    const tag = await this.prisma.tag.create({ data: { name } });
    await this.audit.log({
      userId,
      entityType: 'Tag',
      entityId: tag.id,
      action: AuditAction.CREATE,
      newValues: { name },
    });
    return tag;
  }

  async remove(id: string, userId: string) {
    const existing = await this.prisma.tag.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException(`Tag '${id}' não encontrada.`);

    await this.prisma.tag.delete({ where: { id } });
    await this.audit.log({
      userId,
      entityType: 'Tag',
      entityId: id,
      action: AuditAction.DELETE,
      oldValues: existing,
    });
  }
}
