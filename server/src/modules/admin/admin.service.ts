import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, Types } from 'mongoose';
import {
  ActivityLog,
  ActivityLogDocument,
  Candidate,
  CandidateAnswer,
  CandidateAnswerDocument,
  CandidateDocument,
  CameraMonitoringLog,
  CameraMonitoringLogDocument,
  Interview,
  InterviewDocument,
  InterviewSession,
  InterviewSessionDocument,
  SessionStatus,
} from '../../schemas/index.js';
import { ListCandidatesQueryDto } from './dto/list-candidates-query.dto.js';

@Injectable()
export class AdminService {
  constructor(
    @InjectModel(Candidate.name) private readonly candidateModel: Model<CandidateDocument>,
    @InjectModel(Interview.name) private readonly interviewModel: Model<InterviewDocument>,
    @InjectModel(InterviewSession.name)
    private readonly sessionModel: Model<InterviewSessionDocument>,
    @InjectModel(CandidateAnswer.name)
    private readonly answerModel: Model<CandidateAnswerDocument>,
    @InjectModel(ActivityLog.name) private readonly activityLogModel: Model<ActivityLogDocument>,
    @InjectModel(CameraMonitoringLog.name)
    private readonly cameraLogModel: Model<CameraMonitoringLogDocument>,
  ) {}

