import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class ChangeMyPasswordDto {
  @IsString()
  currentPassword: string;

  @IsString()
  @MinLength(8, { message: 'Password deve ter pelo menos 8 caracteres.' })
  @MaxLength(100)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/, {
    message:
      'Password deve conter pelo menos uma maiúscula, uma minúscula e um número.',
  })
  newPassword: string;
}
