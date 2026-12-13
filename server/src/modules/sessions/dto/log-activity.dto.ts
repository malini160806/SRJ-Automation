import { IsEnum, IsObject, IsOptional } from 'class-validator';
import { ActivityType } from '../../../schemas/index.js';

export class LogActivityDto {
  @IsEnum(ActivityType)
  type!: ActivityType;

  @IsOptional()
  @IsObject()
  meta?: Record<string, unknown>;
}
