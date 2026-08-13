import { Module } from '@nestjs/common';
import { BlobStorageService } from '../common/blob-storage.service';
import { LeadsController } from './leads.controller';
import { LeadsService } from './leads.service';

@Module({
  controllers: [LeadsController],
  providers: [LeadsService, BlobStorageService],
  exports: [LeadsService],
})
export class LeadsModule {}
