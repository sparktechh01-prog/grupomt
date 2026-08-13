import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import {
  CatalogItemOwnership,
  CatalogItemType,
  ExternalSubcategory,
} from '../../generated/prisma/client';

export class CreateCatalogItemDto {
  @IsOptional() @IsString() code?: string;

  @IsString()
  @IsNotEmpty({ message: 'O nome do artigo é obrigatório.' })
  name: string;

  @IsEnum(CatalogItemOwnership)
  ownership: CatalogItemOwnership;

  @IsOptional() @IsEnum(CatalogItemType) itemType?: CatalogItemType;

  @IsOptional()
  @IsEnum(ExternalSubcategory)
  externalSubcategory?: ExternalSubcategory;

  @IsOptional() @IsString() supplierId?: string;

  @IsOptional() @IsNumber() @Min(0) baseCostMzn?: number;

  @IsOptional() @IsNumber() @Min(0) basePriceMzn?: number;

  @IsOptional() @IsString() unit?: string;

  @IsOptional() @IsInt() @Min(0) totalQuantity?: number;

  @IsOptional() @IsString() description?: string;

  @IsOptional() @IsBoolean() active?: boolean;
}
