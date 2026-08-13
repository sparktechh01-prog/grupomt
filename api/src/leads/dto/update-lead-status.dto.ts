import { IsEnum, IsOptional, IsString } from 'class-validator';
import { LeadStatus } from '../../generated/prisma/client';

export class UpdateLeadStatusDto {
  @IsEnum(LeadStatus)
  status: LeadStatus;

  @IsOptional()
  @IsString()
  lostReason?: string;
}
