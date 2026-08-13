import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { LeadSource, Priority } from '../../generated/prisma/client';

class LeadConditionDto {
  @IsString()
  @IsNotEmpty({ message: 'A descrição da condicionante é obrigatória.' })
  description: string;
}

export class CreateLeadDto {
  @IsString()
  @IsNotEmpty({ message: 'O cliente é obrigatório.' })
  clientId: string;

  // referencia SettingListItem categoria ORDER_CATEGORY
  @IsString()
  @IsNotEmpty({ message: 'A categoria do pedido é obrigatória.' })
  category: string;

  // ── Evento ───────────────────────────────────────────────────────────────
  @IsString()
  @IsNotEmpty({ message: 'O nome do evento é obrigatório.' })
  eventName: string;

  @IsOptional()
  @IsString()
  eventType?: string;

  @IsString()
  @IsNotEmpty({ message: 'O briefing é obrigatório.' })
  briefing: string;

  @IsOptional() @IsString() requirements?: string;
  @IsOptional() @IsInt() @Min(1) expectedGuests?: number;
  @IsOptional() @IsString() venueName?: string;
  @IsOptional() @IsString() venueAddress?: string;
  @IsOptional() @IsNumber() latitude?: number;
  @IsOptional() @IsNumber() longitude?: number;
  @IsOptional() @IsDateString() eventDate?: string;
  @IsOptional() @IsDateString() eventStartDate?: string;
  @IsOptional() @IsDateString() eventEndDate?: string;
  @IsOptional() @IsDateString() setupDate?: string;
  @IsOptional() @IsDateString() teardownDate?: string;
  // Data desejada pelo cliente para receber a proposta
  @IsOptional() @IsDateString() clientRequestedDate?: string;
  // Data prevista pela empresa para entrega da proposta
  @IsOptional() @IsDateString() companyPlannedDate?: string;

  // ── Comercial ────────────────────────────────────────────────────────────
  // Exibido na UI como "Budget do Cliente"
  @IsOptional() @IsNumber() @Min(0) estimatedBudgetMzn?: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  requiredCategories?: string[];

  // Itens de requisitos específicos (SettingListItem categoria ORDER_REQUIREMENT_ITEM)
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  requirementItemIds?: string[];

  @IsOptional()
  @IsEnum(Priority)
  priority?: Priority;

  @IsOptional()
  @IsEnum(LeadSource)
  source?: LeadSource;

  @IsOptional() @IsString() ownerId?: string;
  @IsOptional() @IsString() notes?: string;

  // Preenchido quando o Pedido nasce de uma Oportunidade Futura (Módulo 7)
  @IsOptional() @IsString() futureBriefingId?: string;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => LeadConditionDto)
  conditions?: LeadConditionDto[];
}
