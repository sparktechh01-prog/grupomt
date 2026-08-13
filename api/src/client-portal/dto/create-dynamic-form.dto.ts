import {
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateDynamicFormDto {
  @IsString()
  @IsNotEmpty({ message: 'O nome do formulário é obrigatório.' })
  name: string;

  // Lista de campos: tipo, label, obrigatoriedade — schema JSON livre.
  @IsArray()
  schema: Record<string, unknown>[];

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
