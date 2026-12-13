import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '../../components/AdminLayout.js';
import { downloadExport, getStats, listCandidates } from '../../api/admin.js';
import type { AdminCandidateRow, AdminStatsResponse } from '../../types.js';

const STATUS_LABELS: Record<string, string> = {
  not_started: 'Not Started',
  in_progress: 'In Progress',
  completed: 'Completed',
  terminated: 'Terminated',
};

export function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStatsResponse | null>(null);
  const [rows, setRows] = useState<AdminCandidateRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState<'csv' | 'excel' | null>(null);

  const limit = 20;

  useEffect(() => {
    getStats().then(setStats).catch(() => setStats(null));
  }, []);

  useEffect(() => {
    setLoading(true);
    listCandidates({ search: search || undefined, department: department || undefined, status: status || undefined, page, limit })
      .then((res) => {
        setRows(res.data);
        setTotal(res.pagination.total);
      })
      .finally(() => setLoading(false));
  }, [search, department, status, page]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const handleExport = async (format: 'csv' | 'excel') => {
    setExporting(format);
    try {
      await downloadExport(format);
    } finally {
      setExporting(null);
    }
  };

  return (
    <AdminLayout>
      <div className="mb-7 animate-fade-up">
        <h1 className="text-2xl font-bold text-slate-900">Candidates Overview</h1>
        <p className="text-sm text-slate-500 mt-1">Monitor interview progress, violations, and outcomes in real time.</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-6 animate-fade-up">
        <StatCard label="Candidates" value={stats?.totalCandidates ?? '-'} icon={<IconUsers />} tone="brand" />
        <StatCard label="Not Started" value={stats?.notStarted ?? '-'} icon={<IconClock />} tone="slate" />
        <StatCard label="In Progress" value={stats?.inProgress ?? '-'} icon={<IconPlay />} tone="amber" />
        <StatCard label="Completed" value={stats?.completed ?? '-'} icon={<IconCheck />} tone="emerald" />
        <StatCard label="Terminated" value={stats?.terminated ?? '-'} icon={<IconStop />} tone="red" />
        <StatCard label="Violations" value={stats?.totalViolations ?? '-'} icon={<IconAlert />} tone="red" />
      </div>

      <div className="card-surface p-4 mb-5 flex flex-wrap gap-3 items-end animate-fade-up">
        <label className="flex flex-col text-sm">
          <span className="text-slate-500 mb-1 font-medium">Search</span>
          <input
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Name or registration number"
            className="form-input w-56"
          />
        </label>
        <label className="flex flex-col text-sm">
          <span className="text-slate-500 mb-1 font-medium">Department</span>
          <select
            value={department}
            onChange={(e) => {
              setPage(1);
              setDepartment(e.target.value);
            }}
            className="form-input w-44"
          >
            <option value="">All departments</option>
            {(stats?.byDepartment ?? []).map((d) => (
              <option key={d.department} value={d.department}>
                {d.department}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col text-sm">
          <span className="text-slate-500 mb-1 font-medium">Status</span>
          <select
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
            className="form-input w-40"
          >
            <option value="">All statuses</option>
            <option value="not_started">Not Started</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="terminated">Terminated</option>
          </select>
        </label>

        <div className="ml-auto flex gap-2">
          <button onClick={() => handleExport('csv')} disabled={exporting !== null} className="btn-secondary">
            {exporting === 'csv' ? 'Exporting...' : 'Export CSV'}
          </button>
          <button onClick={() => handleExport('excel')} disabled={exporting !== null} className="btn-secondary">
            {exporting === 'excel' ? 'Exporting...' : 'Export Excel'}
          </button>
        </div>
      </div>

      <div className="card-surface overflow-hidden animate-fade-up">
        <table className="w-full text-sm">
          <thead className="text-slate-500 text-left" style={{ backgroundColor: 'var(--brand-100)' }}>
            <tr>
              <th className="px-4 py-3 font-semibold">Candidate</th>
              <th className="px-4 py-3 font-semibold">Registration #</th>
              <th className="px-4 py-3 font-semibold">Department</th>
              <th className="px-4 py-3 font-semibold">Interview ID</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Violations</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                  Loading candidates...
                </td>
              </tr>
            )}
            {!loading && rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                  No candidates found.
                </td>
              </tr>
            )}
            {!loading &&
              rows.map((row) => (
                <tr key={row.candidateId} className="border-t border-slate-100 hover:bg-slate-50/80 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold text-white shrink-0"
                        style={{ backgroundImage: `linear-gradient(135deg, var(--brand-500), var(--brand-800))` }}
                      >
                        {row.fullName.charAt(0).toUpperCase()}
                      </span>
                      <span className="font-medium text-slate-900">{row.fullName}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{row.registrationNumber}</td>
                  <td className="px-4 py-3 text-slate-600">{row.department}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{row.interviewId}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="px-4 py-3">
                    <span className={row.totalViolations > 0 ? 'text-red-600 font-semibold' : 'text-slate-400'}>
                      {row.totalViolations}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      to={`/admin/candidates/${row.candidateId}`}
                      className="font-medium hover:underline"
                      style={{ color: 'var(--brand-700)' }}
                    >
                      View &rarr;
                    </Link>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>

        <div className="flex items-center justify-between px-4 py-3.5 border-t border-slate-100 text-sm text-slate-500 bg-slate-50/50">
          <span>
            Page <strong className="text-slate-700">{page}</strong> of {totalPages} &middot; {total} total
          </span>
          <div className="flex gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="btn-secondary px-3 py-1.5"
            >
              Previous
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="btn-secondary px-3 py-1.5"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

const TONE_STYLES: Record<string, { bg: string; text: string }> = {
  brand: { bg: 'var(--brand-100)', text: 'var(--brand-700)' },
  slate: { bg: '#f1f5f9', text: '#475569' },
  amber: { bg: '#fef3c7', text: '#b45309' },
  emerald: { bg: '#d1fae5', text: '#047857' },
  red: { bg: '#fee2e2', text: '#b91c1c' },
};

function StatCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: number | string;
  icon: ReactNode;
  tone: keyof typeof TONE_STYLES;
}) {
  const t = TONE_STYLES[tone];
  const highlight = (tone === 'red' || tone === 'amber') && Number(value) > 0;
  return (
    <div className="card-surface p-4 flex items-start justify-between">
      <div>
        <p className="text-xs text-slate-500 font-medium">{label}</p>
        <p className={`text-2xl font-bold mt-1 ${highlight ? '' : 'text-slate-900'}`} style={highlight ? { color: t.text } : undefined}>
          {value}
        </p>
      </div>
      <span
        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
        style={{ backgroundColor: t.bg, color: t.text }}
      >
        {icon}
      </span>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    not_started: 'bg-slate-100 text-slate-600',
    in_progress: 'bg-amber-100 text-amber-700',
    completed: 'bg-emerald-100 text-emerald-700',
    terminated: 'bg-red-100 text-red-700',
  };
  return (
    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${styles[status] ?? ''}`}>
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

function IconUsers() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}
function IconClock() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </svg>
  );
}
function IconPlay() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}
function IconCheck() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}
function IconStop() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M15 9l-6 6M9 9l6 6" />
    </svg>
  );
}
function IconAlert() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </svg>
  );
}
