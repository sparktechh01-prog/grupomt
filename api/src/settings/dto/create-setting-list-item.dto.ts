import {
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsInt,
  IsString,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export const SETTING_CATEGORIES = [
  'SUPPLIER_SUBCATEGORY',
  'EVENT_TYPE',
  'DEFAULT_CONDITION',
  'ORDER_CATEGORY',
  'ORDER_REQUIREMENT_ITEM',
  'TECHNICAL_REQUIREMENT_ITEM',
  'REJECTION_REASON',
  'DOCUMENT_CATEGORY',
] as const;

export type SettingCategory = (typeof SETTING_CATEGORIES)[number];

export class CreateSettingListItemDto {
  @IsString()
  @IsIn(SETTING_CATEGORIES)
  category: SettingCategory;

  @IsString()
  @IsNotEmpty()
  label: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  sortOrder?: number;

  // usado apenas pela categoria DOCUMENT_CATEGORY — marca documentos obrigatórios no projecto
  @IsOptional()
  @IsBoolean()
  required?: boolean;
}
