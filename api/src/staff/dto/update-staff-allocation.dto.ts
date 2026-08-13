import { PartialType, OmitType } from '@nestjs/mapped-types';
import { CreateStaffAllocationDto } from './create-staff-allocation.dto';

export class UpdateStaffAllocationDto extends PartialType(
  OmitType(CreateStaffAllocationDto, ['staffId', 'projectId'] as const),
) {}
