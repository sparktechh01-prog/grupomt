import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AuditService } from '../audit/audit.service';
import { AuditAction } from '../generated/prisma/client';
import { CreateDynamicFormDto } from './dto/create-dynamic-form.dto';
import { UpdateDynamicFormDto } from './dto/update-dynamic-form.dto';

@Injectable()
export class DynamicFormsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async create(dto: CreateDynamicFormDto, userId: string) {
    const form = await this.prisma.dynamicForm.create({
      data: {
        name: dto.name,
        schema: dto.schema as never,
        active: dto.active ?? true,
      },
    });
    await this.audit.log({
      userId,
      entityType: 'DynamicForm',
      entityId: form.id,
      action: AuditAction.CREATE,
      newValues: dto,
    });
    return form;
  }

  async findAll(activeOnly?: boolean) {
    return this.prisma.dynamicForm.findMany({
      where: activeOnly ? { active: true } : undefined,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const form = await this.prisma.dynamicForm.findUnique({ where: { id } });
    if (!form)
      throw new NotFoundException(`Formulário '${id}' não encontrado.`);
    return form;
  }

  async update(id: string, dto: UpdateDynamicFormDto, userId: string) {
    const existing = await this.findOne(id);
    const updated = await this.prisma.dynamicForm.update({
      where: { id },
      data: {
        ...dto,
        schema: dto.schema !== undefined ? (dto.schema as never) : undefined,
      },
    });
    await this.audit.log({
      userId,
      entityType: 'DynamicForm',
      entityId: id,
      action: AuditAction.UPDATE,
      oldValues: existing,
      newValues: dto,
    });
    return updated;
  }

  async remove(id: string, userId: string) {
    const existing = await this.findOne(id);
    const responsesCount = await this.prisma.formResponse.count({
      where: { formId: id },
    });

    if (responsesCount > 0) {
      // Preserva histórico — nunca apaga um formulário já respondido, apenas desactiva.
      const deactivated = await this.prisma.dynamicForm.update({
        where: { id },
        data: { active: false },
      });
      await this.audit.log({
        userId,
        entityType: 'DynamicForm',
        entityId: id,
        action: AuditAction.UPDATE,
        oldValues: existing,
        newValues: { active: false },
      });
      return deactivated;
    }

    await this.prisma.dynamicForm.delete({ where: { id } });
    await this.audit.log({
      userId,
      entityType: 'DynamicForm',
      entityId: id,
      action: AuditAction.DELETE,
      oldValues: existing,
    });
    return { id, deleted: true };
  }
}
