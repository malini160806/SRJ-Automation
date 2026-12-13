import { IsNotEmpty, MaxLength } from 'class-validator';

export class TerminateSessionDto {
  @IsNotEmpty()
  @MaxLength(200)
  reason!: string;
}
