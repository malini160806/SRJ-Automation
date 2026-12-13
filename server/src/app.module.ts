import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { CandidatesModule } from './modules/candidates/candidates.module.js';
import { InterviewsModule } from './modules/interviews/interviews.module.js';
import { SessionsModule } from './modules/sessions/sessions.module.js';
import { AdminAuthModule } from './modules/admin-auth/admin-auth.module.js';
import { AdminModule } from './modules/admin/admin.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRoot(
      process.env.MONGODB_URI ?? 'mongodb://localhost:27017/interview_system',
    ),
    CandidatesModule,
    InterviewsModule,
    SessionsModule,
    AdminAuthModule,
    AdminModule,
  ],
})
export class AppModule {}
