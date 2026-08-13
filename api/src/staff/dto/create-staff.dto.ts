import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { StaffEmploymentType } from '../../generated/prisma/client';

export class CreateStaffDto {
  @IsString()
  @IsNotEmpty({ message: 'O nome completo é obrigatório.' })
  fullName: string;

  @IsString()
  @IsNotEmpty({ message: 'A função é obrigatória.' })
  role: string;

  @IsOptional() @IsString() userId?: string;

  @IsEnum(StaffEmploymentType)
  employmentType: StaffEmploymentType;

  @IsNumber()
  @Min(0)
  dailyCostMzn: number;

  @IsOptional() @IsBoolean() active?: boolean;
  @IsOptional() @IsString() availability?: string;
}
