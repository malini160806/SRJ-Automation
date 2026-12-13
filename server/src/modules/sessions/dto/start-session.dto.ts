import { IsNotEmpty } from 'class-validator';

export class StartSessionDto {
  @IsNotEmpty({ message: 'Interview ID is required' })
  interviewId!: string;
}
