import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { PageShell } from '../../components/PageShell.js';

export function CompletePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const reachedNaturally = (location.state as { completed?: boolean } | null)?.completed === true;

  useEffect(() => {
    if (!reachedNaturally) navigate('/', { replace: true });
  }, [reachedNaturally, navigate]);

  if (!reachedNaturally) return null;

  return (
    <PageShell title="Test Completed" subtitle="Thank you for completing the test.">
      <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-4 text-sm text-emerald-800">
        Your answers and activity log have been saved successfully. You may now close this window.
      </div>
    </PageShell>
  );
}
