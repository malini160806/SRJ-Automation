import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ActivityLogDocument = HydratedDocument<ActivityLog>;

export enum ActivityType {
  TAB_SWITCH = 'tab_switch',
  VISIBILITY_HIDDEN = 'visibility_hidden',
  VISIBILITY_VISIBLE = 'visibility_visible',
  WINDOW_BLUR = 'window_blur',
  WINDOW_FOCUS = 'window_focus',
  FULLSCREEN_EXIT = 'fullscreen_exit',
  FULLSCREEN_ENTER = 'fullscreen_enter',
  COPY_ATTEMPT = 'copy_attempt',
  PASTE_ATTEMPT = 'paste_attempt',
  RIGHT_CLICK = 'right_click',
}

@Schema({ timestamps: { createdAt: 'occurredAt', updatedAt: false }, collection: 'activity_logs' })
export class ActivityLog {
  @Prop({ type: Types.ObjectId, ref: 'InterviewSession', required: true, index: true })
  sessionId!: Types.ObjectId;

  @Prop({ type: String, enum: ActivityType, required: true })
  type!: ActivityType;

  @Prop({ type: Object, default: null })
  meta!: Record<string, unknown> | null;

  occurredAt?: Date;
}

export const ActivityLogSchema = SchemaFactory.createForClass(ActivityLog);
