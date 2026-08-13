import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { Priority, LeadStatus } from '../../generated/prisma/client';

export class ListLeadsQueryDto {
  @IsOptional() @IsEnum(LeadStatus) status?: LeadStatus;
  @IsOptional() @IsEnum(Priority) priority?: Priority;
  @IsOptional() @IsString() category?: string;
  @IsOptional() @IsString() ownerId?: string;
  @IsOptional() @IsString() clientId?: string;
  @IsOptional() @IsString() search?: string;

  @IsOptional() @IsInt() @Min(1) @Type(() => Number) page?: number;
  @IsOptional() @IsInt() @Min(1) @Max(100) @Type(() => Number) limit?: number;
}
