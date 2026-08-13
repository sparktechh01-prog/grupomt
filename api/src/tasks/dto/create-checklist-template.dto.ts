import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { UserRole } from '../../users/enums/user-role.enum';

export class ChecklistTemplateItemDto {
  @IsString()
  @IsNotEmpty({ message: 'O título do item é obrigatório.' })
  title: string;

  @IsOptional() @IsBoolean() requiresPhotoProof?: boolean;

  @IsOptional() @IsEnum(UserRole) defaultAssigneeRole?: UserRole;

  @IsOptional() @IsInt() @Min(0) sortOrder?: number;
}

export class CreateChecklistTemplateDto {
  @IsString()
  @IsNotEmpty({ message: 'A categoria é obrigatória.' })
  category: string;

  @IsString()
  @IsNotEmpty({ message: 'O nome do modelo de checklist é obrigatório.' })
  name: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ChecklistTemplateItemDto)
  items: ChecklistTemplateItemDto[];
}
