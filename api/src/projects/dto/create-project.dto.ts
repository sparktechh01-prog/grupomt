import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsDateString,
  IsUrl,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateProjectDto {
  @IsString()
  @IsNotEmpty({ message: 'O código do projecto é obrigatório.' })
  @MaxLength(50)
  code: string;

  @IsString()
  @IsNotEmpty({ message: 'O nome do projecto é obrigatório.' })
  @MaxLength(200)
  name: string;

  @IsOptional() @IsString() clientId?: string;

  // referencia SettingListItem categoria ORDER_CATEGORY
  @IsString()
  @IsNotEmpty({ message: 'A categoria do projecto é obrigatória.' })
  category: string;

  @IsOptional() @IsString() supervisorId?: string;
  @IsOptional() @IsString() location?: string;
  @IsOptional() @IsNumber() latitude?: number;
  @IsOptional() @IsNumber() longitude?: number;

  @IsOptional() @IsDateString() setupStartDate?: string;
  @IsOptional() @IsDateString() setupEndDate?: string;
  @IsOptional() @IsDateString() eventStartDate?: string;
  @IsOptional() @IsDateString() eventEndDate?: string;
  @IsOptional() @IsDateString() teardownStartDate?: string;
  @IsOptional() @IsDateString() teardownEndDate?: string;

  @IsOptional() @IsString() description?: string;
  @IsOptional()
  @IsString()
  @IsUrl({ require_tld: false }, { message: 'URL de foto inválido.' })
  photoUrl?: string;

  @IsOptional() @IsNumber() @Min(0) totalValueMzn?: number;
  @IsOptional() @IsNumber() @Min(0) estimatedCostMzn?: number;
}
