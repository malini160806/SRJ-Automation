import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type CameraMonitoringLogDocument = HydratedDocument<CameraMonitoringLog>;

export enum CameraEventType {
  NO_FACE = 'no_face',
  MULTIPLE_FACES = 'multiple_faces',
  OUT_OF_FRAME = 'out_of_frame',
  FACE_RESUMED = 'face_resumed',
  PHONE_DETECTED = 'phone_detected',
}

@Schema({ timestamps: { createdAt: 'createdAt', updatedAt: false }, collection: 'camera_monitoring_logs' })
export class CameraMonitoringLog {
  @Prop({ type: Types.ObjectId, ref: 'InterviewSession', required: true, index: true })
  sessionId!: Types.ObjectId;

  @Prop({ type: String, enum: CameraEventType, required: true })
  type!: CameraEventType;

  @Prop({ type: Date, required: true })
  startedAt!: Date;

  @Prop({ type: Date, default: null })
  endedAt!: Date | null;

  @Prop({ type: Number, default: null })
  durationSeconds!: number | null;

  createdAt?: Date;
}

export const CameraMonitoringLogSchema = SchemaFactory.createForClass(CameraMonitoringLog);
