import { IsNotEmpty, IsObject, IsOptional, IsString } from 'class-validator';

export class SubmitFormResponseDto {
  @IsString()
  @IsNotEmpty({ message: 'O formulário é obrigatório.' })
  formId: string;

  @IsOptional()
  @IsString()
  projectId?: string;

  // Respostas armazenadas como JSON — payload arbitrário conforme o schema do formulário.
  @IsObject()
  data: Record<string, unknown>;
}
