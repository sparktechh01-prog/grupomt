import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class ProposalLineDto {
  @IsOptional() @IsString() catalogItemId?: string;

  @IsString()
  @IsNotEmpty({ message: 'A descrição da linha é obrigatória.' })
  description: string;

  @IsNumber() @Min(0.01) quantity: number;

  @IsOptional() @IsString() unit?: string;

  @IsNumber() @Min(0) unitCostMzn: number;

  @IsNumber() @Min(0) unitPriceMzn: number;

  @IsOptional() @IsInt() @Min(0) sortOrder?: number;
}
