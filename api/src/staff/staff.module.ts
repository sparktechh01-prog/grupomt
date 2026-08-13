import { Module } from '@nestjs/common';
import { StaffController } from './staff.controller';
import { StaffService } from './staff.service';
import { AttendanceController } from './attendance.controller';
import { AttendanceService } from './attendance.service';
import { BlobStorageService } from '../common/blob-storage.service';

@Module({
  controllers: [StaffController, AttendanceController],
  providers: [StaffService, AttendanceService, BlobStorageService],
  exports: [StaffService, AttendanceService],
})
export class StaffModule {}
