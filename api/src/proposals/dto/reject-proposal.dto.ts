import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class RejectProposalDto {
  // referencia SettingListItem categoria REJECTION_REASON
  @IsString()
  @IsNotEmpty({ message: 'O motivo de recusa é obrigatório.' })
  rejectionReasonItemId: string;

  @IsOptional() @IsString() rejectionReason?: string;
}
