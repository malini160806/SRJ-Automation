import { IsNotEmpty } from 'class-validator';

export class StartSessionDto {
  @IsNotEmpty({ message: 'Test ID is required' })
  interviewId!: string;
}
