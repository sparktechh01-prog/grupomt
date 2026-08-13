import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AuditService } from '../audit/audit.service';
import { AuditAction } from '../generated/prisma/client';
import { CreateStaffDto } from './dto/create-staff.dto';
import { UpdateStaffDto } from './dto/update-staff.dto';
import { ListStaffQueryDto } from './dto/list-staff-query.dto';
import { CreateTeamDto } from './dto/create-team.dto';
import { CreateStaffAllocationDto } from './dto/create-staff-allocation.dto';
import { UpdateStaffAllocationDto } from './dto/update-staff-allocation.dto';

@Injectable()
export class StaffService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  // ── Staff ────────────────────────────────────────────────────────────────

  private async ensureUserAvailable(userId: string, ignoreStaffId?: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user)
      throw new BadRequestException('O utilizador seleccionado não existe.');

    const existingStaff = await this.prisma.staff.findUnique({
      where: { userId },
    });
    if (existingStaff && existingStaff.id !== ignoreStaffId) {
      throw new ConflictException(
        'Este utilizador já está associado a outro colaborador.',
      );
    }
  }

  async create(dto: CreateStaffDto, userId: string) {
    if (dto.userId) {
      await this.ensureUserAvailable(dto.userId);
    }

    const staff = await this.prisma.staff.create({
      data: {
        fullName: dto.fullName,
        role: dto.role,
        userId: dto.userId,
        employmentType: dto.employmentType,
        dailyCostMzn: dto.dailyCostMzn,
        active: dto.active,
        availability: dto.availability,
      },
    });
    await this.audit.log({
      userId,
      entityType: 'Staff',
      entityId: staff.id,
      action: AuditAction.CREATE,
      newValues: dto,
    });
    return staff;
  }

  async findAll(query: ListStaffQueryDto) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where = {
      ...(query.employmentType && { employmentType: query.employmentType }),
      ...(query.active !== undefined && { active: query.active }),
      ...(query.search && {
        OR: [
          {
            fullName: { contains: query.search, mode: 'insensitive' as const },
          },
          { role: { contains: query.search, mode: 'insensitive' as const } },
        ],
      }),
    };

    const [data, total] = await Promise.all([
      this.prisma.staff.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
          _count: { select: { teamMemberships: true, allocations: true } },
        },
      }),
      this.prisma.staff.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  async findOne(id: string) {
    const staff = await this.prisma.staff.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true } },
        teamMemberships: { include: { team: true } },
        allocations: {
          include: {
            project: { select: { id: true, code: true, name: true } },
          },
        },
      },
    });
    if (!staff)
      throw new NotFoundException(`Colaborador '${id}' não encontrado.`);
    return staff;
  }

  async update(id: string, dto: UpdateStaffDto, userId: string) {
    const existing = await this.findOne(id);

    if (dto.userId && dto.userId !== existing.userId) {
      await this.ensureUserAvailable(dto.userId, id);
    }

    const updated = await this.prisma.staff.update({
      where: { id },
      data: {
        fullName: dto.fullName,
        role: dto.role,
        userId: dto.userId,
        employmentType: dto.employmentType,
        dailyCostMzn: dto.dailyCostMzn,
        active: dto.active,
        availability: dto.availability,
      },
    });
    await this.audit.log({
      userId,
      entityType: 'Staff',
      entityId: id,
      action: AuditAction.UPDATE,
      oldValues: existing,
      newValues: dto,
    });
    return updated;
  }

  async remove(id: string, userId: string) {
    await this.findOne(id);
    const updated = await this.prisma.staff.update({
      where: { id },
      data: { active: false },
    });
    await this.audit.log({
      userId,
      entityType: 'Staff',
      entityId: id,
      action: AuditAction.UPDATE,
      newValues: { deactivated: true },
    });
    return updated;
  }

  // ── Equipas ──────────────────────────────────────────────────────────────

  async createTeam(dto: CreateTeamDto, userId: string) {
    const team = await this.prisma.team.create({ data: { name: dto.name } });
    await this.audit.log({
      userId,
      entityType: 'Team',
      entityId: team.id,
      action: AuditAction.CREATE,
      newValues: dto,
    });
    return team;
  }

  async updateTeam(id: string, dto: CreateTeamDto, userId: string) {
    const team = await this.prisma.team.findUnique({ where: { id } });
    if (!team) throw new NotFoundException(`Equipa '${id}' não encontrada.`);
    const updated = await this.prisma.team.update({
      where: { id },
      data: { name: dto.name },
    });
    await this.audit.log({
      userId,
      entityType: 'Team',
      entityId: id,
      action: AuditAction.UPDATE,
      oldValues: { name: team.name },
      newValues: { name: dto.name },
    });
    return updated;
  }

  async listTeams() {
    return this.prisma.team.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        members: {
          include: {
            staff: {
              select: {
                id: true,
                fullName: true,
                role: true,
                employmentType: true,
                dailyCostMzn: true,
              },
            },
          },
        },
      },
    });
  }

  async findTeam(id: string) {
    const team = await this.prisma.team.findUnique({
      where: { id },
      include: {
        members: {
          include: {
            staff: {
              select: {
                id: true,
                fullName: true,
                role: true,
                employmentType: true,
                dailyCostMzn: true,
              },
            },
          },
        },
      },
    });
    if (!team) throw new NotFoundException(`Equipa '${id}' não encontrada.`);
    return team;
  }

  async addTeamMember(teamId: string, staffId: string, userId: string) {
    await this.findTeam(teamId);

    const staff = await this.prisma.staff.findUnique({
      where: { id: staffId },
    });
    if (!staff)
      throw new BadRequestException('O colaborador seleccionado não existe.');

    const existing = await this.prisma.teamMember.findUnique({
      where: { teamId_staffId: { teamId, staffId } },
    });
    if (existing)
      throw new ConflictException(
        'Este colaborador já pertence a esta equipa.',
      );

    const member = await this.prisma.teamMember.create({
      data: { teamId, staffId },
    });
    await this.audit.log({
      userId,
      entityType: 'Team',
      entityId: teamId,
      action: AuditAction.UPDATE,
      newValues: { memberAdded: staffId },
    });
    return member;
  }

  async removeTeamMember(teamId: string, staffId: string, userId: string) {
    await this.findTeam(teamId);
    await this.prisma.teamMember.deleteMany({ where: { teamId, staffId } });
    await this.audit.log({
      userId,
      entityType: 'Team',
      entityId: teamId,
      action: AuditAction.UPDATE,
      newValues: { memberRemoved: staffId },
    });
  }

  async deleteTeam(id: string, userId: string) {
    await this.findTeam(id);
    await this.prisma.team.delete({ where: { id } });
    await this.audit.log({
      userId,
      entityType: 'Team',
      entityId: id,
      action: AuditAction.DELETE,
      oldValues: { id },
    });
  }

  // ── Alocações ────────────────────────────────────────────────────────────

  async createAllocation(dto: CreateStaffAllocationDto, userId: string) {
    const staff = await this.prisma.staff.findUnique({
      where: { id: dto.staffId },
    });
    if (!staff)
      throw new BadRequestException('O colaborador seleccionado não existe.');
    if (!staff.active)
      throw new BadRequestException(
        'Não é possível alocar um colaborador inactivo.',
      );

    const project = await this.prisma.project.findUnique({
      where: { id: dto.projectId },
    });
    if (!project)
      throw new BadRequestException('O projecto seleccionado não existe.');

    const costMzn = dto.allocatedDays * Number(staff.dailyCostMzn);

    const allocation = await this.prisma.staffAllocation.create({
      data: {
        staffId: dto.staffId,
        projectId: dto.projectId,
        allocatedDays: dto.allocatedDays,
        roleOnProject: dto.roleOnProject,
        costMzn,
      },
    });
    await this.audit.log({
      userId,
      entityType: 'StaffAllocation',
      entityId: allocation.id,
      action: AuditAction.CREATE,
      newValues: dto,
    });
    return allocation;
  }

  async listAllocations(params: { staffId?: string; projectId?: string }) {
    const where = {
      ...(params.staffId && { staffId: params.staffId }),
      ...(params.projectId && { projectId: params.projectId }),
    };

    return this.prisma.staffAllocation.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        staff: { select: { id: true, fullName: true } },
        project: { select: { id: true, code: true, name: true } },
      },
    });
  }

  async updateAllocation(
    id: string,
    dto: UpdateStaffAllocationDto,
    userId: string,
  ) {
    const existing = await this.prisma.staffAllocation.findUnique({
      where: { id },
    });
    if (!existing)
      throw new NotFoundException(`Alocação '${id}' não encontrada.`);

    let costMzn: number | undefined;
    if (dto.allocatedDays !== undefined) {
      const staff = await this.prisma.staff.findUnique({
        where: { id: existing.staffId },
      });
      if (!staff)
        throw new BadRequestException(
          'O colaborador associado a esta alocação não existe.',
        );
      costMzn = dto.allocatedDays * Number(staff.dailyCostMzn);
    }

    const updated = await this.prisma.staffAllocation.update({
      where: { id },
      data: {
        allocatedDays: dto.allocatedDays,
        roleOnProject: dto.roleOnProject,
        costMzn,
      },
    });
    await this.audit.log({
      userId,
      entityType: 'StaffAllocation',
      entityId: id,
      action: AuditAction.UPDATE,
      oldValues: existing,
      newValues: dto,
    });
    return updated;
  }

  async removeAllocation(id: string, userId: string) {
    const existing = await this.prisma.staffAllocation.findUnique({
      where: { id },
    });
    if (!existing)
      throw new NotFoundException(`Alocação '${id}' não encontrada.`);

    await this.prisma.staffAllocation.delete({ where: { id } });
    await this.audit.log({
      userId,
      entityType: 'StaffAllocation',
      entityId: id,
      action: AuditAction.DELETE,
      oldValues: existing,
    });
  }
}