  async listCandidates(query: ListCandidatesQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const match: Record<string, unknown> = {};
    if (query.department) {
      match.department = query.department;
    }
    if (query.search) {
      const regex = new RegExp(escapeRegExp(query.search), 'i');
      match.$or = [{ fullName: regex }, { registrationNumber: regex }];
    }

    const pipeline: PipelineStage[] = [
      ...(Object.keys(match).length ? [{ $match: match }] : []),
      {
        $lookup: {
          from: 'interview_sessions',
          localField: '_id',
          foreignField: 'candidateId',
          as: 'session',
        },
      },
      { $unwind: { path: '$session', preserveNullAndEmptyArrays: true } },
      ...(query.status
        ? [
            {
              $match:
                query.status === SessionStatus.NOT_STARTED
                  ? { $or: [{ session: null }, { 'session.status': SessionStatus.NOT_STARTED }] }
                  : { 'session.status': query.status },
            },
          ]
        : []),
      { $sort: { createdAt: -1 } },
      {
        $facet: {
          data: [{ $skip: (page - 1) * limit }, { $limit: limit }],
          totalCount: [{ $count: 'count' }],
        },
      },
    ];

    const [result] = await this.candidateModel.aggregate(pipeline);
    const total = result?.totalCount?.[0]?.count ?? 0;

    const data = (result?.data ?? []).map((row: any) => ({
      candidateId: row._id.toString(),
      fullName: row.fullName,
      registrationNumber: row.registrationNumber,
      mobileNumber: row.mobileNumber,
      email: row.email,
      department: row.department,
      interviewId: row.interviewId,
      createdAt: row.createdAt,
      status: row.session?.status ?? SessionStatus.NOT_STARTED,
      totalViolations: row.session?.totalViolations ?? 0,
      startedAt: row.session?.startedAt ?? null,
      completedAt: row.session?.completedAt ?? null,
    }));

    return {
      data,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  }

  async getCandidateDetail(candidateId: string) {
    if (!Types.ObjectId.isValid(candidateId)) {
      throw new BadRequestException('Invalid candidate ID.');
    }

    const candidate = await this.candidateModel.findById(candidateId);
    if (!candidate) {
      throw new NotFoundException('Candidate not found.');
    }

    const session = await this.sessionModel.findOne({ candidateId: candidate._id });

    if (!session) {
      return {
        candidate: toCandidateInfo(candidate),
        session: null,
        answers: [],
        activityLogs: [],
        cameraLogs: [],
        monitoringSummary: emptyMonitoringSummary(),
      };
    }

    const interview = await this.interviewModel.findById(session.interviewId);

    const [answers, activityLogs, cameraLogs] = await Promise.all([
      this.answerModel.find({ sessionId: session._id }).sort({ questionOrder: 1 }),
      this.activityLogModel.find({ sessionId: session._id }).sort({ occurredAt: 1 }),
      this.cameraLogModel.find({ sessionId: session._id }).sort({ startedAt: 1 }),
    ]);

    const activityCounts: Record<string, number> = {};
    for (const log of activityLogs) {
      activityCounts[log.type] = (activityCounts[log.type] ?? 0) + 1;
    }
    const cameraCounts: Record<string, number> = {};
    for (const log of cameraLogs) {
      cameraCounts[log.type] = (cameraCounts[log.type] ?? 0) + 1;
    }

    return {
      candidate: toCandidateInfo(candidate),
      session: {
        sessionId: session._id.toString(),
        interviewTitle: interview?.title ?? null,
        status: session.status,
        currentQuestionIndex: session.currentQuestionIndex,
        totalViolations: session.totalViolations,
        startedAt: session.startedAt,
        completedAt: session.completedAt,
        terminationReason: session.terminationReason,
      },
      answers: answers.map((a) => ({
        questionOrder: a.questionOrder,
        questionText: a.questionTextSnapshot,
        questionImageUrl: a.questionImageUrlSnapshot ?? null,
        questionType: a.questionType,
        answerText: a.answerText,
        timeTakenSeconds: a.timeTakenSeconds,
        submissionStatus: a.submissionStatus,
        submittedAt: a.submittedAt,
      })),
      activityLogs: activityLogs.map((l) => ({
        type: l.type,
        meta: l.meta,
        occurredAt: l.occurredAt,
      })),
      cameraLogs: cameraLogs.map((l) => ({
        type: l.type,
        startedAt: l.startedAt,
        endedAt: l.endedAt,
        durationSeconds: l.durationSeconds,
      })),
      monitoringSummary: {
        tabSwitchIncidents: activityCounts['tab_switch'] ?? 0,
        fullscreenExitIncidents: activityCounts['fullscreen_exit'] ?? 0,
        copyAttempts: activityCounts['copy_attempt'] ?? 0,
        pasteAttempts: activityCounts['paste_attempt'] ?? 0,
        rightClickAttempts: activityCounts['right_click'] ?? 0,
        windowBlurIncidents: activityCounts['window_blur'] ?? 0,
        noFaceIncidents: cameraCounts['no_face'] ?? 0,
        multipleFaceIncidents: cameraCounts['multiple_faces'] ?? 0,
        outOfFrameIncidents: cameraCounts['out_of_frame'] ?? 0,
        phoneDetectedIncidents: cameraCounts['phone_detected'] ?? 0,
        totalViolations: session.totalViolations,
      },
    };
  }

  async getStats() {
    const [totalCandidates, statusGroups, departmentGroups, violationAgg] = await Promise.all([
      this.candidateModel.countDocuments(),
      this.sessionModel.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      this.candidateModel.aggregate([{ $group: { _id: '$department', count: { $sum: 1 } } }]),
      this.sessionModel.aggregate([
        { $group: { _id: null, totalViolations: { $sum: '$totalViolations' } } },
      ]),
    ]);

    const statusCounts: Record<string, number> = {
      in_progress: 0,
      completed: 0,
      terminated: 0,
    };
    for (const g of statusGroups) {
      statusCounts[g._id as string] = g.count;
    }
    const sessionsStarted = statusGroups.reduce((sum, g) => sum + g.count, 0);

    return {
      totalCandidates,
      notStarted: Math.max(0, totalCandidates - sessionsStarted),
      inProgress: statusCounts.in_progress ?? 0,
      completed: statusCounts.completed ?? 0,
      terminated: statusCounts.terminated ?? 0,
      totalViolations: violationAgg[0]?.totalViolations ?? 0,
      byDepartment: departmentGroups.map((g) => ({ department: g._id, count: g.count })),
    };
  }

  async getExportRows() {
    const candidates = await this.candidateModel.find().sort({ createdAt: 1 });
    const rows: Record<string, unknown>[] = [];

    for (const candidate of candidates) {
      const session = await this.sessionModel.findOne({ candidateId: candidate._id });
      const baseInfo = {
        interviewId: candidate.interviewId,
        fullName: candidate.fullName,
        registrationNumber: candidate.registrationNumber,
        mobileNumber: candidate.mobileNumber,
        email: candidate.email,
        department: candidate.department,
        sessionStatus: session?.status ?? SessionStatus.NOT_STARTED,
        totalViolations: session?.totalViolations ?? 0,
      };

      if (!session) {
        rows.push({
          ...baseInfo,
          questionOrder: '',
          questionText: '',
          answerText: '',
          timeTakenSeconds: '',
          submissionStatus: '',
          submittedAt: '',
        });
        continue;
      }

      const answers = await this.answerModel.find({ sessionId: session._id }).sort({ questionOrder: 1 });
      if (answers.length === 0) {
        rows.push({
          ...baseInfo,
          questionOrder: '',
          questionText: '',
          answerText: '',
          timeTakenSeconds: '',
          submissionStatus: '',
          submittedAt: '',
        });
        continue;
      }

      for (const answer of answers) {
        rows.push({
          ...baseInfo,
          questionOrder: answer.questionOrder,
          questionText: answer.questionTextSnapshot,
          answerText: answer.answerText ?? '',
          timeTakenSeconds: answer.timeTakenSeconds,
          submissionStatus: answer.submissionStatus,
          submittedAt: answer.submittedAt?.toISOString() ?? '',
        });
      }
    }

    return rows;
  }
}

function toCandidateInfo(candidate: CandidateDocument) {
  return {
    candidateId: candidate._id.toString(),
    fullName: candidate.fullName,
    registrationNumber: candidate.registrationNumber,
    mobileNumber: candidate.mobileNumber,
    email: candidate.email,
    department: candidate.department,
    interviewId: candidate.interviewId,
    createdAt: candidate.createdAt,
  };
}

function emptyMonitoringSummary() {
  return {
    tabSwitchIncidents: 0,
    fullscreenExitIncidents: 0,
    copyAttempts: 0,
    pasteAttempts: 0,
    rightClickAttempts: 0,
    windowBlurIncidents: 0,
    noFaceIncidents: 0,
    multipleFaceIncidents: 0,
    outOfFrameIncidents: 0,
    phoneDetectedIncidents: 0,
    totalViolations: 0,
  };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
