import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';
import { SubmissionStatus } from '../../../schemas/index.js';

export class SubmitAnswerDto {
  @IsNotEmpty({ message: 'Question ID is required' })
  questionId!: string;

  @IsOptional()
  @IsString()
  answerText?: string | null;

  @IsInt()
  @Min(0)
  timeTakenSeconds!: number;

  @IsOptional()
  @IsEnum(SubmissionStatus)
  submissionStatus?: SubmissionStatus;
}
