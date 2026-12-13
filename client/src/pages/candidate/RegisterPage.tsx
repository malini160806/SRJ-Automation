import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { registerCandidate } from '../../api/candidates.js';
import { getApiErrorMessage } from '../../api/client.js';
import { useCandidateSession } from '../../context/CandidateSessionContext.js';

const initialForm = {
  fullName: '',
  registrationNumber: '',
  mobileNumber: '',
  email: '',
  department: '',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_PATTERN = /^\+?[0-9]{7,15}$/;

export function RegisterPage() {
  const navigate = useNavigate();
  const { setRegistration } = useCandidateSession();
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const isFormValid = useMemo(
    () =>
      form.fullName.trim().length > 1 &&
      form.registrationNumber.trim().length > 0 &&
      MOBILE_PATTERN.test(form.mobileNumber.trim()) &&
      EMAIL_PATTERN.test(form.email.trim()) &&
      form.department.trim().length > 1,
    [form],
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const result = await registerCandidate(form);
      setRegistration(result);
      navigate('/confirmation');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Registration failed. Please check your details and try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden flex items-center justify-center px-4 py-10" style={{ backgroundColor: '#F4F7FC' }}>
      {/* Soft abstract background shapes */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 -left-24 w-[420px] h-[420px] rounded-full blur-3xl opacity-40"
        style={{ background: 'radial-gradient(circle, #cfe0fb 0%, transparent 70%)' }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute top-1/3 -right-32 w-[480px] h-[480px] rounded-full blur-3xl opacity-40"
        style={{ background: 'radial-gradient(circle, #dbe9fe 0%, transparent 70%)' }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-[-10%] left-1/4 w-[360px] h-[360px] rounded-full blur-3xl opacity-30"
        style={{ background: 'radial-gradient(circle, #e7d9b8 0%, transparent 70%)' }}
      />

      <div className="relative w-full max-w-[560px] animate-fade-up">
        <div
          className="bg-white rounded-[20px] shadow-[0_2px_8px_rgba(15,23,42,0.04),0_24px_48px_-20px_rgba(36,87,214,0.18)]"
          style={{ border: '1px solid #E8EDF5' }}
        >
          <div className="px-7 py-9 sm:px-10 sm:py-10">
            <img src="/logo.png" alt="SRJ Automation" className="h-9 object-contain mb-6" />

            <span
              className="inline-block text-[11px] font-semibold uppercase tracking-[0.14em] mb-3"
              style={{ color: '#2457D6' }}
            >
              Candidate Portal
            </span>
            <h1 className="text-[1.65rem] sm:text-3xl font-bold text-slate-900 leading-tight">
              Welcome to Your Interview
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Complete your details to begin your interview journey.
            </p>

            {error && (
              <div className="mt-6 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
              <Field label="Full Name">
                <InputWithIcon icon={<IconUser />}>
                  <input
                    required
                    value={form.fullName}
                    onChange={handleChange('fullName')}
                    className="reg-input"
                    placeholder="Jane Doe"
                    autoComplete="name"
                  />
                </InputWithIcon>
              </Field>

              <Field label="Registration Number">
                <InputWithIcon icon={<IconHash />}>
                  <input
                    required
                    value={form.registrationNumber}
                    onChange={handleChange('registrationNumber')}
                    className="reg-input"
                    placeholder="REG-2026-001"
                  />
                </InputWithIcon>
              </Field>

              <Field label="Mobile Number">
                <InputWithIcon icon={<IconPhone />}>
                  <input
                    required
                    type="tel"
                    value={form.mobileNumber}
                    onChange={handleChange('mobileNumber')}
                    className="reg-input"
                    placeholder="9876543210"
                    autoComplete="tel"
                  />
                </InputWithIcon>
              </Field>

              <Field label="Email ID">
                <InputWithIcon icon={<IconMail />}>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={handleChange('email')}
                    className="reg-input"
                    placeholder="jane.doe@example.com"
                    autoComplete="email"
                  />
                </InputWithIcon>
              </Field>

              <Field label="Department">
                <InputWithIcon icon={<IconBuilding />}>
                  <input
                    required
                    value={form.department}
                    onChange={handleChange('department')}
                    className="reg-input"
                    placeholder="e.g. Mechanical, CNC, Quality"
                  />
                </InputWithIcon>
              </Field>

              <button
                type="submit"
                disabled={submitting || !isFormValid}
                className="w-full flex items-center justify-center gap-2 text-white font-semibold transition-all duration-150"
                style={{
                  height: 54,
                  borderRadius: 12,
                  backgroundColor: submitting || !isFormValid ? '#7fa1e8' : '#2457D6',
                  boxShadow: submitting || !isFormValid ? 'none' : '0 10px 24px -8px rgba(36,87,214,0.45)',
                  cursor: submitting || !isFormValid ? 'not-allowed' : 'pointer',
                }}
                onMouseEnter={(e) => {
                  if (!submitting && isFormValid) e.currentTarget.style.backgroundColor = '#1d49b3';
                }}
                onMouseLeave={(e) => {
                  if (!submitting && isFormValid) e.currentTarget.style.backgroundColor = '#2457D6';
                }}
              >
                {submitting && (
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                  </svg>
                )}
                {submitting ? 'Submitting...' : 'Continue'}
              </button>
            </form>

            <div className="mt-5 flex items-center justify-center gap-1.5 text-xs text-slate-500">
              <IconLock />
              <span>Your information is secure and confidential.</span>
            </div>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">Powered by SRJ Automation</p>
      </div>

      <style>{`
        .reg-input {
          width: 100%;
          height: 53px;
          padding-left: 2.75rem;
          padding-right: 0.875rem;
          border-radius: 11px;
          border: 1px solid #e2e8f0;
          font-size: 0.925rem;
          color: #0f172a;
          background: #fff;
          transition: border-color 150ms ease, box-shadow 150ms ease;
        }
        .reg-input::placeholder {
          color: #a3acba;
        }
        .reg-input:focus {
          outline: none;
          border-color: #2457D6;
          box-shadow: 0 0 0 4px rgba(36, 87, 214, 0.12);
        }
      `}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-slate-700 mb-1.5">{label}</span>
      {children}
    </label>
  );
}

function InputWithIcon({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="relative">
      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">{icon}</span>
      {children}
    </div>
  );
}

function IconUser() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}
function IconHash() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="4" y1="9" x2="20" y2="9" />
      <line x1="4" y1="15" x2="20" y2="15" />
      <line x1="10" y1="3" x2="8" y2="21" />
      <line x1="16" y1="3" x2="14" y2="21" />
    </svg>
  );
}
function IconPhone() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}
function IconMail() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-10 5L2 7" />
    </svg>
  );
}
function IconBuilding() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="2" width="16" height="20" rx="1" />
      <path d="M9 22v-4h6v4M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1" />
    </svg>
  );
}
function IconLock() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}
