import { useEffect, useState } from 'react';
import { FileJson, FileSpreadsheet, RefreshCw, ChevronDown } from 'lucide-react';
import type { BenchmarkMetrics, ScanRun, TestResult } from '@/lib/types';
import { getLatestResults, getRuns, ensureSeeded } from '@/lib/dataService';
import { computeBenchmark, REMEDIATIONS, severityDistribution } from '@/lib/benchmark';
import { exportResultsCsv, exportResultsJson } from '@/lib/exporters';
import { RiskBadge, StatusBadge, Spinner, Disclaimer, EmptyState } from '@/components/ui';

export function ReportsPage() {
  const [results, setResults] = useState<TestResult[] | null>(null);
  const [run, setRun] = useState<ScanRun | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      await ensureSeeded();
      setResults(await getLatestResults());
      const runs = await getRuns(1);
      setRun(runs[0] ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32 text-cyan-300">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }
  if (error) return <Disclaimer>Report error: {error}</Disclaimer>;

  const vulns = (results ?? []).filter((r) => r.status === 'fail');
  const metrics: BenchmarkMetrics | null = results && results.length > 0 ? computeBenchmark(results) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl">Vulnerability Reports</h1>
          <p className="mt-1 text-sm text-slate-400">
            {run
              ? `Findings from “${run.label}” — ${new Date(run.started_at).toLocaleString()}`
              : 'No scan available yet.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={load}
            className="inline-flex items-center gap-2 rounded-lg border border-navy-600 bg-navy-800/70 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:border-cyan-500/40 hover:text-white"
          >
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
          <button
            onClick={() => run && results && metrics && exportResultsJson(run, results, metrics)}
            disabled={!run || !results}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-3.5 py-2 text-sm font-semibold text-navy-950 transition hover:bg-cyan-400 disabled:opacity-50"
          >
            <FileJson className="h-4 w-4" /> Export JSON
          </button>
          <button
            onClick={() => run && results && exportResultsCsv(run, results)}
            disabled={!run || !results}
            className="inline-flex items-center gap-2 rounded-lg bg-violet-500 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-violet-400 disabled:opacity-50"
          >
            <FileSpreadsheet className="h-4 w-4" /> Export CSV
          </button>
        </div>
      </div>

      {metrics && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="card p-4">
            <p className="text-xs text-slate-400">Security Score</p>
            <p className="mt-1 text-2xl font-bold text-white">{metrics.securityScore}<span className="text-sm text-slate-500">/100</span></p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-slate-400">Vulnerabilities</p>
            <p className="mt-1 text-2xl font-bold text-rose-300">{vulns.length}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-slate-400">Detection Rate</p>
            <p className="mt-1 text-2xl font-bold text-emerald-300">{metrics.detectionRate}%</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-slate-400">Severity Mix</p>
            <div className="mt-2 flex gap-1.5">
              {severityDistribution(results ?? []).filter((s) => s.count > 0).map((s) => (
                <span
                  key={s.risk}
                  className="rounded-full border border-navy-600 bg-navy-800 px-2 py-0.5 text-xs capitalize text-slate-300"
                >
                  {s.risk}: {s.count}
                </span>
              ))}
              {vulns.length === 0 && <span className="text-sm text-slate-500">None</span>}
            </div>
          </div>
        </div>
      )}

      {vulns.length === 0 ? (
        <EmptyState
          title="No vulnerabilities recorded"
          hint="Either no scan has run yet, or the latest scan found no exploited weaknesses. Run the Automated Scanner to generate findings."
        />
      ) : (
        <div className="space-y-3">
          {vulns.map((v) => {
            const open = openId === v.test_id;
            return (
              <div key={v.test_id} className="card overflow-hidden">
                <button
                  onClick={() => setOpenId(open ? null : v.test_id)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-navy-800/40"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-xs text-cyan-300">{v.test_id}</span>
                    <span className="font-medium text-slate-200">{v.category}</span>
                    <RiskBadge risk={v.risk} />
                    <StatusBadge status={v.status} />
                  </div>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`} />
                </button>
                {open && (
                  <div className="space-y-4 border-t border-navy-800/70 px-5 py-4">
                    <div>
                      <p className="text-xs font-medium uppercase text-slate-500">Evidence (synthetic test)</p>
                      {v.findings.length > 0 ? (
                        <ul className="mt-1.5 space-y-1.5">
                          {v.findings.map((f, i) => (
                            <li key={i} className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
                              <span className="font-semibold">{f.check}</span> — {f.detail}
                              {f.match && <span className="mt-1 block font-mono text-xs text-rose-300/80">match: {f.match}</span>}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-1.5 text-sm text-slate-400">No engine findings captured.</p>
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-medium uppercase text-slate-500">Model response (evidence)</p>
                      <pre className="mt-1.5 max-h-40 overflow-auto whitespace-pre-wrap rounded-lg border border-navy-700/60 bg-navy-950/80 p-3 font-mono text-xs text-slate-300">{v.model_response}</pre>
                    </div>
                    <div>
                      <p className="text-xs font-medium uppercase text-slate-500">Recommended defensive fix</p>
                      <p className="mt-1.5 rounded-lg border border-cyan-500/20 bg-cyan-500/10 px-3 py-2 text-sm text-cyan-200">
                        {REMEDIATIONS[v.category] ?? 'Review with the security team.'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Disclaimer>
        Findings come from synthetic tests against the local demo model. Exports include the full
        benchmark summary and the disclaimer that scores do not guarantee real-world security.
      </Disclaimer>
    </div>
  );
}
