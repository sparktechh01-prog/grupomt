import {
  IsBoolean,
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateImportantDateDto {
  @IsString()
  @IsNotEmpty({ message: 'O nome da data é obrigatório.' })
  name: string;

  @IsDateString()
  date: string;

  @IsOptional()
  @IsBoolean()
  recurring?: boolean;

  @IsOptional()
  @IsBoolean()
  visibleToClients?: boolean;
}
