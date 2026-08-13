import { IsOptional, IsString } from 'class-validator';

export class ListChecklistTemplatesQueryDto {
  @IsOptional() @IsString() category?: string;
}
