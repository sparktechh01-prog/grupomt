import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AuditService } from '../audit/audit.service';
import {
  AuditAction,
  PermissionLevel,
  PermissionSection,
} from '../generated/prisma/client';
import { SetUserPermissionDto } from './dto/set-user-permission.dto';
import { BulkSetPermissionsDto } from './dto/bulk-set-permissions.dto';

/**
 * Gestão de níveis de acesso por secção (Módulo 10). Cada UserPermission
 * concede VIEW ou EDIT a um utilizador para uma secção específica da
 * plataforma. Papéis SUPER_ADMIN e DIRECTOR têm sempre acesso total,
 * independentemente das permissões registadas.
 */
@Injectable()
export class AccessControlService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private async ensureUserExists(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user)
      throw new NotFoundException(`Utilizador '${userId}' não encontrado.`);
    return user;
  }

  async listForUser(userId: string) {
    await this.ensureUserExists(userId);
    return this.prisma.userPermission.findMany({
      where: { userId },
      orderBy: { section: 'asc' },
    });
  }

  async setOne(userId: string, dto: SetUserPermissionDto, callerId: string) {
    await this.ensureUserExists(userId);

    const permission = await this.prisma.userPermission.upsert({
      where: { userId_section: { userId, section: dto.section } },
      create: { userId, section: dto.section, level: dto.level },
      update: { level: dto.level },
    });

    await this.audit.log({
      userId: callerId,
      entityType: 'UserPermission',
      entityId: userId,
      action: AuditAction.UPDATE,
      newValues: dto,
    });

    return permission;
  }

  async setBulk(userId: string, dto: BulkSetPermissionsDto, callerId: string) {
    await this.ensureUserExists(userId);

    await this.prisma.$transaction([
      this.prisma.userPermission.deleteMany({ where: { userId } }),
      this.prisma.userPermission.createMany({
        data: dto.permissions.map((p) => ({
          userId,
          section: p.section,
          level: p.level,
        })),
      }),
    ]);

    await this.audit.log({
      userId: callerId,
      entityType: 'UserPermission',
      entityId: userId,
      action: AuditAction.UPDATE,
      newValues: { permissions: dto.permissions },
    });

    return this.listForUser(userId);
  }

  async removeOne(
    userId: string,
    section: PermissionSection,
    callerId: string,
  ) {
    await this.ensureUserExists(userId);

    await this.prisma.userPermission.deleteMany({ where: { userId, section } });

    await this.audit.log({
      userId: callerId,
      entityType: 'UserPermission',
      entityId: userId,
      action: AuditAction.DELETE,
      oldValues: { section },
    });
  }

  /**
   * Helper de autorização para uso futuro por guards/outros módulos.
   * SUPER_ADMIN e DIRECTOR têm sempre acesso; para os restantes papéis
   * (incluindo CLIENT) o acesso depende de existir uma UserPermission
   * explícita com o nível suficiente.
   */
  async hasAccess(
    userId: string,
    role: string,
    section: PermissionSection,
    level: PermissionLevel,
  ): Promise<boolean> {
    if (role === 'SUPER_ADMIN' || role === 'DIRECTOR') return true;

    const perm = await this.prisma.userPermission.findUnique({
      where: { userId_section: { userId, section } },
    });
    if (!perm) return false;
    if (level === 'VIEW') return true;
    return perm.level === 'EDIT';
  }
}
