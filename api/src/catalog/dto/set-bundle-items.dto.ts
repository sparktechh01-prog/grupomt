import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

export class BundleItemInputDto {
  @IsString()
  @IsNotEmpty({ message: 'O artigo do subitem é obrigatório.' })
  itemId: string;

  @IsNumber()
  @Min(0.01)
  quantity: number;
}

export class SetBundleItemsDto {
  @IsArray()
  @ArrayMinSize(0)
  @ValidateNested({ each: true })
  @Type(() => BundleItemInputDto)
  items: BundleItemInputDto[];
}
