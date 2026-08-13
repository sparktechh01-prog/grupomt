import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { ClientKind } from '../../generated/prisma/client';

export class CreateClientDto {
  // opcional — se omitido, o service infere a partir da presença de "company"
  @IsOptional()
  @IsEnum(ClientKind)
  clientType?: ClientKind;

  @IsString()
  @IsNotEmpty({ message: 'O nome do cliente é obrigatório.' })
  name: string;

  // obrigatório quando clientType = EMPRESA (validado no service)
  @IsOptional() @IsString() company?: string;
  @IsOptional() @IsString() nuit?: string;

  @IsEmail({}, { message: 'Email do cliente inválido.' })
  email: string;

  @IsOptional() @IsString() phone?: string;
  @IsOptional() @IsDateString() lastContactAt?: string;
  @IsOptional() @IsString() notes?: string;
}
