import { IsDateString, IsOptional, IsString } from 'class-validator';

export class UpdateProposalDto {
  @IsOptional() @IsString() title?: string;
  @IsOptional() @IsDateString() validUntil?: string;
  @IsOptional() @IsDateString() eventDate?: string;
  @IsOptional() @IsDateString() setupDate?: string;
  @IsOptional() @IsDateString() teardownDate?: string;
}
