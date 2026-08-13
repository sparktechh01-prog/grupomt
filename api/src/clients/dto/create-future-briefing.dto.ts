import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { LeadTemperature } from '../../generated/prisma/client';

export class CreateFutureBriefingDto {
  @IsString()
  @IsNotEmpty({ message: 'A descrição é obrigatória.' })
  description: string;

  @IsOptional() @IsNumber() @Min(0) estimatedBudgetMzn?: number;

  @IsOptional()
  @IsEnum(LeadTemperature)
  temperature?: LeadTemperature;
}
