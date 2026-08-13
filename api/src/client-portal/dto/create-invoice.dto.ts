import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { InvoiceDocType } from '../../generated/prisma/client';

export class CreateInvoiceDto {
  @IsString()
  @IsNotEmpty({ message: 'O projecto é obrigatório.' })
  projectId: string;

  @IsString()
  @IsNotEmpty({ message: 'O cliente é obrigatório.' })
  clientId: string;

  @IsEnum(InvoiceDocType)
  type: InvoiceDocType;

  @IsString()
  @IsNotEmpty({ message: 'O ficheiro da factura/recibo é obrigatório.' })
  fileUrl: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  amountMzn?: number;

  @IsOptional()
  @IsDateString()
  issuedAt?: string;
}
