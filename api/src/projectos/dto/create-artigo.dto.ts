import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator';
import { ArtigoUnidade } from '../../generated/prisma/enums';

export class CreateArtigoDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  codigoArtigo: string;

  @IsString()
  @IsNotEmpty()
  descricao: string;

  @IsEnum(ArtigoUnidade, {
    message: `Unidade inválida. Valores permitidos: ${Object.values(ArtigoUnidade).join(', ')}`,
  })
  unidade: ArtigoUnidade;

  // > 0: um artigo contratado a zero não faz sentido, e protege
  // calcularPercentagemExecutada de uma divisão por zero mais a jusante.
  @IsNumber()
  @IsPositive()
  quantidadeContratada: number;

  @IsNumber()
  @IsPositive()
  precoUnitario: number;
}
