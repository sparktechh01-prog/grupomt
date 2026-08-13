import { IsInt, IsNumber, IsOptional, Max, Min } from 'class-validator';

export class UpdateProjectProgressDto {
  @IsOptional() @IsInt() @Min(0) @Max(100) progressPct?: number;
  @IsOptional() @IsNumber() @Min(0) actualCostMzn?: number;
}
