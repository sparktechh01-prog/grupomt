import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateStaffAllocationDto {
  @IsString()
  @IsNotEmpty({ message: 'O colaborador é obrigatório.' })
  staffId: string;

  @IsString()
  @IsNotEmpty({ message: 'O projecto é obrigatório.' })
  projectId: string;

  @IsNumber()
  @Min(0.5)
  allocatedDays: number;

  @IsOptional() @IsString() roleOnProject?: string;
}
