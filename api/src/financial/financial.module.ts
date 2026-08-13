import { Module } from '@nestjs/common';
import { BlobStorageService } from '../common/blob-storage.service';
import { FinancialController } from './financial.controller';
import { FinancialService } from './financial.service';

@Module({
  controllers: [FinancialController],
  providers: [FinancialService, BlobStorageService],
  exports: [FinancialService],
})
export class FinancialModule {}
