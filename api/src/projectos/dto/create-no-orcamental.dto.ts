import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { BudgetNodeLevel } from '../../generated/prisma/enums';

export class CreateNoOrcamentalDto {
  @IsEnum(BudgetNodeLevel, {
    message: `Nível inválido. Valores permitidos: ${Object.values(BudgetNodeLevel).join(', ')}`,
  })
  nivel: BudgetNodeLevel;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  codigo: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  designacao: string;

  /** Ausente/omitido = Edifício, filho directo do projecto (§5.2). */
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  parentId?: string;
}
