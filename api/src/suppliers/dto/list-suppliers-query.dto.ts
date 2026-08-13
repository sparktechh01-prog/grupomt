import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { ExternalSubcategory } from '../../generated/prisma/client';

export class ListSuppliersQueryDto {
  @IsOptional() @IsEnum(ExternalSubcategory) subcategory?: ExternalSubcategory;
  @IsOptional() @IsString() search?: string;

  @IsOptional() @IsInt() @Min(1) @Type(() => Number) page?: number;
  @IsOptional() @IsInt() @Min(1) @Max(100) @Type(() => Number) limit?: number;
}
