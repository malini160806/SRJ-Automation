import type { ReactNode } from 'react';

export function PageShell({
  title,
  subtitle,
  children,
  wide = false,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className={`w-full ${wide ? 'max-w-3xl' : 'max-w-xl'} animate-fade-up`}>
        <div className="card-surface p-8 sm:p-10">
          <img src="/logo.png" alt="SRJ Automation" className="h-9 mb-7 object-contain" />
          <h1 className="text-[1.65rem] font-bold text-slate-900">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>}
          <div className="mt-7">{children}</div>
        </div>
        <p className="mt-6 text-center text-xs text-slate-400">
          Secured &amp; monitored by SRJ Automation Interview Platform
        </p>
      </div>
    </div>
  );
}
