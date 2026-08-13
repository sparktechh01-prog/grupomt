import { Type } from 'class-transformer';
import { IsArray, ValidateNested } from 'class-validator';
import { ProposalLineDto } from './proposal-line.dto';

export class ReplaceProposalLinesDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProposalLineDto)
  lines: ProposalLineDto[];
}
