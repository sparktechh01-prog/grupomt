import { IsArray, IsEnum, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import {
  PermissionSection,
  PermissionLevel,
} from '../../generated/prisma/client';

export class PermissionEntryDto {
  @IsEnum(PermissionSection)
  section: PermissionSection;

  @IsEnum(PermissionLevel)
  level: PermissionLevel;
}

export class SetPermissionsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PermissionEntryDto)
  permissions: PermissionEntryDto[];
}
