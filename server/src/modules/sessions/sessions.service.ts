import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  ActivityLog,
  ActivityLogDocument,
  ActivityType,
  Candidate,
  CandidateAnswer,
  CandidateAnswerDocument,
  CandidateDocument,
  CameraEventType,
  CameraMonitoringLog,
  CameraMonitoringLogDocument,
  Interview,
  InterviewDocument,
  InterviewSession,
  InterviewSessionDocument,
  Question,
  QuestionDocument,
  SessionStatus,
  SubmissionStatus,
} from '../../schemas/index.js';
import { StartSessionDto } from './dto/start-session.dto.js';
import { SubmitAnswerDto } from './dto/submit-answer.dto.js';
import { LogActivityDto } from './dto/log-activity.dto.js';
import { LogCameraEventDto } from './dto/log-camera-event.dto.js';
import { resolveInterviewForDepartment } from '../../common/resolve-interview.js';

const NON_VIOLATION_ACTIVITY_TYPES = new Set<ActivityType>([
  ActivityType.VISIBILITY_VISIBLE,
  ActivityType.WINDOW_FOCUS,
  ActivityType.FULLSCREEN_ENTER,
]);

@Injectable()
export class SessionsService {
  constructor(
    @InjectModel(Candidate.name) private readonly candidateModel: Model<CandidateDocument>,
    @InjectModel(Interview.name) private readonly interviewModel: Model<InterviewDocument>,
    @InjectModel(Question.name) private readonly questionModel: Model<QuestionDocument>,
    @InjectModel(InterviewSession.name)
    private readonly sessionModel: Model<InterviewSessionDocument>,
    @InjectModel(CandidateAnswer.name)
    private readonly answerModel: Model<CandidateAnswerDocument>,
    @InjectModel(ActivityLog.name) private readonly activityLogModel: Model<ActivityLogDocument>,
    @InjectModel(CameraMonitoringLog.name)
    private readonly cameraLogModel: Model<CameraMonitoringLogDocument>,
  ) {}

  private async getOrderedQuestions(interviewId: Types.ObjectId) {
    return this.questionModel.find({ interviewId }).sort({ orderIndex: 1 });
  }

  async startSession(dto: StartSessionDto) {
    const candidate = await this.candidateModel.findOne({ interviewId: dto.interviewId.trim() });
    if (!candidate) {
      throw new NotFoundException('No candidate found for this Interview ID.');
    }

    const interview = await resolveInterviewForDepartment(this.interviewModel, candidate.department);
    if (!interview) {
      throw new NotFoundException('No interviews are configured yet. Please contact the administrator.');
    }

    // Independent reads — run concurrently instead of paying for two
    // sequential round trips.
    const [questions, existingSession] = await Promise.all([
      this.getOrderedQuestions(interview._id),
      this.sessionModel.findOne({ candidateId: candidate._id }),
    ]);
    if (questions.length === 0) {
      throw new NotFoundException('This interview has no questions configured.');
    }

    let session = existingSession;

    if (session && session.status === SessionStatus.COMPLETED) {
      throw new ForbiddenException('This interview has already been completed and cannot be retaken.');
    }
    if (session && session.status === SessionStatus.TERMINATED) {
      throw new ForbiddenException(
        'This interview was ended early due to a policy violation and cannot be retaken.',
      );
    }

    if (!session) {
      session = await this.sessionModel.create({
        candidateId: candidate._id,
        interviewId: interview._id,
        status: SessionStatus.IN_PROGRESS,
        currentQuestionIndex: 0,
        totalQuestions: questions.length,
        startedAt: new Date(),
      });
    } else if (session.status === SessionStatus.NOT_STARTED) {
      session.status = SessionStatus.IN_PROGRESS;
      session.startedAt = new Date();
      session.totalQuestions = questions.length;
      await session.save();
    }

    return this.buildSessionPayload(session, candidate, interview, questions);
  }

  private buildSessionPayload(
    session: InterviewSessionDocument,
    candidate: CandidateDocument,
    interview: InterviewDocument,
    questions: QuestionDocument[],
  ) {
    const totalDurationSeconds = questions.reduce((sum, q) => sum + q.durationSeconds, 0);
    return {
      sessionId: session._id.toString(),
      status: session.status,
      currentQuestionIndex: session.currentQuestionIndex,
      startedAt: session.startedAt,
      candidate: {
        fullName: candidate.fullName,
        department: candidate.department,
        interviewId: candidate.interviewId,
      },
      interview: {
        title: interview.title,
        department: interview.department,
        totalDurationSeconds,
        totalQuestions: questions.length,
        questions: questions.map((q, index) => ({
          questionId: q._id.toString(),
          order: index + 1,
          type: q.type,
          text: q.text,
          options: q.options ?? null,
          imageUrl: q.imageUrl ?? null,
          durationSeconds: q.durationSeconds,
        })),
      },
    };
  }

