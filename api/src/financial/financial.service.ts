import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AuditService } from '../audit/audit.service';
import { BlobStorageService } from '../common/blob-storage.service';
import { AuditAction } from '../generated/prisma/client';
import { CreateFinancialEntryDto } from './dto/create-financial-entry.dto';
import { UpdateFinancialEntryDto } from './dto/update-financial-entry.dto';

@Injectable()
export class FinancialService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly blobStorage: BlobStorageService,
  ) {}

  private computeBalance(expected: number, paid: number) {
    return expected - paid;
  }

  async findAll(projectId: string) {
    return this.prisma.financialEntry.findMany({
      where: { projectId },
      include: { attachments: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(projectId: string, id: string) {
    const entry = await this.prisma.financialEntry.findFirst({
      where: { id, projectId },
      include: { attachments: true },
    });
    if (!entry)
      throw new NotFoundException(`Entrada financeira '${id}' não encontrada.`);
    return entry;
  }

  async create(
    projectId: string,
    dto: CreateFinancialEntryDto,
    userId: string,
  ) {
    const paidAmountMzn = dto.paidAmountMzn ?? 0;
    const entry = await this.prisma.financialEntry.create({
      data: {
        projectId,
        supplierName: dto.supplierName,
        description: dto.description,
        documentName: dto.documentName,
        invoiceNumber: dto.invoiceNumber,
        expectedAmountMzn: dto.expectedAmountMzn,
        paidAmountMzn,
        openBalanceMzn: this.computeBalance(
          dto.expectedAmountMzn,
          paidAmountMzn,
        ),
        extraExpensesMzn: dto.extraExpensesMzn,
        status: dto.status ?? 'PENDENTE',
        notes: dto.notes,
      },
    });
    await this.audit.log({
      userId,
      entityType: 'FinancialEntry',
      entityId: entry.id,
      action: AuditAction.CREATE,
      newValues: dto,
    });
    return entry;
  }

  async update(
    projectId: string,
    id: string,
    dto: UpdateFinancialEntryDto,
    userId: string,
  ) {
    const existing = await this.findOne(projectId, id);
    const expectedAmountMzn =
      dto.expectedAmountMzn ?? Number(existing.expectedAmountMzn);
    const paidAmountMzn = dto.paidAmountMzn ?? Number(existing.paidAmountMzn);

    const updated = await this.prisma.financialEntry.update({
      where: { id },
      data: {
        supplierName: dto.supplierName,
        description: dto.description,
        documentName: dto.documentName,
        invoiceNumber: dto.invoiceNumber,
        expectedAmountMzn: dto.expectedAmountMzn,
        paidAmountMzn: dto.paidAmountMzn,
        openBalanceMzn: this.computeBalance(expectedAmountMzn, paidAmountMzn),
        extraExpensesMzn: dto.extraExpensesMzn,
        status: dto.status,
        notes: dto.notes,
      },
    });
    await this.audit.log({
      userId,
      entityType: 'FinancialEntry',
      entityId: id,
      action: AuditAction.UPDATE,
      oldValues: existing,
      newValues: dto,
    });
    return updated;
  }

  async remove(projectId: string, id: string, userId: string) {
    const existing = await this.findOne(projectId, id);
    await this.prisma.financialEntry.delete({ where: { id } });
    await this.audit.log({
      userId,
      entityType: 'FinancialEntry',
      entityId: id,
      action: AuditAction.DELETE,
      oldValues: existing,
    });
  }

  // ── Anexos ──────────────────────────────────────────────────────────────────

  async addAttachment(
    projectId: string,
    id: string,
    file: Express.Multer.File,
    userId: string,
    displayName?: string,
  ) {
    await this.findOne(projectId, id);
    const stored = await this.blobStorage.upload(file, 'financial-entries');
    const attachment = await this.prisma.financialEntryAttachment.create({
      data: {
        financialEntryId: id,
        url: stored.url,
        filename: stored.filename,
        displayName,
        mimeType: stored.mimeType,
      },
    });
    await this.audit.log({
      userId,
      entityType: 'FinancialEntry',
      entityId: id,
      action: AuditAction.UPDATE,
      newValues: { attachmentAdded: stored.filename },
    });
    return attachment;
  }

  async removeAttachment(
    projectId: string,
    id: string,
    attachmentId: string,
    userId: string,
  ) {
    await this.findOne(projectId, id);
    await this.prisma.financialEntryAttachment.deleteMany({
      where: { id: attachmentId, financialEntryId: id },
    });
    await this.audit.log({
      userId,
      entityType: 'FinancialEntry',
      entityId: id,
      action: AuditAction.DELETE,
      oldValues: { attachmentId },
    });
  }

  // ── Resumo / gráficos ─────────────────────────────────────────────────────

  async summary(projectId: string) {
    const entries = await this.prisma.financialEntry.findMany({
      where: { projectId },
    });

    const totalExpected = entries.reduce(
      (sum, e) => sum + Number(e.expectedAmountMzn),
      0,
    );
    const totalPaid = entries.reduce(
      (sum, e) => sum + Number(e.paidAmountMzn),
      0,
    );
    const totalExtraExpenses = entries.reduce(
      (sum, e) => sum + Number(e.extraExpensesMzn ?? 0),
      0,
    );
    const totalOpenBalance = entries.reduce(
      (sum, e) => sum + Number(e.openBalanceMzn),
      0,
    );

    const bySupplier = Object.values(
      entries.reduce(
        (acc, e) => {
          acc[e.supplierName] ??= {
            supplierName: e.supplierName,
            expectedAmountMzn: 0,
            paidAmountMzn: 0,
          };
          acc[e.supplierName].expectedAmountMzn += Number(e.expectedAmountMzn);
          acc[e.supplierName].paidAmountMzn += Number(e.paidAmountMzn);
          return acc;
        },
        {} as Record<
          string,
          {
            supplierName: string;
            expectedAmountMzn: number;
            paidAmountMzn: number;
          }
        >,
      ),
    );

    const byStatus = Object.values(
      entries.reduce(
        (acc, e) => {
          acc[e.status] ??= { status: e.status, count: 0, totalMzn: 0 };
          acc[e.status].count += 1;
          acc[e.status].totalMzn += Number(e.expectedAmountMzn);
          return acc;
        },
        {} as Record<
          string,
          { status: string; count: number; totalMzn: number }
        >,
      ),
    );

    return {
      totalExpected,
      totalPaid,
      totalExtraExpenses,
      totalOpenBalance,
      bySupplier,
      byStatus,
    };
  }

  /** Categorias de documento marcadas como obrigatórias (SettingListItem) sem documento correspondente no projecto. */
  async missingRequiredDocuments(projectId: string) {
    const [requiredCategories, documents] = await Promise.all([
      this.prisma.settingListItem.findMany({
        where: { category: 'DOCUMENT_CATEGORY', required: true },
      }),
      this.prisma.projectDocument.findMany({
        where: { projectId },
        select: { category: true },
      }),
    ]);

    const present = new Set(documents.map((d) => d.category).filter(Boolean));
    return requiredCategories
      .filter((c) => !present.has(c.label))
      .map((c) => ({ id: c.id, label: c.label }));
  }
}
