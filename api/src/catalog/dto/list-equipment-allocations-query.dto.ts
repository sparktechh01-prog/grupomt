import { IsDateString, IsOptional, IsString } from 'class-validator';

export class ListEquipmentAllocationsQueryDto {
  @IsOptional() @IsString() catalogItemId?: string;
  @IsOptional() @IsString() projectId?: string;
  @IsOptional() @IsDateString() from?: string;
  @IsOptional() @IsDateString() to?: string;
}
