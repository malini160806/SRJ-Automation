import { apiClient } from './client.js';
import type { ActivityType, CameraEventType, StartSessionResponse, SubmissionStatus } from '../types.js';

export async function startSession(interviewId: string): Promise<StartSessionResponse> {
  const { data } = await apiClient.post<StartSessionResponse>('/sessions/start', { interviewId });
  return data;
}

export async function getSessionStatus(sessionId: string) {
  const { data } = await apiClient.get(`/sessions/${sessionId}`);
  return data;
}

export async function submitAnswer(
  sessionId: string,
  payload: {
    questionId: string;
    answerText: string | null;
    timeTakenSeconds: number;
    submissionStatus: SubmissionStatus;
  },
): Promise<{ isComplete: boolean; nextQuestionIndex: number }> {
  const { data } = await apiClient.post(`/sessions/${sessionId}/answers`, payload);
  return data;
}

export async function logActivity(
  sessionId: string,
  type: ActivityType,
  meta?: Record<string, unknown>,
) {
  try {
    await apiClient.post(`/sessions/${sessionId}/activity`, { type, meta });
  } catch {
    // Monitoring logs are best-effort; never block the interview flow on a failed log call.
  }
}

export async function logCameraEvent(
  sessionId: string,
  payload: { type: CameraEventType; startedAt: string; endedAt?: string; durationSeconds?: number },
) {
  try {
    await apiClient.post(`/sessions/${sessionId}/camera-events`, payload);
  } catch {
    // Monitoring logs are best-effort; never block the interview flow on a failed log call.
  }
}

export async function terminateSession(sessionId: string, reason: string): Promise<void> {
  try {
    await apiClient.post(`/sessions/${sessionId}/terminate`, { reason });
  } catch {
    // Best-effort: the candidate is being removed from the interview regardless.
  }
}
