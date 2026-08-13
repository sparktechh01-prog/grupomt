import { Type } from 'class-transformer';
import { IsArray, ValidateNested } from 'class-validator';
import { SetUserPermissionDto } from './set-user-permission.dto';

export class BulkSetPermissionsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SetUserPermissionDto)
  permissions: SetUserPermissionDto[];
}
