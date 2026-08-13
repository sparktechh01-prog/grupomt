import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import {
  Priority,
  TaskContextType,
  TaskStatus,
} from '../../generated/prisma/client';

export class ListTasksQueryDto {
  @IsOptional() @IsEnum(TaskContextType) contextType?: TaskContextType;
  @IsOptional() @IsString() contextId?: string;
  @IsOptional() @IsString() assigneeId?: string;
  @IsOptional() @IsEnum(TaskStatus) status?: TaskStatus;
  @IsOptional() @IsEnum(Priority) priority?: Priority;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  overdue?: boolean;

  @IsOptional() @IsInt() @Min(1) @Type(() => Number) page?: number;
  @IsOptional() @IsInt() @Min(1) @Max(100) @Type(() => Number) limit?: number;
}
