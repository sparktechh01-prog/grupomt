import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

/** Estado único do projecto — visível tanto no admin como no Portal do Cliente. */
export const PROJECT_STATUS_VALUES = [
  'PLANNED',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
] as const;
export type ProjectStatusValue = (typeof PROJECT_STATUS_VALUES)[number];

export class UpdateProjectStatusDto {
  @IsIn(PROJECT_STATUS_VALUES)
  value: ProjectStatusValue;

  @IsOptional() @IsString() note?: string;
}
