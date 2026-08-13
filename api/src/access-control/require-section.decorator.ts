import { SetMetadata } from '@nestjs/common';
import { PermissionLevel, PermissionSection } from '../generated/prisma/client';

export const PERMISSION_SECTION_KEY = 'PERMISSION_SECTION';

export interface RequiredSection {
  section: PermissionSection;
  level: PermissionLevel;
}

/**
 * Exige que o utilizador tenha, na tabela UserPermission, o nível indicado
 * para a secção dada (SUPER_ADMIN/DIRECTOR têm sempre acesso). Combina-se
 * com @Roles(), que continua a decidir quem pode sequer chegar ao endpoint.
 */
export const RequireSection = (
  section: PermissionSection,
  level: PermissionLevel = PermissionLevel.VIEW,
) => SetMetadata(PERMISSION_SECTION_KEY, { section, level });
