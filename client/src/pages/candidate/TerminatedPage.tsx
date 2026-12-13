import { PageShell } from '../../components/PageShell.js';

export function TerminatedPage() {
  return (
    <PageShell title="Test Ended" subtitle="This test session was ended early.">
      <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-4 text-sm text-red-800">
        Your test was ended because a monitoring policy was violated — for example, leaving the
        test tab, opening another tab or window, exiting fullscreen, or a restricted object being
        visible in the camera. Your progress so far and this incident have been recorded and sent to the
        administrator for review. You may now close this window.
      </div>
    </PageShell>
  );
}
