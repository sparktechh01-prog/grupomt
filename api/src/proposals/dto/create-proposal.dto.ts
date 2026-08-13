import { Type } from 'class-transformer';
import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { ProposalTechnicalDto } from './proposal-technical.dto';
import { ProposalFinancialDto } from './proposal-financial.dto';

export class CreateProposalDto {
  @IsString()
  @IsNotEmpty({ message: 'O título da proposta é obrigatório.' })
  title: string;

  @IsOptional() @IsDateString() validUntil?: string;
  @IsOptional() @IsDateString() eventDate?: string;
  @IsOptional() @IsDateString() setupDate?: string;
  @IsOptional() @IsDateString() teardownDate?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => ProposalTechnicalDto)
  technical?: ProposalTechnicalDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => ProposalFinancialDto)
  financial?: ProposalFinancialDto;
}
