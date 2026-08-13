import {
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsString,
  Min,
} from 'class-validator';

export class CreateEquipmentAllocationDto {
  @IsString()
  @IsNotEmpty({ message: 'O artigo de catálogo é obrigatório.' })
  catalogItemId: string;

  @IsString()
  @IsNotEmpty({ message: 'O projecto é obrigatório.' })
  projectId: string;

  @IsInt()
  @Min(1)
  quantity: number;

  @IsDateString()
  startDate: string;

  @IsDateString()
  endDate: string;
}
