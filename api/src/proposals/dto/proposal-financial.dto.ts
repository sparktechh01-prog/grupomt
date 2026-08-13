import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { PaymentTermType } from '../../generated/prisma/client';
import { ProposalLineDto } from './proposal-line.dto';

export class ProposalFinancialDto {
  @IsOptional() @IsNumber() @Min(0) @Max(100) discountPct?: number;
  @IsOptional() @IsNumber() @Min(0) discountMzn?: number;
  @IsOptional() @IsNumber() @Min(0) @Max(100) taxPct?: number;

  @IsOptional() @IsEnum(PaymentTermType) paymentTermType?: PaymentTermType;
  @IsOptional() @IsString() paymentTermsDescription?: string;
  @IsOptional() @IsNumber() @Min(0) @Max(100) depositPct?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProposalLineDto)
  lines?: ProposalLineDto[];
}
