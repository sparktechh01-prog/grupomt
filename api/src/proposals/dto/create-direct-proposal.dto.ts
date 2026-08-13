import { IsNotEmpty, IsString } from 'class-validator';
import { CreateProposalDto } from './create-proposal.dto';

/** Proposta criada directamente, sem Pedido de origem (regra 3.3). */
export class CreateDirectProposalDto extends CreateProposalDto {
  @IsString()
  @IsNotEmpty({ message: 'O cliente é obrigatório.' })
  clientId: string;

  // referencia SettingListItem categoria ORDER_CATEGORY
  @IsString()
  @IsNotEmpty({ message: 'A categoria é obrigatória.' })
  category: string;
}
