import { PartialType, OmitType } from '@nestjs/mapped-types';
import { IsEnum, IsOptional } from 'class-validator';
import { ProposalSectionStatus } from '../../generated/prisma/client';
import { ProposalFinancialDto } from './proposal-financial.dto';

export class UpdateProposalFinancialDto extends PartialType(
  OmitType(ProposalFinancialDto, ['lines'] as const),
) {
  @IsOptional() @IsEnum(ProposalSectionStatus) status?: ProposalSectionStatus;
}
