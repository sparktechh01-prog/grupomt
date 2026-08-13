import { IsNotEmpty, IsString } from 'class-validator';

export class CreatePhotoProofDto {
  @IsString()
  @IsNotEmpty({ message: 'O URL da fotografia é obrigatório.' })
  url: string;
}
