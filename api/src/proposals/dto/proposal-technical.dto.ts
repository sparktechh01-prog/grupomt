import { IsArray, IsOptional, IsString } from 'class-validator';

export class ProposalTechnicalDto {
  @IsOptional() @IsString() scopeDescription?: string;
  @IsOptional() @IsString() technicalRequirements?: string;
  @IsOptional() @IsString() equipmentNotes?: string;
  @IsOptional() @IsString() staffNotes?: string;

  // itens da checklist técnica (SettingListItem categoria TECHNICAL_REQUIREMENT_ITEM)
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  itemIds?: string[];
}
