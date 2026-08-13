import { IsNotEmpty, IsString } from 'class-validator';

export class AddTagDto {
  @IsString()
  @IsNotEmpty({ message: 'O nome da tag é obrigatório.' })
  name: string;
}
