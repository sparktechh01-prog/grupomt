import { IsNotEmpty, IsString } from 'class-validator';

export class CreateLeadConditionDto {
  @IsString()
  @IsNotEmpty({ message: 'A descrição da condicionante é obrigatória.' })
  description: string;
}
