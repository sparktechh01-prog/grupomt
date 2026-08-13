import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { Priority, TaskContextType } from '../../generated/prisma/client';

export class CreateTaskDto {
  @IsString()
  @IsNotEmpty({ message: 'O título da tarefa é obrigatório.' })
  title: string;

  @IsOptional() @IsString() description?: string;

  @IsEnum(TaskContextType)
  contextType: TaskContextType;

  @IsString()
  @IsNotEmpty({ message: 'O contexto da tarefa é obrigatório.' })
  contextId: string;

  @IsOptional() @IsString() assigneeId?: string;

  @IsOptional() @IsDateString() dueDate?: string;

  @IsOptional() @IsEnum(Priority) priority?: Priority;

  @IsOptional() @IsBoolean() requiresPhotoProof?: boolean;
}
