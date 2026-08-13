import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { AttendanceStatus } from '../../generated/prisma/client';

export class CreateAttendanceDto {
  @IsString()
  @IsNotEmpty({ message: 'O colaborador é obrigatório.' })
  staffId: string;

  @IsDateString()
  date: string;

  @IsEnum(AttendanceStatus)
  status: AttendanceStatus;

  @IsOptional() @IsBoolean() isWeekend?: boolean;
  @IsOptional() @IsString() projectId?: string;
  @IsOptional() @IsNumber() @Min(0) overtimeHours?: number;
  @IsOptional() @IsString() notes?: string;
  @IsOptional() @IsString() justificationDocUrl?: string;
  @IsOptional() @IsString() justificationDocName?: string;
}
