import { useState } from 'react';
import {
  ShieldCheck,
  LayoutDashboard,
  ScanLine,
  FlaskConical,
  Gauge,
  FileWarning,
  Library,
  Settings,
  Menu,
  X,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import type { PageKey } from '@/lib/nav';

const NAV: Array<{ key: PageKey; label: string; icon: typeof LayoutDashboard }> = [
  { key: 'dashboard', label: 'Overview Dashboard', icon: LayoutDashboard },
  { key: 'scanner', label: 'Automated Scanner', icon: ScanLine },
  { key: 'lab', label: 'Attack Simulation Lab', icon: FlaskConical },
  { key: 'benchmark', label: 'Benchmark Results', icon: Gauge },
  { key: 'reports', label: 'Vulnerability Reports', icon: FileWarning },
  { key: 'library', label: 'Test Case Library', icon: Library },
  { key: 'settings', label: 'Settings & Docs', icon: Settings },
];

export function Shell({
  page,
  onNavigate,
  children,
}: {
  page: PageKey;
  onNavigate: (p: PageKey) => void;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  const nav = (
    <nav className="flex flex-col gap-1 px-3">
      {NAV.map(({ key, label, icon: Icon }) => (
        <button
          key={key}
          onClick={() => {
            onNavigate(key);
            setOpen(false);
          }}
          className={cn(
            'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
            page === key
              ? 'bg-cyan-500/10 text-cyan-300'
              : 'text-slate-400 hover:bg-navy-800/60 hover:text-slate-200',
          )}
        >
          <Icon className={cn('h-4.5 w-4.5 h-[18px] w-[18px]', page === key && 'text-cyan-300')} />
          {label}
        </button>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-navy-950">
      {/* Top bar */}
      <header className="sticky top-0 z-40 border-b border-navy-700/60 bg-navy-950/90 backdrop-blur">
        <div className="flex h-16 items-center gap-3 px-4 lg:px-8">
          <button
            className="rounded-lg p-2 text-slate-400 hover:bg-navy-800 hover:text-white lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle navigation"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500/25 to-violet-500/25 ring-1 ring-cyan-500/30">
              <ShieldCheck className="h-5 w-5 text-cyan-300" />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-bold tracking-wide text-white">
                REDTEAM ARENA <span className="text-cyan-300">AI</span>
              </p>
              <p className="text-[11px] text-slate-500">Automated LLM Security Testing Platform</p>
            </div>
          </div>
          <span className="ml-auto hidden rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-300 md:inline">
            Demo model — simulated, isolated environment
          </span>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className="sticky left-0 top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 border-r border-navy-700/60 bg-navy-900/40 py-4 lg:block">
          {nav}
          <div className="mx-3 mt-6 rounded-lg border border-navy-700/60 bg-navy-900/70 p-4">
            <p className="text-xs font-medium text-slate-300">Defensive use only</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Tests run only against the local demo model with synthetic data. Never point this
              platform at systems you are not authorized to test.
            </p>
          </div>
        </aside>

        {/* Mobile drawer */}
        {open && (
          <div className="fixed inset-0 z-30 lg:hidden">
            <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
            <div className="absolute left-0 top-16 h-[calc(100vh-4rem)] w-64 border-r border-navy-700/60 bg-navy-900 py-4">
              {nav}
            </div>
          </div>
        )}

        <main className="min-w-0 flex-1 px-4 py-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
