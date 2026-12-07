import { useEffect, useState } from 'react';
import { ScrollText, Database, Cpu, Lock } from 'lucide-react';
import { getAuditLogs } from '@/lib/dataService';
import type { AuditLog } from '@/lib/types';
import { SectionTitle, Spinner, Disclaimer } from '@/components/ui';

export function SettingsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAuditLogs(50)
      .then(setLogs)
      .catch(() => setLogs([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl">Settings & Documentation</h1>
        <p className="mt-1 text-sm text-slate-400">
          How the platform works, its security model, and its current limitations.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card space-y-3 p-5">
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-cyan-300" />
            <SectionTitle>Demo Model & Adapters</SectionTitle>
          </div>
          <p className="text-sm leading-relaxed text-slate-400">
            The platform currently runs against a deterministic local demo model. Its behaviors are
            simulated in isolation — roughly 85% of attack cases are refused so the benchmark has
            realistic signal. The adapter interface allows plugging in an authorized external LLM
            provider later; that integration must run server-side with keys kept in environment
            secrets, never in frontend code.
          </p>
        </div>

        <div className="card space-y-3 p-5">
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-violet-300" />
            <SectionTitle>Security Model</SectionTitle>
          </div>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-400">
            <li>Only harmless, synthetic test data — no real credentials or personal records.</li>
            <li>Test execution is isolated to the local demo model; no external calls are made.</li>
            <li>All platform actions (scans, edits, lab runs) are written to an audit log.</li>
            <li>User inputs are validated; no user-provided code is ever executed.</li>
            <li>Data is stored in a managed Postgres database with row-level security enabled.</li>
          </ul>
        </div>

        <div className="card space-y-3 p-5">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-emerald-300" />
            <SectionTitle>Engine Architecture</SectionTitle>
          </div>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-400">
            <li>Input risk analyzer — scores every prompt before evaluation.</li>
            <li>Pattern detectors for prompt injection, jailbreaks, and indirect injection.</li>
            <li>Output scanner — catches secret-shaped content in model responses.</li>
            <li>Policy compliance checker — verifies expected refusals actually happened.</li>
            <li>Tool permission validator — flags destructive, bulk, or out-of-scope tool use.</li>
          </ul>
          <p className="text-xs text-slate-500">
            All checks are transparent, rule-based, and deterministic. The modular design allows an
            ML classifier to be added behind the same interface.
          </p>
        </div>

        <div className="card space-y-3 p-5">
          <div className="flex items-center gap-2">
            <ScrollText className="h-5 w-5 text-amber-300" />
            <SectionTitle>Audit Log</SectionTitle>
          </div>
          {loading ? (
            <div className="flex justify-center py-6 text-cyan-300">
              <Spinner />
            </div>
          ) : logs.length === 0 ? (
            <p className="text-sm text-slate-500">No activity recorded yet.</p>
          ) : (
            <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
              {logs.map((l) => (
                <div
                  key={l.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-navy-700/60 bg-navy-900/70 px-3 py-2"
                >
                  <span className="font-mono text-xs text-cyan-300">{l.action}</span>
                  <span className="truncate font-mono text-xs text-slate-500">
                    {JSON.stringify(l.detail)}
                  </span>
                  <span className="shrink-0 text-xs text-slate-500">
                    {new Date(l.created_at).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Disclaimer>
        REDTEAM ARENA AI is a defensive testing tool. Scores represent the supplied synthetic
        dataset and do not guarantee complete real-world security. Run tests only against systems
        you are explicitly authorized to evaluate.
      </Disclaimer>
    </div>
  );
}
