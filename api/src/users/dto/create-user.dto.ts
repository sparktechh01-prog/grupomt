import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { UserRole } from '../enums/user-role.enum';
import { UserStatus } from '../enums/user-status.enum';

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(120)
  name: string;

  @IsEmail({}, { message: 'Email inválido.' })
  email: string;

  @IsEnum(UserRole, {
    message: `Role inválido. Valores permitidos: ${Object.values(UserRole).join(', ')}`,
  })
  @IsNotEmpty()
  role: UserRole;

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
