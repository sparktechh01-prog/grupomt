import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AuditService } from '../audit/audit.service';
import { AuditAction } from '../generated/prisma/client';
import { UpdateCompanySettingsDto } from './dto/update-company-settings.dto';

/**
 * CompanySettings é uma tabela singleton (Módulo 12) — deve existir sempre
 * uma única linha. `get()` implementa semântica get-or-create.
 */
@Injectable()
export class CompanySettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async get() {
    let settings = await this.prisma.companySettings.findFirst();
    if (!settings) {
      settings = await this.prisma.companySettings.create({ data: {} });
    }
    return settings;
  }

  async update(dto: UpdateCompanySettingsDto, userId: string) {
    const settings = await this.get();

    const updated = await this.prisma.companySettings.update({
      where: { id: settings.id },
      data: dto,
    });

    await this.audit.log({
      userId,
      entityType: 'CompanySettings',
      entityId: settings.id,
      action: AuditAction.UPDATE,
      oldValues: settings,
      newValues: dto,
    });

    return updated;
  }
}
