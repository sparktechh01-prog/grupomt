import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { Priority, TaskContextType } from '../../generated/prisma/client';

export class BulkTaskItemDto {
  @IsString()
  @IsNotEmpty({ message: 'O título da tarefa é obrigatório.' })
  title: string;

  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() assigneeId?: string;
  @IsOptional() @IsDateString() dueDate?: string;
  @IsOptional() @IsEnum(Priority) priority?: Priority;
  @IsOptional() @IsBoolean() requiresPhotoProof?: boolean;
}

export class BulkCreateTaskDto {
  @IsEnum(TaskContextType)
  contextType: TaskContextType;

  @IsString()
  @IsNotEmpty()
  contextId: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BulkTaskItemDto)
  tasks: BulkTaskItemDto[];
}
