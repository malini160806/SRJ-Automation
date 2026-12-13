import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AdminLayout } from '../../components/AdminLayout.js';
import { getCandidateDetail } from '../../api/admin.js';
import { generateAnswerSheetPdf } from '../../lib/generateAnswerSheetPdf.js';
import type { AdminCandidateDetailResponse } from '../../types.js';

export function AdminCandidateDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [detail, setDetail] = useState<AdminCandidateDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [generatingPdf, setGeneratingPdf] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getCandidateDetail(id)
      .then(setDetail)
      .catch(() => setError('Could not load candidate details.'))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <AdminLayout>
      <Link
        to="/admin"
        className="text-sm font-medium hover:underline inline-flex items-center gap-1"
        style={{ color: 'var(--brand-700)' }}
      >
        &larr; Back to dashboard
      </Link>

      {loading && <p className="mt-6 text-slate-400">Loading...</p>}
      {error && <p className="mt-6 text-red-600">{error}</p>}

      {detail && (
        <div className="mt-4 space-y-6">
          <div className="card-surface p-6 flex items-start justify-between flex-wrap gap-4 animate-fade-up">
            <div className="flex items-start gap-4">
              <span
                className="w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold text-white shrink-0"
                style={{ backgroundImage: `linear-gradient(135deg, var(--brand-500), var(--brand-800))` }}
              >
                {detail.candidate.fullName.charAt(0).toUpperCase()}
              </span>
              <div>
                <h1 className="text-xl font-bold text-slate-900">{detail.candidate.fullName}</h1>
                <p className="text-sm text-slate-500 mt-0.5">
                  {detail.candidate.department} &middot;{' '}
                  <span className="font-mono text-xs">{detail.candidate.interviewId}</span>
                </p>
                <dl className="grid grid-cols-2 gap-x-6 gap-y-2 mt-4 text-sm">
                  <Info label="Registration Number" value={detail.candidate.registrationNumber} />
                  <Info label="Mobile Number" value={detail.candidate.mobileNumber} />
                  <Info label="Email" value={detail.candidate.email} />
                  <Info label="Status" value={detail.session?.status ?? 'not_started'} />
                </dl>
                {detail.session?.terminationReason && (
                  <p className="mt-3 text-sm rounded-xl bg-red-50 border border-red-200 text-red-700 px-3.5 py-2.5 max-w-md">
                    <strong>Termination reason:</strong> {detail.session.terminationReason}
                  </p>
                )}
              </div>
            </div>
            <button
              disabled={generatingPdf}
              onClick={async () => {
                setGeneratingPdf(true);
                try {
                  await generateAnswerSheetPdf(detail);
                } finally {
                  setGeneratingPdf(false);
                }
              }}
              className="btn-primary"
            >
              {generatingPdf ? 'Generating...' : 'Download PDF Answer Sheet'}
            </button>
          </div>

          <section className="card-surface p-6 animate-fade-up">
            <h2 className="font-bold text-slate-900 mb-4">Monitoring Summary</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <Metric label="Total Violations" value={detail.monitoringSummary.totalViolations} highlight />
              <Metric label="Tab Switches" value={detail.monitoringSummary.tabSwitchIncidents} />
              <Metric label="Fullscreen Exits" value={detail.monitoringSummary.fullscreenExitIncidents} />
              <Metric label="Window Blur" value={detail.monitoringSummary.windowBlurIncidents} />
              <Metric label="Copy Attempts" value={detail.monitoringSummary.copyAttempts} />
              <Metric label="Paste Attempts" value={detail.monitoringSummary.pasteAttempts} />
              <Metric label="No Face" value={detail.monitoringSummary.noFaceIncidents} />
              <Metric label="Multiple Faces" value={detail.monitoringSummary.multipleFaceIncidents} />
              <Metric label="Out of Frame" value={detail.monitoringSummary.outOfFrameIncidents} />
              <Metric label="Right Clicks" value={detail.monitoringSummary.rightClickAttempts} />
              <Metric
                label="Restricted Objects"
                value={detail.monitoringSummary.phoneDetectedIncidents}
                highlight
              />
            </div>
          </section>

          <section className="card-surface p-6 animate-fade-up">
            <h2 className="font-bold text-slate-900 mb-4">Answers</h2>
            {detail.answers.length === 0 ? (
              <p className="text-sm text-slate-400">No answers submitted yet.</p>
            ) : (
              <div className="space-y-4">
                {detail.answers.map((a) => (
                  <div key={a.questionOrder} className="border border-slate-100 rounded-xl p-4 hover:border-slate-200 transition-colors">
                    <p className="text-xs text-slate-400 mb-1.5 flex items-center gap-2">
                      <span
                        className="font-semibold px-1.5 py-0.5 rounded"
                        style={{ backgroundColor: 'var(--brand-100)', color: 'var(--brand-700)' }}
                      >
                        Q{a.questionOrder}
                      </span>
                      {a.questionType} &middot; {a.timeTakenSeconds}s &middot; {a.submissionStatus}
                    </p>
                    <p className="font-medium text-slate-900">{a.questionText}</p>
                    {a.questionImageUrl && (
                      <img
                        src={a.questionImageUrl}
                        alt="Reference drawing"
                        className="max-h-72 mt-2 rounded-lg border border-slate-200"
                      />
                    )}
                    <p className="text-sm text-slate-700 mt-2 whitespace-pre-wrap font-mono bg-slate-50 rounded-lg p-3">
                      {a.answerText || '(no answer provided)'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card-surface p-6 animate-fade-up">
            <h2 className="font-bold text-slate-900 mb-4">Activity Timeline</h2>
            {detail.activityLogs.length === 0 && detail.cameraLogs.length === 0 ? (
              <p className="text-sm text-slate-400">No monitoring events recorded.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {mergedTimeline(detail).map((event, idx) => (
                  <li key={idx} className="flex items-center gap-3 py-2 border-b border-slate-50 last:border-0">
                    <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: 'var(--brand-500)' }} />
                    <span className="text-slate-700 flex-1">{event.label}</span>
                    <span className="text-slate-400 text-xs">{new Date(event.time).toLocaleString()}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </AdminLayout>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-slate-400 text-xs">{label}</dt>
      <dd className="text-slate-800 font-medium">{value}</dd>
    </div>
  );
}

function Metric({ label, value, highlight }: { label: string; value: number; highlight?: boolean }) {
  const active = highlight && value > 0;
  return (
    <div
      className="rounded-xl border p-3"
      style={active ? { borderColor: '#fecaca', backgroundColor: '#fef2f2' } : { borderColor: '#f1f5f9' }}
    >
      <p className="text-slate-400 text-xs">{label}</p>
      <p className={`text-lg font-bold ${active ? 'text-red-600' : 'text-slate-900'}`}>{value}</p>
    </div>
  );
}

function mergedTimeline(detail: AdminCandidateDetailResponse) {
  const activity = detail.activityLogs.map((l) => ({
    time: l.occurredAt,
    label: describeActivity(l.type),
  }));
  const camera = detail.cameraLogs.map((l) => ({
    time: l.startedAt,
    label: `${describeCamera(l.type)}${l.durationSeconds ? ` (${l.durationSeconds}s)` : ''}`,
  }));
  return [...activity, ...camera].sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());
}

function describeActivity(type: string): string {
  const labels: Record<string, string> = {
    tab_switch: 'Switched tab',
    visibility_hidden: 'Window hidden',
    visibility_visible: 'Window visible again',
    window_blur: 'Window lost focus',
    window_focus: 'Window regained focus',
    fullscreen_exit: 'Exited fullscreen',
    fullscreen_enter: 'Entered fullscreen',
    copy_attempt: 'Attempted to copy',
    paste_attempt: 'Attempted to paste',
    right_click: 'Right-clicked',
  };
  return labels[type] ?? type;
}

function describeCamera(type: string): string {
  const labels: Record<string, string> = {
    no_face: 'No face detected',
    multiple_faces: 'Multiple faces detected',
    out_of_frame: 'Moved out of camera frame',
    face_resumed: 'Face detection resumed',
    phone_detected: 'Restricted object (phone) detected — interview ended',
  };
  return labels[type] ?? type;
}
