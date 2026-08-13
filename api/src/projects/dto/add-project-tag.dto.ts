import { IsNotEmpty, IsString } from 'class-validator';

export class AddProjectTagDto {
  @IsString()
  @IsNotEmpty({ message: 'O nome da tag é obrigatório.' })
  name: string;
}
