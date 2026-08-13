import { IsEnum } from 'class-validator';
import { SupplyStatus } from '../../generated/prisma/client';

export class UpdateSupplierPaymentStatusDto {
  @IsEnum(SupplyStatus)
  status: SupplyStatus;
}