  async getSessionStatus(sessionId: string) {
    const session = await this.findSessionOrThrow(sessionId);
    return {
      sessionId: session._id.toString(),
      status: session.status,
      currentQuestionIndex: session.currentQuestionIndex,
      totalViolations: session.totalViolations,
      startedAt: session.startedAt,
      completedAt: session.completedAt,
    };
  }

  private async findSessionOrThrow(sessionId: string): Promise<InterviewSessionDocument> {
    if (!Types.ObjectId.isValid(sessionId)) {
      throw new BadRequestException('Invalid session ID.');
    }
    const session = await this.sessionModel.findById(sessionId);
    if (!session) {
      throw new NotFoundException('Interview session not found.');
    }
    return session;
  }

  async submitAnswer(sessionId: string, dto: SubmitAnswerDto) {
    const session = await this.findSessionOrThrow(sessionId);

    if (session.status === SessionStatus.COMPLETED) {
      return { isComplete: true, nextQuestionIndex: session.currentQuestionIndex };
    }
    if (session.status !== SessionStatus.IN_PROGRESS) {
      throw new BadRequestException('Interview session has not been started.');
    }

    // Only the one question the candidate is currently on, not the whole set —
    // the total count needed below is already on the session document.
    const expected = await this.questionModel.findOne({
      interviewId: session.interviewId,
      orderIndex: session.currentQuestionIndex,
    });

    if (!expected) {
      session.status = SessionStatus.COMPLETED;
      session.completedAt = new Date();
      await session.save();
      return { isComplete: true, nextQuestionIndex: session.currentQuestionIndex };
    }

    if (expected._id.toString() !== dto.questionId) {
      throw new BadRequestException(
        'Submitted answer does not match the current question. Answers must be submitted in order.',
      );
    }

    session.currentQuestionIndex += 1;
    const isComplete = session.currentQuestionIndex >= session.totalQuestions;
    if (isComplete) {
      session.status = SessionStatus.COMPLETED;
      session.completedAt = new Date();
    }

    // The answer insert and the session update touch different collections
    // and don't depend on each other's result — run them concurrently
    // instead of as two sequential writes.
    await Promise.all([
      this.answerModel.create({
        sessionId: session._id,
        questionId: expected._id,
        questionTextSnapshot: expected.text,
        questionImageUrlSnapshot: expected.imageUrl ?? null,
        questionType: expected.type,
        questionOrder: session.currentQuestionIndex,
        answerText: dto.answerText ?? null,
        timeTakenSeconds: dto.timeTakenSeconds,
        submissionStatus: dto.submissionStatus ?? SubmissionStatus.ANSWERED,
      }),
      session.save(),
    ]);

    return {
      isComplete,
      nextQuestionIndex: session.currentQuestionIndex,
    };
  }

  async logActivity(sessionId: string, dto: LogActivityDto) {
    const session = await this.findSessionOrThrow(sessionId);

    await this.activityLogModel.create({
      sessionId: session._id,
      type: dto.type,
      meta: dto.meta ?? null,
    });

    if (!NON_VIOLATION_ACTIVITY_TYPES.has(dto.type)) {
      session.totalViolations += 1;
      await session.save();
    }

    return { recorded: true, totalViolations: session.totalViolations };
  }

  async logCameraEvent(sessionId: string, dto: LogCameraEventDto) {
    const session = await this.findSessionOrThrow(sessionId);

    await this.cameraLogModel.create({
      sessionId: session._id,
      type: dto.type,
      startedAt: new Date(dto.startedAt),
      endedAt: dto.endedAt ? new Date(dto.endedAt) : null,
      durationSeconds: dto.durationSeconds ?? null,
    });

    if (dto.type !== CameraEventType.FACE_RESUMED) {
      session.totalViolations += 1;
      await session.save();
    }

    return { recorded: true, totalViolations: session.totalViolations };
  }

  async terminateSession(sessionId: string, reason: string) {
    const session = await this.findSessionOrThrow(sessionId);

    if (session.status === SessionStatus.COMPLETED || session.status === SessionStatus.TERMINATED) {
      return { terminated: true, status: session.status };
    }

    session.status = SessionStatus.TERMINATED;
    session.completedAt = new Date();
    session.terminationReason = reason;
    session.totalViolations += 1;
    await session.save();

    return { terminated: true, status: session.status };
  }
}
