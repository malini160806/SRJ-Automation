import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  Candidate,
  CandidateSchema,
  Interview,
  InterviewSchema,
  Question,
  QuestionSchema,
  InterviewSession,
  InterviewSessionSchema,
  CandidateAnswer,
  CandidateAnswerSchema,
  ActivityLog,
  ActivityLogSchema,
  CameraMonitoringLog,
  CameraMonitoringLogSchema,
  Admin,
  AdminSchema,
  Counter,
  CounterSchema,
} from '../schemas/index.js';

const models = MongooseModule.forFeature([
  { name: Candidate.name, schema: CandidateSchema },
  { name: Interview.name, schema: InterviewSchema },
  { name: Question.name, schema: QuestionSchema },
  { name: InterviewSession.name, schema: InterviewSessionSchema },
  { name: CandidateAnswer.name, schema: CandidateAnswerSchema },
  { name: ActivityLog.name, schema: ActivityLogSchema },
  { name: CameraMonitoringLog.name, schema: CameraMonitoringLogSchema },
  { name: Admin.name, schema: AdminSchema },
  { name: Counter.name, schema: CounterSchema },
]);

@Module({
  imports: [models],
  exports: [models],
})
export class DatabaseModule {}
