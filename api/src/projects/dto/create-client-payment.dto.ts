import {
  IsPositive,
  IsDateString,
  IsOptional,
  IsString,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateClientPaymentDto {
  @Type(() => Number)
  @IsPositive()
  amountMzn: number;

  @IsDateString()
  paidAt: string;

  @IsOptional()
  @IsString()
  reference?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
