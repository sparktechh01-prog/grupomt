import { PartialType } from '@nestjs/mapped-types';
import { IsEnum, IsOptional } from 'class-validator';
import { ProposalSectionStatus } from '../../generated/prisma/client';
import { ProposalTechnicalDto } from './proposal-technical.dto';

export class UpdateProposalTechnicalDto extends PartialType(
  ProposalTechnicalDto,
) {
  @IsOptional() @IsEnum(ProposalSectionStatus) status?: ProposalSectionStatus;
}
