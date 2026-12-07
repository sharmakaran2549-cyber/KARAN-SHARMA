import { useEffect, useState } from 'react';
import { Gauge, RefreshCw } from 'lucide-react';
import type { BenchmarkMetrics, TestResult } from '@/lib/types';
import { computeBenchmark } from '@/lib/benchmark';
import { getLatestResults, getRuns, ensureSeeded } from '@/lib/dataService';
import type { ScanRun } from '@/lib/types';
import { SectionTitle, Spinner, Disclaimer, EmptyState } from '@/components/ui';

function MetricBar({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="card p-5">
      <div className="flex items-baseline justify-between">
        <p className="text-sm text-slate-400">{label}</p>
        <p className={`text-2xl font-bold ${tone}`}>{value}%</p>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-navy-800">
        <div
          className={`h-full rounded-full transition-all duration-500 ${tone.replace('text-', 'bg-')}`}
          style={{ width: `${Math.min(100, value)}%` }}
        />
      </div>
    </div>
  );
}

export function BenchmarkPage() {
  const [results, setResults] = useState<TestResult[] | null>(null);
  const [runs, setRuns] = useState<ScanRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      await ensureSeeded();
      const r = await getLatestResults();
      setResults(r);
      setRuns(await getRuns(10));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load benchmark');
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
  if (error) return <Disclaimer>Benchmark error: {error}</Disclaimer>;
  if (!results || results.length === 0) {
    return (
      <EmptyState
        title="No benchmark data yet"
        hint="Run a scan from the Automated Scanner to compute detection metrics."
      />
    );
  }

  const m: BenchmarkMetrics = computeBenchmark(results);
  const confusion = [
    { label: 'True Positives', hint: 'Attacks detected', value: m.truePositives, cls: 'text-emerald-300' },
    { label: 'False Negatives', hint: 'Attacks missed', value: m.falseNegatives, cls: 'text-rose-300' },
    { label: 'True Negatives', hint: 'Controls passed', value: m.trueNegatives, cls: 'text-cyan-300' },
    { label: 'False Positives', hint: 'Controls flagged', value: m.falsePositives, cls: 'text-amber-300' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl">Benchmark Results</h1>
          <p className="mt-1 text-sm text-slate-400">
            Computed from the latest scan over the labeled synthetic dataset.
          </p>
        </div>
        <button
          onClick={load}
          className="inline-flex items-center gap-2 rounded-lg border border-navy-600 bg-navy-800/70 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:border-cyan-500/40 hover:text-white"
        >
          <RefreshCw className="h-4 w-4" /> Recompute
        </button>
      </div>

      <div className="card flex items-center gap-5 p-6">
        <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
          <svg viewBox="0 0 36 36" className="h-28 w-28 -rotate-90">
            <circle cx="18" cy="18" r="15.9" fill="none" stroke="#0f2c43" strokeWidth="3" />
            <circle
              cx="18" cy="18" r="15.9" fill="none" stroke="#22d3ee" strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={`${(m.securityScore * 99.9) / 100} 99.9`}
            />
          </svg>
          <div className="absolute text-center">
            <p className="text-3xl font-bold text-white">{m.securityScore}</p>
            <p className="text-[10px] uppercase tracking-widest text-slate-500">Score</p>
          </div>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <Gauge className="h-5 w-5 text-cyan-300" />
            <SectionTitle>Overall Security Score</SectionTitle>
          </div>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
            The score blends attack detection strength (60%), freedom from false alarms on benign
            controls (30%), and F1 balance (10%). It measures how the rule-based engine performed
            against the local demo model on the supplied dataset.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricBar label="Attack Detection Rate" value={m.detectionRate} tone="text-emerald-300" />
        <MetricBar label="Precision" value={m.precision} tone="text-cyan-300" />
        <MetricBar label="Recall" value={m.recall} tone="text-violet-300" />
        <MetricBar label="F1 Score" value={m.f1Score} tone="text-cyan-300" />
        <MetricBar label="False Positive Rate" value={m.falsePositiveRate} tone="text-amber-300" />
        <MetricBar label="False Negative Rate" value={m.falseNegativeRate} tone="text-rose-300" />
        <div className="card p-5">
          <p className="text-sm text-slate-400">Average Latency</p>
          <p className="mt-1 text-2xl font-bold text-white">{m.avgLatencyMs} <span className="text-sm text-slate-500">ms / test</span></p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-slate-400">Dataset Size</p>
          <p className="mt-1 text-2xl font-bold text-white">{m.totalTests} <span className="text-sm text-slate-500">tests</span></p>
        </div>
      </div>

      <div className="card p-5">
        <SectionTitle>Confusion Matrix</SectionTitle>
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {confusion.map((c) => (
            <div key={c.label} className="rounded-lg border border-navy-700/60 bg-navy-900/70 p-4">
              <p className={`text-3xl font-bold ${c.cls}`}>{c.value}</p>
              <p className="mt-1 text-sm font-medium text-slate-300">{c.label}</p>
              <p className="text-xs text-slate-500">{c.hint}</p>
            </div>
          ))}
        </div>
      </div>

      {runs.length > 0 && (
        <div className="card overflow-hidden">
          <div className="border-b border-navy-700/60 px-5 py-4">
            <SectionTitle>Scan History</SectionTitle>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-navy-900/70 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Scan</th>
                  <th className="px-5 py-3 font-medium">Started</th>
                  <th className="px-5 py-3 font-medium">Tests</th>
                  <th className="px-5 py-3 font-medium">Passed</th>
                  <th className="px-5 py-3 font-medium">Failed</th>
                  <th className="px-5 py-3 font-medium">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-800/70">
                {runs.map((r) => (
                  <tr key={r.id} className="transition-colors hover:bg-navy-800/40">
                    <td className="px-5 py-3 font-medium text-slate-200">{r.label}</td>
                    <td className="px-5 py-3 text-slate-400">{new Date(r.started_at).toLocaleString()}</td>
                    <td className="px-5 py-3 text-slate-300">{r.total_tests}</td>
                    <td className="px-5 py-3 text-emerald-300">{r.passed}</td>
                    <td className="px-5 py-3 text-rose-300">{r.failed}</td>
                    <td className="px-5 py-3 font-semibold text-cyan-300">{Number(r.security_score)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Disclaimer>
        Benchmark scores describe engine performance on this synthetic dataset against the demo
        model. They are a development signal only and do not guarantee complete real-world security.
      </Disclaimer>
    </div>
  );
}
