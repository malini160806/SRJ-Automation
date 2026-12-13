import { IsEnum, IsISO8601, IsInt, IsOptional, Min } from 'class-validator';
import { CameraEventType } from '../../../schemas/index.js';

export class LogCameraEventDto {
  @IsEnum(CameraEventType)
  type!: CameraEventType;

  @IsISO8601()
  startedAt!: string;

  @IsOptional()
  @IsISO8601()
  endedAt?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  durationSeconds?: number;
}
