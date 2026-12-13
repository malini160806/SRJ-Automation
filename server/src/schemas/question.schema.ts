import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type QuestionDocument = HydratedDocument<Question>;

export enum QuestionType {
  MCQ = 'mcq',
  DESCRIPTIVE = 'descriptive',
}

@Schema({ timestamps: { createdAt: 'createdAt', updatedAt: false }, collection: 'questions' })
export class Question {
  @Prop({ type: Types.ObjectId, ref: 'Interview', required: true, index: true })
  interviewId!: Types.ObjectId;

  @Prop({ type: String, enum: QuestionType, default: QuestionType.DESCRIPTIVE })
  type!: QuestionType;

  @Prop({ type: String, required: true })
  text!: string;

  @Prop({ type: [String], default: undefined })
  options?: string[] | null;

  // A reference/drawing image the candidate must read to answer (e.g. a
  // machining drawing for a "write a program for this component" question).
  // Stored as a path the client app serves directly (e.g. "/part-b/question-1.png").
  @Prop({ type: String, default: null })
  imageUrl!: string | null;

  @Prop({ type: Number, required: true })
  durationSeconds!: number;

  @Prop({ type: Number, required: true })
  orderIndex!: number;

  createdAt?: Date;
}

export const QuestionSchema = SchemaFactory.createForClass(Question);

// submitAnswer looks up the candidate's current question by this exact pair
// on every answer — index it so that stays fast as question sets grow.
QuestionSchema.index({ interviewId: 1, orderIndex: 1 });
