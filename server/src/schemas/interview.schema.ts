import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type InterviewDocument = HydratedDocument<Interview>;

@Schema({ timestamps: { createdAt: 'createdAt', updatedAt: false }, collection: 'interviews' })
export class Interview {
  @Prop({ type: String, required: true, trim: true })
  department!: string;

  @Prop({ type: String, required: true, trim: true })
  title!: string;

  @Prop({ type: Boolean, default: true })
  isActive!: boolean;

  // Used as a fallback interview when a candidate's typed department doesn't
  // exactly match any configured one, so no candidate is ever blocked from
  // attending. At most one interview should have this set.
  @Prop({ type: Boolean, default: false })
  isDefault!: boolean;

  createdAt?: Date;
}

export const InterviewSchema = SchemaFactory.createForClass(Interview);
