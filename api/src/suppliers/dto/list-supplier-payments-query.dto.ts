import { IsEnum, IsOptional, IsString } from 'class-validator';
import { SupplyStatus } from '../../generated/prisma/client';

export class ListSupplierPaymentsQueryDto {
  @IsOptional() @IsString() supplierId?: string;
  @IsOptional() @IsString() projectId?: string;
  @IsOptional() @IsEnum(SupplyStatus) status?: SupplyStatus;
}
