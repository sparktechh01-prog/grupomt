import {
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

/**
 * Fields any authenticated user can update on their own profile.
 * Sensitive fields (role, status, email) are deliberately excluded.
 */
export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string;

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
  @IsUrl({ require_tld: false }, { message: 'URL de avatar inválido.' })
  avatarUrl?: string;
}
