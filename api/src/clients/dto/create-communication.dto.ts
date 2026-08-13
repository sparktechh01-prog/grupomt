import { IsDateString, IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { CommunicationChannel } from '../../generated/prisma/client';

export class CreateCommunicationDto {
  @IsEnum(CommunicationChannel)
  channel: CommunicationChannel;

  @IsString()
  @IsNotEmpty({ message: 'O resumo da comunicação é obrigatório.' })
  summary: string;

  @IsDateString()
  occurredAt: string;
}
