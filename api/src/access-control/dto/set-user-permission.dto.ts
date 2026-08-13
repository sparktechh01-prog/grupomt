import { IsEnum, IsNotEmpty } from 'class-validator';
import {
  PermissionLevel,
  PermissionSection,
} from '../../generated/prisma/client';

export class SetUserPermissionDto {
  @IsEnum(PermissionSection)
  @IsNotEmpty()
  section: PermissionSection;

  @IsEnum(PermissionLevel)
  @IsNotEmpty()
  level: PermissionLevel;
}
