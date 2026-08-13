import { Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, Max, Min } from 'class-validator';

export class ListImportantDatesQueryDto {
  @IsOptional() @IsInt() @Type(() => Number) year?: number;

  @IsOptional() @IsBoolean() @Type(() => Boolean) visibleToClients?: boolean;

  @IsOptional() @IsInt() @Min(1) @Type(() => Number) page?: number;
  @IsOptional() @IsInt() @Min(1) @Max(100) @Type(() => Number) limit?: number;
}
