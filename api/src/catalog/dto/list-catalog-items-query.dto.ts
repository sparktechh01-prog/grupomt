import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import {
  CatalogItemOwnership,
  CatalogItemType,
  ExternalSubcategory,
} from '../../generated/prisma/client';

export class ListCatalogItemsQueryDto {
  @IsOptional() @IsEnum(CatalogItemOwnership) ownership?: CatalogItemOwnership;
  @IsOptional() @IsEnum(CatalogItemType) itemType?: CatalogItemType;
  @IsOptional()
  @IsEnum(ExternalSubcategory)
  externalSubcategory?: ExternalSubcategory;
  @IsOptional() @IsString() supplierId?: string;

  @IsOptional() @IsBoolean() @Type(() => Boolean) active?: boolean;

  @IsOptional() @IsString() search?: string;

  @IsOptional() @IsInt() @Min(1) @Type(() => Number) page?: number;
  @IsOptional() @IsInt() @Min(1) @Max(100) @Type(() => Number) limit?: number;
}
