import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AuditService } from '../audit/audit.service';
import { AuditAction } from '../generated/prisma/client';
import { BlobStorageService } from '../common/blob-storage.service';
import { CreateAttendanceDto } from './dto/create-attendance.dto';
import { UpdateAttendanceDto } from './dto/update-attendance.dto';
import { ListAttendanceQueryDto } from './dto/list-attendance-query.dto';

@Injectable()
export class AttendanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly blobStorage: BlobStorageService,
  ) {}

  async create(dto: CreateAttendanceDto, userId: string) {
    const staff = await this.prisma.staff.findUnique({
      where: { id: dto.staffId },
    });
    if (!staff)
      throw new BadRequestException('O colaborador seleccionado não existe.');

    if (dto.projectId) {
      const project = await this.prisma.project.findUnique({
        where: { id: dto.projectId },
      });
      if (!project)
        throw new BadRequestException('O projecto seleccionado não existe.');
    }

    const date = new Date(dto.date);

    const existing = await this.prisma.attendance.findUnique({
      where: { staffId_date: { staffId: dto.staffId, date } },
    });
    if (existing) {
      throw new ConflictException(
        'Já existe um registo de assiduidade para este colaborador nesta data.',
      );
    }

    const attendance = await this.prisma.attendance.create({
      data: {
        staffId: dto.staffId,
        date,
        status: dto.status,
        isWeekend: dto.isWeekend,
        projectId: dto.projectId,
        overtimeHours: dto.overtimeHours,
        notes: dto.notes,
        justificationDocUrl: dto.justificationDocUrl,
        justificationDocName: dto.justificationDocName,
        recordedById: userId,
      },
    });
    await this.audit.log({
      userId,
      entityType: 'Attendance',
      entityId: attendance.id,
      action: AuditAction.CREATE,
      newValues: dto,
    });
    return attendance;
  }

  async findAll(query: ListAttendanceQueryDto) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where = {
      ...(query.staffId && { staffId: query.staffId }),
      ...(query.projectId && { projectId: query.projectId }),
      ...(query.status && { status: query.status }),
      ...((query.from || query.to) && {
        date: {
          ...(query.from && { gte: new Date(query.from) }),
          ...(query.to && { lte: new Date(query.to) }),
        },
      }),
    };

    const [data, total] = await Promise.all([
      this.prisma.attendance.findMany({
        where,
        skip,
        take: limit,
        orderBy: { date: 'desc' },
        include: {
          staff: { select: { id: true, fullName: true } },
          project: { select: { id: true, code: true, name: true } },
        },
      }),
      this.prisma.attendance.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  async findOne(id: string) {
    const attendance = await this.prisma.attendance.findUnique({
      where: { id },
      include: {
        staff: { select: { id: true, fullName: true } },
        project: { select: { id: true, code: true, name: true } },
      },
    });
    if (!attendance)
      throw new NotFoundException(
        `Registo de assiduidade '${id}' não encontrado.`,
      );
    return attendance;
  }

  async update(id: string, dto: UpdateAttendanceDto, userId: string) {
    const existing = await this.findOne(id);

    if (dto.projectId) {
      const project = await this.prisma.project.findUnique({
        where: { id: dto.projectId },
      });
      if (!project)
        throw new BadRequestException('O projecto seleccionado não existe.');
    }

    const updated = await this.prisma.attendance.update({
      where: { id },
      data: {
        status: dto.status,
        isWeekend: dto.isWeekend,
        projectId: dto.projectId,
        overtimeHours: dto.overtimeHours,
        notes: dto.notes,
        justificationDocUrl: dto.justificationDocUrl,
        justificationDocName: dto.justificationDocName,
      },
    });
    await this.audit.log({
      userId,
      entityType: 'Attendance',
      entityId: id,
      action: AuditAction.UPDATE,
      oldValues: existing,
      newValues: dto,
    });
    return updated;
  }

  async updateWithDoc(
    id: string,
    dto: UpdateAttendanceDto,
    file: Express.Multer.File | undefined,
    userId: string,
  ) {
    if (file) {
      const stored = await this.blobStorage.upload(
        file,
        'attendance-justifications',
      );
      dto.justificationDocUrl = stored.url;
      // Preserve custom name sent by client; only fall back to original filename
      if (!dto.justificationDocName) dto.justificationDocName = stored.filename;
    }
    return this.update(id, dto, userId);
  }

  async createWithDoc(
    dto: CreateAttendanceDto,
    file: Express.Multer.File | undefined,
    userId: string,
  ) {
    if (file) {
      const stored = await this.blobStorage.upload(
        file,
        'attendance-justifications',
      );
      dto.justificationDocUrl = stored.url;
      if (!dto.justificationDocName) dto.justificationDocName = stored.filename;
    }
    return this.create(dto, userId);
  }

  async remove(id: string, userId: string) {
    const existing = await this.findOne(id);
    await this.prisma.attendance.delete({ where: { id } });
    await this.audit.log({
      userId,
      entityType: 'Attendance',
      entityId: id,
      action: AuditAction.DELETE,
      oldValues: existing,
    });
  }

  /** Resumo mensal de assiduidade por estado — útil para revisão de folha de pagamento. */
  async monthlySummary(staffId: string, year: number, month: number) {
    const staff = await this.prisma.staff.findUnique({
      where: { id: staffId },
    });
    if (!staff)
      throw new NotFoundException(`Colaborador '${staffId}' não encontrado.`);

    const start = new Date(Date.UTC(year, month - 1, 1));
    const end = new Date(Date.UTC(year, month, 1));

    const groups = await this.prisma.attendance.groupBy({
      by: ['status'],
      where: { staffId, date: { gte: start, lt: end } },
      _count: true,
    });

    return {
      staffId,
      year,
      month,
      summary: groups.map((g) => ({ status: g.status, count: g._count })),
    };
  }

  // ── Folhas de presença mensais ────────────────────────────────────────────

  async listSheets(staffId: string, year?: number, month?: number) {
    return this.prisma.staffAttendanceSheet.findMany({
      where: {
        staffId,
        ...(year !== undefined && { year }),
        ...(month !== undefined && { month }),
      },
      include: {
        uploadedBy: { select: { id: true, name: true } },
      },
      orderBy: [{ year: 'desc' }, { month: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async uploadSheet(
    staffId: string,
    year: number,
    month: number,
    file: Express.Multer.File,
    userId: string,
    displayName?: string,
  ) {
    const staff = await this.prisma.staff.findUnique({
      where: { id: staffId },
    });
    if (!staff) throw new BadRequestException('Colaborador não encontrado.');

    const stored = await this.blobStorage.upload(file, 'attendance-sheets');

    const sheet = await this.prisma.staffAttendanceSheet.create({
      data: {
        staffId,
        year,
        month,
        fileUrl: stored.url,
        fileName: displayName?.trim() || stored.filename,
        mimeType: stored.mimeType,
        uploadedById: userId,
      },
      include: { uploadedBy: { select: { id: true, name: true } } },
    });

    await this.audit.log({
      userId,
      entityType: 'StaffAttendanceSheet',
      entityId: sheet.id,
      action: AuditAction.CREATE,
      newValues: { staffId, year, month, fileName: stored.filename },
    });

    return sheet;
  }

  async renameSheet(sheetId: string, fileName: string, userId: string) {
    const name = fileName?.trim();
    if (!name)
      throw new BadRequestException('O nome do documento é obrigatório.');

    const existing = await this.prisma.staffAttendanceSheet.findUnique({
      where: { id: sheetId },
    });
    if (!existing)
      throw new NotFoundException('Folha de presença não encontrada.');

    const sheet = await this.prisma.staffAttendanceSheet.update({
      where: { id: sheetId },
      data: { fileName: name },
      include: { uploadedBy: { select: { id: true, name: true } } },
    });

    await this.audit.log({
      userId,
      entityType: 'StaffAttendanceSheet',
      entityId: sheetId,
      action: AuditAction.UPDATE,
      oldValues: { fileName: existing.fileName },
      newValues: { fileName: name },
    });

    return sheet;
  }

  async deleteSheet(sheetId: string, userId: string) {
    const sheet = await this.prisma.staffAttendanceSheet.findUnique({
      where: { id: sheetId },
    });
    if (!sheet)
      throw new NotFoundException('Folha de presença não encontrada.');

    await this.prisma.staffAttendanceSheet.delete({ where: { id: sheetId } });

    await this.audit.log({
      userId,
      entityType: 'StaffAttendanceSheet',
      entityId: sheetId,
      action: AuditAction.DELETE,
      oldValues: sheet,
    });
  }
}
