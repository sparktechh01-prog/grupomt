import {
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

const FINANCIAL_ENTRY_STATUSES = [
  'PENDENTE',
  'PARCIAL',
  'PAGO',
  'ATRASADO',
] as const;

export class CreateFinancialEntryDto {
  @IsString()
  @IsNotEmpty({ message: 'O fornecedor é obrigatório.' })
  supplierName: string;

  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() documentName?: string;
  @IsOptional() @IsString() invoiceNumber?: string;

  @IsNumber() @Min(0) expectedAmountMzn: number;
  @IsOptional() @IsNumber() @Min(0) paidAmountMzn?: number;
  @IsOptional() @IsNumber() @Min(0) extraExpensesMzn?: number;

  @IsOptional()
  @IsString()
  @IsIn(FINANCIAL_ENTRY_STATUSES)
  status?: (typeof FINANCIAL_ENTRY_STATUSES)[number];

  @IsOptional() @IsString() notes?: string;
}
