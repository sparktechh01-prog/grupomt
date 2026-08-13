import { Type } from 'class-transformer';
import { IsInt, IsNumber, IsOptional, Min } from 'class-validator';

export class UpdateCompanySettingsDto {
  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  lowConversionThreshold?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  preproductionMealCostPerDayMzn?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  preproductionTransportCostPerDayMzn?: number;
}
