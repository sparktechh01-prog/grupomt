import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class ListFormResponsesQueryDto {
  @IsOptional() @IsString() formId?: string;
  @IsOptional() @IsString() clientId?: string;
  @IsOptional() @IsString() projectId?: string;

  @IsOptional() @IsInt() @Min(1) @Type(() => Number) page?: number;
  @IsOptional() @IsInt() @Min(1) @Max(100) @Type(() => Number) limit?: number;
}
