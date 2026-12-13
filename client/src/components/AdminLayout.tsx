import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext.js';

export function AdminLayout({ children }: { children: ReactNode }) {
  const { admin, logout } = useAdminAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen">
      <header
        className="sticky top-0 z-20 shadow-lg shadow-[var(--brand-950)]/10"
        style={{ backgroundImage: `linear-gradient(120deg, var(--brand-950), var(--brand-800))` }}
      >
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between">
          <Link to="/admin" className="flex items-center gap-3">
            <span className="bg-white rounded-lg px-2.5 py-1.5 shadow-sm">
              <img src="/logo.png" alt="SRJ Automation" className="h-5 object-contain" />
            </span>
            <span className="h-5 w-px bg-white/20" />
            <span className="text-sm font-semibold text-white/90 tracking-wide">Interview Admin</span>
          </Link>
          <div className="flex items-center gap-4 text-sm">
            {admin && (
              <span className="hidden sm:flex items-center gap-2 text-white/80">
                <span className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center text-xs font-semibold text-white">
                  {admin.name.charAt(0).toUpperCase()}
                </span>
                {admin.name}
              </span>
            )}
            <button
              onClick={() => {
                logout();
                navigate('/admin/login');
              }}
              className="rounded-lg px-3 py-1.5 text-white/70 hover:text-white hover:bg-white/10 transition"
            >
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
