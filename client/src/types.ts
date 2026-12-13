export type QuestionType = 'mcq' | 'descriptive';
export type SubmissionStatus = 'answered' | 'auto_submitted' | 'skipped';
export type SessionStatus = 'not_started' | 'in_progress' | 'completed' | 'terminated';

export interface SessionQuestion {
  questionId: string;
  order: number;
  type: QuestionType;
  text: string;
  options: string[] | null;
  imageUrl: string | null;
  durationSeconds: number;
}

export interface CandidateInfo {
  fullName: string;
  department: string;
  interviewId: string;
}

export interface SessionInterview {
  title: string;
  department: string;
  totalDurationSeconds: number;
  totalQuestions: number;
  questions: SessionQuestion[];
}

export interface StartSessionResponse {
  sessionId: string;
  status: SessionStatus;
  currentQuestionIndex: number;
  startedAt: string;
  candidate: CandidateInfo;
  interview: SessionInterview;
}

export interface RegisterResponse {
  candidateId: string;
  interviewId: string;
  fullName: string;
  registrationNumber: string;
  mobileNumber: string;
  email: string;
  department: string;
}

export type ActivityType =
  | 'tab_switch'
  | 'visibility_hidden'
  | 'visibility_visible'
  | 'window_blur'
  | 'window_focus'
  | 'fullscreen_exit'
  | 'fullscreen_enter'
  | 'copy_attempt'
  | 'paste_attempt'
  | 'right_click';

export type CameraEventType =
  | 'no_face'
  | 'multiple_faces'
  | 'out_of_frame'
  | 'face_resumed'
  | 'phone_detected';

export interface AdminCandidateRow {
  candidateId: string;
  fullName: string;
  registrationNumber: string;
  mobileNumber: string;
  email: string;
  department: string;
  interviewId: string;
  createdAt: string;
  status: SessionStatus;
  totalViolations: number;
  startedAt: string | null;
  completedAt: string | null;
}

export interface AdminCandidateListResponse {
  data: AdminCandidateRow[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface AdminAnswerRow {
  questionOrder: number;
  questionText: string;
  questionImageUrl: string | null;
  questionType: QuestionType;
  answerText: string | null;
  timeTakenSeconds: number;
  submissionStatus: SubmissionStatus;
  submittedAt: string;
}

export interface AdminActivityLogRow {
  type: ActivityType;
  meta: Record<string, unknown> | null;
  occurredAt: string;
}

export interface AdminCameraLogRow {
  type: CameraEventType;
  startedAt: string;
  endedAt: string | null;
  durationSeconds: number | null;
}

export interface AdminMonitoringSummary {
  tabSwitchIncidents: number;
  fullscreenExitIncidents: number;
  copyAttempts: number;
  pasteAttempts: number;
  rightClickAttempts: number;
  windowBlurIncidents: number;
  noFaceIncidents: number;
  multipleFaceIncidents: number;
  outOfFrameIncidents: number;
  phoneDetectedIncidents: number;
  totalViolations: number;
}

export interface AdminCandidateDetailResponse {
  candidate: {
    candidateId: string;
    fullName: string;
    registrationNumber: string;
    mobileNumber: string;
    email: string;
    department: string;
    interviewId: string;
    createdAt: string;
  };
  session: {
    sessionId: string;
    interviewTitle: string | null;
    status: SessionStatus;
    currentQuestionIndex: number;
    totalViolations: number;
    startedAt: string | null;
    completedAt: string | null;
    terminationReason: string | null;
  } | null;
  answers: AdminAnswerRow[];
  activityLogs: AdminActivityLogRow[];
  cameraLogs: AdminCameraLogRow[];
  monitoringSummary: AdminMonitoringSummary;
}

export interface AdminStatsResponse {
  totalCandidates: number;
  notStarted: number;
  inProgress: number;
  completed: number;
  terminated: number;
  totalViolations: number;
  byDepartment: { department: string; count: number }[];
}
