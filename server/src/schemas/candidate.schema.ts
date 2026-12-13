import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type CandidateDocument = HydratedDocument<Candidate>;

@Schema({ timestamps: { createdAt: 'createdAt', updatedAt: false }, collection: 'candidates' })
export class Candidate {
  @Prop({ type: String, required: true, trim: true })
  fullName!: string;

  @Prop({ type: String, required: true, unique: true, trim: true })
  registrationNumber!: string;

  @Prop({ type: String, required: true, trim: true })
  mobileNumber!: string;

  @Prop({ type: String, required: true, unique: true, lowercase: true, trim: true })
  email!: string;

  @Prop({ type: String, required: true, trim: true })
  department!: string;

  @Prop({ type: String, required: true, unique: true })
  interviewId!: string;

  createdAt?: Date;
}

export const CandidateSchema = SchemaFactory.createForClass(Candidate);
