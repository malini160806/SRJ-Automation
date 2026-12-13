import { PageShell } from '../../components/PageShell.js';

export function CompletePage() {
  return (
    <PageShell title="Interview Completed" subtitle="Thank you for completing the interview.">
      <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-4 text-sm text-emerald-800">
        Your answers and activity log have been saved successfully. You may now close this window.
      </div>
    </PageShell>
  );
}
