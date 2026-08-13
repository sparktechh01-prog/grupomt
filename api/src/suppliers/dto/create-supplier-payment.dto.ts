import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateSupplierPaymentDto {
  @IsString()
  @IsNotEmpty({ message: 'O fornecedor é obrigatório.' })
  supplierId: string;

  @IsOptional() @IsString() projectId?: string;

  @IsNumber()
  @Min(0.01)
  amountMzn: number;

  @IsOptional() @IsString() reference?: string;
  @IsOptional() @IsString() notes?: string;
}
