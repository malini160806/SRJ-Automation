import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type InterviewSessionDocument = HydratedDocument<InterviewSession>;

export enum SessionStatus {
  NOT_STARTED = 'not_started',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  TERMINATED = 'terminated',
}

@Schema({ timestamps: true, collection: 'interview_sessions' })
export class InterviewSession {
  @Prop({ type: Types.ObjectId, ref: 'Candidate', required: true, unique: true })
  candidateId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Interview', required: true })
  interviewId!: Types.ObjectId;

  @Prop({ type: String, enum: SessionStatus, default: SessionStatus.NOT_STARTED })
  status!: SessionStatus;

  @Prop({ type: Number, default: 0 })
  currentQuestionIndex!: number;

  // Denormalized from the interview's question count at session start, so
  // submitAnswer doesn't need an extra round trip just to know when the
  // candidate has reached the last question.
  @Prop({ type: Number, default: 0 })
  totalQuestions!: number;

  @Prop({ type: Number, default: 0 })
  totalViolations!: number;

  @Prop({ type: Date, default: null })
  startedAt!: Date | null;

  @Prop({ type: Date, default: null })
  completedAt!: Date | null;

  @Prop({ type: String, default: null })
  terminationReason!: string | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const InterviewSessionSchema = SchemaFactory.createForClass(InterviewSession);
