import {
  IsEnum,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { UserRole } from '../enums/user-role.enum';
import { UserStatus } from '../enums/user-status.enum';

/**
 * Used by SUPER_ADMIN (all fields) and HR_MANAGER (fields without role/status).
 * Permission boundaries are enforced in UsersService, not by DTO.
 */
export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;

  @IsOptional()
  @IsEnum(UserStatus)
  status?: UserStatus;

  @IsOptional()
  @IsString()
  @Matches(/^\+?[\d\s\-().]{7,20}$/, {
    message: 'Número de telefone inválido.',
  })
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  functionalArea?: string;

  @IsOptional()
  @IsUrl({}, { message: 'URL de avatar inválido.' })
  avatarUrl?: string;
}
