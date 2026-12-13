import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { QuestionType } from './question.schema.js';

export type CandidateAnswerDocument = HydratedDocument<CandidateAnswer>;

export enum SubmissionStatus {
  ANSWERED = 'answered',
  AUTO_SUBMITTED = 'auto_submitted',
  SKIPPED = 'skipped',
}

@Schema({ timestamps: { createdAt: 'submittedAt', updatedAt: false }, collection: 'candidate_answers' })
export class CandidateAnswer {
  @Prop({ type: Types.ObjectId, ref: 'InterviewSession', required: true, index: true })
  sessionId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Question', default: null })
  questionId!: Types.ObjectId | null;

  @Prop({ type: String, required: true })
  questionTextSnapshot!: string;

  @Prop({ type: String, default: null })
  questionImageUrlSnapshot!: string | null;

  @Prop({ type: String, enum: QuestionType, required: true })
  questionType!: QuestionType;

  @Prop({ type: Number, required: true })
  questionOrder!: number;

  @Prop({ type: String, default: null })
  answerText!: string | null;

  @Prop({ type: Number, required: true })
  timeTakenSeconds!: number;

  @Prop({ type: String, enum: SubmissionStatus, default: SubmissionStatus.ANSWERED })
  submissionStatus!: SubmissionStatus;

  submittedAt?: Date;
}

export const CandidateAnswerSchema = SchemaFactory.createForClass(CandidateAnswer);
