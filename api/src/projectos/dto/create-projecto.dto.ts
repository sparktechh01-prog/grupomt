import {
  IsDateString,
  IsEnum,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ProjectStatus, ProjectType } from '../../generated/prisma/enums';

export class CreateProjectoDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  designacao: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  donoObra: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  financiador?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  fiscalizacao?: string;

  @IsEnum(ProjectType)
  tipo: ProjectType;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  localizacao: string;

  @IsOptional()
  @IsLatitude()
  latitude?: number;

  @IsOptional()
  @IsLongitude()
  longitude?: number;

  @IsNumber()
  @IsPositive()
  valorContratado: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  percentagemAdiantamento?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  percentagemContingencias?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  taxaIva?: number;

  @IsInt()
  @IsPositive()
  prazoDias: number;

  @IsString()
  @IsNotEmpty()
  gestorProjectoId: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  periodoGarantiaMeses?: number;

  // data_consignacao (§5.1) não entra aqui — só é registada na transição
  // Planeamento -> Activo (ver TransitionProjectoDto), nunca na criação.
}

export class TransitionProjectoDto {
  @IsEnum(ProjectStatus, {
    message: `Estado inválido. Valores permitidos: ${Object.values(ProjectStatus).join(', ')}`,
  })
  estado: ProjectStatus;

  @IsOptional()
  @IsDateString()
  dataConsignacao?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  justificativa?: string;
}
