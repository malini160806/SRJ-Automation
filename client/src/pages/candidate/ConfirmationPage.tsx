import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageShell } from '../../components/PageShell.js';
import { useCandidateSession } from '../../context/CandidateSessionContext.js';

export function ConfirmationPage() {
  const navigate = useNavigate();
  const { registration } = useCandidateSession();

  useEffect(() => {
    if (!registration) navigate('/', { replace: true });
  }, [registration, navigate]);

  if (!registration) return null;

  return (
    <PageShell title="Registration Confirmed" subtitle="Please save your Interview ID for your records.">
      <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-4 mb-6">
        <p className="text-sm text-emerald-800">Your Interview ID</p>
        <p className="text-2xl font-mono font-semibold text-emerald-900 mt-1">{registration.interviewId}</p>
      </div>

      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm mb-6">
        <Info label="Full Name" value={registration.fullName} />
        <Info label="Registration Number" value={registration.registrationNumber} />
        <Info label="Mobile Number" value={registration.mobileNumber} />
        <Info label="Email" value={registration.email} />
        <Info label="Department" value={registration.department} />
      </dl>

      <button
        onClick={() => navigate('/instructions')}
        className="w-full btn-primary py-3"
      >
        Proceed to Instructions
      </button>
    </PageShell>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-medium text-slate-900">{value}</dd>
    </div>
  );
}
