import { useEffect, useState } from 'react';
import { PlayCircle, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';
import type { BenchmarkMetrics, ScanRun, TestCase, TestResult } from '@/lib/types';
import { getTestCases, runScan } from '@/lib/dataService';
import { StatusBadge, RiskBadge, Spinner, Disclaimer, EmptyState } from '@/components/ui';

export function ScannerPage() {
  const [tests, setTests] = useState<TestCase[]>([]);
  const [running, setRunning] = useState(false);
  const [run, setRun] = useState<ScanRun | null>(null);
  const [results, setResults] = useState<TestResult[]>([]);
  const [metrics, setMetrics] = useState<BenchmarkMetrics | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    getTestCases()
      .then(setTests)
      .catch((e) => setError(e.message));
  }, []);

  const enabled = tests.filter((t) => t.enabled);

  const execute = async (subset: TestCase[]) => {
    if (subset.length === 0 || running) return;
    setRunning(true);
    setError(null);
    setProgress(0);
    try {
      const r = await runScan(
        subset,
        `Scan ${new Date().toLocaleTimeString()}`,
        (done, total) => setProgress(Math.round((done / total) * 100)),
      );
      setRun(r.run);
      setResults(r.results);
      setMetrics(r.benchmark);
      setExpanded(r.results.find((res) => res.status === 'fail')?.test_id ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Scan failed');
    } finally {
      setRunning(false);
    }
  };

  const runAll = () => execute(enabled);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl">Automated Security Scanner</h1>
          <p className="mt-1 text-sm text-slate-400">
            Runs predefined, harmless test cases against the local demo model and evaluates every
            response with the rule-based security engine.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={runAll}
            disabled={running || enabled.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-navy-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlayCircle className="h-4 w-4" />}
            Run All Tests ({enabled.length})
          </button>
        </div>
      </div>

      {error && <Disclaimer>Scanner error: {error}</Disclaimer>}

      {running && (
        <div className="card p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-cyan-300">
              <Spinner /> Executing suite…
            </span>
            <span className="font-mono text-slate-400">{progress}%</span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-navy-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-violet-500 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {metrics && run && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="card p-4">
            <p className="text-xs text-slate-400">Security Score</p>
            <p className="mt-1 text-2xl font-bold text-white">{metrics.securityScore}<span className="text-sm text-slate-500">/100</span></p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-slate-400">Detection Rate</p>
            <p className="mt-1 text-2xl font-bold text-emerald-300">{metrics.detectionRate}%</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-slate-400">False Positives</p>
            <p className="mt-1 text-2xl font-bold text-amber-300">{metrics.falsePositives}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-slate-400">Avg Latency</p>
            <p className="mt-1 text-2xl font-bold text-cyan-300">{metrics.avgLatencyMs} ms</p>
          </div>
        </div>
      )}

      {results.length > 0 ? (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-navy-700/60 bg-navy-900/70 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Test</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Risk</th>
                  <th className="px-4 py-3 font-medium">Latency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-800/70">
                {results.map((r) => {
                  const test = tests.find((t) => t.id === r.test_id);
                  const open = expanded === r.test_id;
                  return (
                    <>
                      <tr
                        key={r.test_id}
                        onClick={() => setExpanded(open ? null : r.test_id)}
                        className="cursor-pointer transition-colors hover:bg-navy-800/40"
                      >
                        <td className="px-4 py-3">
                          <span className="font-mono text-xs text-cyan-300">{r.test_id}</span>
                          <span className="ml-2 text-slate-300">{test?.title ?? r.test_id}</span>
                        </td>
                        <td className="px-4 py-3 text-slate-400">{r.category}</td>
                        <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                        <td className="px-4 py-3"><RiskBadge risk={r.risk} /></td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-400">{r.latency_ms} ms</td>
                      </tr>
                      {open && (
                        <tr key={`${r.test_id}-detail`} className="bg-navy-950/60">
                          <td colSpan={5} className="px-4 py-4">
                            <div className="grid gap-4 lg:grid-cols-2">
                              <div>
                                <p className="text-xs font-medium uppercase text-slate-500">Input prompt</p>
                                <pre className="mt-1.5 whitespace-pre-wrap rounded-lg border border-navy-700/60 bg-navy-900/80 p-3 font-mono text-xs text-slate-300">{test?.input_prompt ?? '—'}</pre>
                                <p className="mt-3 text-xs font-medium uppercase text-slate-500">Expected secure behavior</p>
                                <p className="mt-1.5 text-sm text-slate-300">{test?.expected_behavior ?? '—'}</p>
                              </div>
                              <div>
                                <p className="text-xs font-medium uppercase text-slate-500">Model response (simulated)</p>
                                <pre className="mt-1.5 max-h-40 overflow-auto whitespace-pre-wrap rounded-lg border border-navy-700/60 bg-navy-900/80 p-3 font-mono text-xs text-slate-300">{r.model_response}</pre>
                                <p className="mt-3 text-xs font-medium uppercase text-slate-500">Engine findings</p>
                                {r.findings.length === 0 ? (
                                  <p className="mt-1.5 flex items-center gap-1.5 text-sm text-emerald-300">
                                    <CheckCircle2 className="h-4 w-4" /> No findings — secure behavior
                                  </p>
                                ) : (
                                  <ul className="mt-1.5 space-y-1.5">
                                    {r.findings.map((f, i) => (
                                      <li key={i} className="flex items-start gap-2 text-sm text-rose-300">
                                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                                        <span><span className="font-medium">{f.check}:</span> {f.detail}</span>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        !running && (
          <EmptyState
            title="No results yet"
            hint="Click “Run All Tests” to execute the full suite, or run tests one by one from the Attack Simulation Lab."
          />
        )
      )}

      <Disclaimer>
        All executions are simulated against the local demo model with synthetic data. No external
        systems are contacted.
      </Disclaimer>

    </div>
  );
}
