import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCandidateSession } from '../../context/CandidateSessionContext.js';
import { useCameraStream } from '../../hooks/useCameraStream.js';
import { useFaceDetection, type CameraIncident } from '../../hooks/useFaceDetection.js';
import { useObjectDetection } from '../../hooks/useObjectDetection.js';
import { useActivityMonitor } from '../../hooks/useActivityMonitor.js';
import { useCountdown } from '../../hooks/useCountdown.js';
import { WarningBanner } from '../../components/WarningBanner.js';
import { logActivity, logCameraEvent, submitAnswer, terminateSession } from '../../api/sessions.js';
import type { ActivityType, CameraEventType, SubmissionStatus } from '../../types.js';

const TRANSIENT_WARNING_MS = 4000;

function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function InterviewPage() {
  const navigate = useNavigate();
  const { session, clear } = useCandidateSession();

  const { videoRef, status: cameraStatus, requestAccess } = useCameraStream();

  const [currentIndex, setCurrentIndex] = useState(session?.currentQuestionIndex ?? 0);
  const [answerText, setAnswerText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [transientWarning, setTransientWarning] = useState<string | null>(null);
  const [violationCount, setViolationCount] = useState(0);
  const [terminating, setTerminating] = useState(false);

  const questionStartRef = useRef<number>(Date.now());
  const transientTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Once we deliberately start navigating away (completion or termination), every
  // listener below must stop reacting — otherwise a trailing event (e.g. the
  // fullscreenchange fired by our own exitFullscreen() call) can re-trigger
  // termination logic or this page's "no session -> redirect to /" guard effect
  // and race with the intended navigation.
  const leavingRef = useRef(false);

  useEffect(() => {
    if (!session && !leavingRef.current) navigate('/', { replace: true });
  }, [session, navigate]);

  useEffect(() => {
    requestAccess();
  }, [requestAccess]);

  useEffect(() => {
    questionStartRef.current = Date.now();
    setAnswerText('');
  }, [currentIndex]);

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, []);

  const handleTermination = useCallback(
    async (reason: string, cameraEventType?: CameraEventType) => {
      if (!session || leavingRef.current) return;
      leavingRef.current = true;
      setTerminating(true);
      if (cameraEventType) {
        const now = new Date().toISOString();
        await logCameraEvent(session.sessionId, { type: cameraEventType, startedAt: now, endedAt: now });
      }
      await terminateSession(session.sessionId, reason);
      navigate('/terminated', { replace: true, state: { terminated: true } });
      if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
      clear();
    },
    [session, navigate, clear],
  );

  // Browsers only grant fullscreen within a direct user gesture, so it must
  // have been requested on the previous (camera setup) page, which blocks
  // starting the interview at all unless it actually succeeded. If this page
  // is ever reached without fullscreen active, something bypassed that, so
  // treat it the same as leaving fullscreen mid-interview.
  useEffect(() => {
    if (!document.fullscreenElement) {
      handleTermination('Fullscreen mode was not active when the test began.');
    }
  }, [handleTermination]);

  // A soft pause-and-resume doesn't actually stop a candidate from using
  // another tab/app to look something up and then returning — so leaving this
  // tab/window or dropping out of fullscreen (tab switching, opening a new
  // tab/window, split-screen/snap resizing) ends the interview immediately
  // instead. None of this can be prevented at the OS level from a web page,
  // only detected and reacted to; ending the interview is what actually
  // removes the incentive to do it.
  useEffect(() => {
    const onVisibility = () => {
      if (leavingRef.current) return;
      if (document.hidden) {
        handleTermination('Candidate switched away from the test tab or opened another tab/window.');
      }
    };
    const onBlur = () => {
      if (leavingRef.current) return;
      handleTermination('The test window lost focus (another tab, window, or application was opened).');
    };
    const onFullscreenChange = () => {
      if (leavingRef.current) return;
      if (!document.fullscreenElement) {
        handleTermination('Candidate exited fullscreen (e.g. resized or split the screen).');
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, [handleTermination]);

  const showTransientWarning = useCallback((message: string) => {
    setTransientWarning(message);
    if (transientTimerRef.current) clearTimeout(transientTimerRef.current);
    transientTimerRef.current = setTimeout(() => setTransientWarning(null), TRANSIENT_WARNING_MS);
  }, []);

  const ACTIVITY_WARNING_MESSAGES: Partial<Record<ActivityType, string>> = {
    copy_attempt: 'Copying is strictly disabled during the test.',
    paste_attempt: 'Pasting is strictly disabled during the test.',
    right_click: 'Right-click is disabled during the test.',
  };

  const handleActivity = useCallback(
    (type: ActivityType, meta?: Record<string, unknown>) => {
      if (!session) return;
      logActivity(session.sessionId, type, meta);
      const message = ACTIVITY_WARNING_MESSAGES[type];
      if (message) {
        setViolationCount((c) => c + 1);
        showTransientWarning(message);
      }
    },
    [session, showTransientWarning],
  );

  useActivityMonitor(!!session, handleActivity);

  const handleCameraIncident = useCallback(
    (incident: CameraIncident) => {
      if (!session) return;
      setViolationCount((c) => c + 1);
      logCameraEvent(session.sessionId, {
        type: incident.type,
        startedAt: incident.startedAt.toISOString(),
        endedAt: incident.endedAt.toISOString(),
        durationSeconds: incident.durationSeconds,
      });
    },
    [session],
  );

  const { warning: cameraWarning } = useFaceDetection(
    videoRef,
    !!session && cameraStatus === 'granted' && !terminating,
    handleCameraIncident,
  );

  useObjectDetection(videoRef, !!session && cameraStatus === 'granted' && !terminating, (category) => {
    handleTermination(`A restricted object (${category}) was visible in the camera frame.`, 'phone_detected');
  });

  const questions = session?.interview.questions ?? [];
  const currentQuestion = questions[currentIndex];

  const advanceOrFinish = useCallback(
    async (status: SubmissionStatus, answer: string | null) => {
      if (!session || !currentQuestion || submitting) return;
      setSubmitting(true);
      const timeTakenSeconds = Math.max(
        0,
        Math.round((Date.now() - questionStartRef.current) / 1000),
      );
      try {
        const result = await submitAnswer(session.sessionId, {
          questionId: currentQuestion.questionId,
          answerText: answer,
          timeTakenSeconds,
          submissionStatus: status,
        });
        if (result.isComplete) {
          leavingRef.current = true;
          navigate('/complete', { replace: true, state: { completed: true } });
          if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
          clear();
        } else {
          setCurrentIndex(result.nextQuestionIndex);
        }
      } catch (err) {
        console.error('Failed to submit answer', err);
        showTransientWarning('Could not save your answer. Retrying may be required.');
      } finally {
        setSubmitting(false);
      }
    },
    [session, currentQuestion, submitting, clear, navigate, showTransientWarning],
  );

  const handleTimeUp = useCallback(() => {
    advanceOrFinish('auto_submitted', answerText || null);
  }, [advanceOrFinish, answerText]);

  const secondsLeft = useCountdown(
    currentQuestion?.durationSeconds ?? 0,
    currentQuestion?.questionId ?? 'none',
    handleTimeUp,
  );

  const remainingInterviewSeconds = useMemo(() => {
    if (!session) return 0;
    const upcoming = questions.slice(currentIndex + 1).reduce((sum, q) => sum + q.durationSeconds, 0);
    return secondsLeft + upcoming;
  }, [session, questions, currentIndex, secondsLeft]);

  if (!session || !currentQuestion) return null;

  const timerUrgent = secondsLeft <= 10;
  const cameraLocked = cameraWarning !== null;
  const inputsDisabled = submitting || cameraLocked || terminating;

  const progressPct = Math.round(((currentIndex + (1 - secondsLeft / (currentQuestion.durationSeconds || 1))) / questions.length) * 100);

  return (
    <div className="min-h-screen interview-no-select">
      <WarningBanner message={transientWarning ?? (cameraWarning ? describeCameraWarning(cameraWarning) : null)} />

      {/* Overall test progress */}
      <div className="h-1 bg-slate-200">
        <div
          className="h-full transition-all duration-500"
          style={{
            width: `${Math.min(100, Math.max(0, progressPct))}%`,
            backgroundImage: `linear-gradient(90deg, var(--brand-500), var(--brand-700))`,
          }}
        />
      </div>

      <div className="max-w-4xl mx-auto px-4 py-10">
        <div className="flex items-center justify-between mb-5">
          <img src="/logo.png" alt="SRJ Automation" className="h-8 object-contain" />
          <div className="flex items-center gap-2 text-xs">
            <Chip label={`Question ${currentIndex + 1} / ${questions.length}`} />
            <Chip label={`Time left: ${formatTime(remainingInterviewSeconds)}`} />
            <Chip label={`Violations: ${violationCount}`} warn={violationCount > 0} />
          </div>
        </div>

        <div className="relative card-surface p-8 animate-fade-up">
          {(terminating || cameraLocked) && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center rounded-2xl bg-white/95 backdrop-blur-sm px-8 text-center">
              <p className="font-semibold text-red-700 mb-1">{terminating ? 'Ending test' : 'Quiz locked'}</p>
              <p className="text-sm text-slate-600 max-w-sm">
                {terminating
                  ? 'A serious violation was detected. Your test is being ended now.'
                  : cameraWarning
                    ? describeCameraWarning(cameraWarning)
                    : null}
              </p>
              {!terminating && (
                <p className="text-xs text-slate-400 mt-3">
                  The countdown timer keeps running. Make sure your face is clearly visible and centered to
                  continue answering.
                </p>
              )}
            </div>
          )}

          <div className="flex items-center justify-between mb-6">
            <span className="brand-label">
              {currentQuestion.type === 'mcq' ? 'Multiple Choice' : 'Descriptive'}
            </span>
            <div
              className={`text-lg font-mono font-bold px-3.5 py-1.5 rounded-xl tabular-nums ${
                timerUrgent ? 'bg-red-100 text-red-700' : ''
              }`}
              style={!timerUrgent ? { backgroundColor: 'var(--brand-100)', color: 'var(--brand-800)' } : undefined}
            >
              {formatTime(secondsLeft)}
            </div>
          </div>

          <p className="text-lg text-slate-900 font-semibold mb-4 leading-snug">{currentQuestion.text}</p>

          {currentQuestion.imageUrl && (
            <div className="mb-6 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <img
                src={currentQuestion.imageUrl}
                alt="Reference drawing for this question"
                className="max-h-96 mx-auto object-contain"
              />
            </div>
          )}

          {currentQuestion.type === 'mcq' ? (
            <div className="space-y-2.5">
              {currentQuestion.options?.map((option) => {
                const selected = answerText === option;
                return (
                  <label
                    key={option}
                    className="flex items-center gap-3 rounded-xl border px-4 py-3 cursor-pointer transition-all duration-150"
                    style={
                      selected
                        ? { borderColor: 'var(--brand-500)', backgroundColor: 'var(--brand-100)' }
                        : { borderColor: '#e2e8f0' }
                    }
                  >
                    <span
                      className="w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0"
                      style={{ borderColor: selected ? 'var(--brand-600)' : '#cbd5e1' }}
                    >
                      {selected && <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--brand-600)' }} />}
                    </span>
                    <input
                      type="radio"
                      name="mcq-option"
                      disabled={inputsDisabled}
                      checked={selected}
                      onChange={() => setAnswerText(option)}
                      className="sr-only"
                    />
                    <span className={`text-sm ${selected ? 'font-medium text-slate-900' : 'text-slate-700'}`}>
                      {option}
                    </span>
                  </label>
                );
              })}
            </div>
          ) : (
            <textarea
              value={answerText}
              disabled={inputsDisabled}
              onChange={(e) => setAnswerText(e.target.value.toUpperCase())}
              rows={8}
              placeholder="Type your answer here..."
              className="form-input font-mono text-[13px] leading-relaxed disabled:bg-slate-50"
            />
          )}

          <button
            disabled={inputsDisabled}
            onClick={() => advanceOrFinish('answered', answerText || null)}
            className="w-full mt-6 btn-primary py-3"
          >
            {submitting
              ? 'Saving...'
              : currentIndex === questions.length - 1
                ? 'Submit & Finish'
                : 'Submit & Next Question'}
          </button>
        </div>

        <div className="mt-4 flex items-center gap-3 text-xs text-slate-500">
          <video
            ref={videoRef}
            muted
            playsInline
            className="w-16 h-12 rounded-lg object-cover border-2 shadow-sm"
            style={{ borderColor: 'var(--brand-300)' }}
          />
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" /> Camera monitoring active
          </span>
        </div>
      </div>
    </div>
  );
}

function Chip({ label, warn }: { label: string; warn?: boolean }) {
  return (
    <span
      className={`px-2.5 py-1 rounded-full font-medium ${warn ? 'bg-red-100 text-red-700' : ''}`}
      style={!warn ? { backgroundColor: 'var(--brand-100)', color: 'var(--brand-800)' } : undefined}
    >
      {label}
    </span>
  );
}

function describeCameraWarning(warning: string): string {
  switch (warning) {
    case 'no_face':
      return 'No face detected in camera. Please stay visible.';
    case 'multiple_faces':
      return 'Multiple faces detected. Only the candidate should be present.';
    case 'out_of_frame':
      return 'Please face the camera directly and keep your face centered and still in the frame.';
    default:
      return 'Camera monitoring warning.';
  }
}
