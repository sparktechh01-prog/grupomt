import {
  IsArray,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { ExternalSubcategory } from '../../generated/prisma/client';

export class CreateSupplierDto {
  @IsString()
  @IsNotEmpty({ message: 'O nome do fornecedor é obrigatório.' })
  name: string;

  @IsOptional() @IsString() contactName?: string;

  @IsOptional() @IsEmail() email?: string;

  @IsOptional() @IsString() phone?: string;

  @IsOptional()
  @IsArray()
  @IsEnum(ExternalSubcategory, { each: true })
  subcategories?: ExternalSubcategory[];

  @IsOptional() @IsString() notes?: string;
}
