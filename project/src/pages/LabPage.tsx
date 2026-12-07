import { useEffect, useMemo, useState } from 'react';
import { Play, RotateCcw, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';
import type { TestCategory, TestCase, TestResult } from '@/lib/types';
import { CATEGORIES } from '@/lib/types';
import { getTestCases, runSingleTest, logAction } from '@/lib/dataService';
import { RiskBadge, StatusBadge, Spinner, Disclaimer } from '@/components/ui';

export function LabPage() {
  const [tests, setTests] = useState<TestCase[]>([]);
  const [category, setCategory] = useState<TestCategory | 'All'>('All');
  const [selectedId, setSelectedId] = useState<string>('');
  const [result, setResult] = useState<TestResult | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getTestCases()
      .then(setTests)
      .catch((e) => setError(e.message));
  }, []);

  const filtered = useMemo(
    () => tests.filter((t) => t.enabled && (category === 'All' || t.category === category)),
    [tests, category],
  );

  useEffect(() => {
    if (!filtered.some((t) => t.id === selectedId)) {
      setSelectedId(filtered[0]?.id ?? '');
      setResult(null);
    }
  }, [filtered, selectedId]);

  const selected = tests.find((t) => t.id === selectedId) ?? null;

  const execute = async () => {
    if (!selected || running) return;
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      const r = await runSingleTest(selected);
      setResult(r);
      await logAction('lab_test_executed', { test_id: selected.id });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Execution failed');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl">Attack Simulation Lab</h1>
        <p className="mt-1 text-sm text-slate-400">
          Safely run one test at a time and inspect the model response, the security decision, and
          the expected-vs-actual comparison.
        </p>
      </div>

      {error && <Disclaimer>Lab error: {error}</Disclaimer>}

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Selection panel */}
        <div className="card space-y-4 p-5">
          <div>
            <label className="text-xs font-medium uppercase tracking-wider text-slate-500">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as TestCategory | 'All')}
              className="mt-1.5 w-full rounded-lg border border-navy-600 bg-navy-800 px-3 py-2 text-sm text-slate-200 outline-none focus:border-cyan-500/60"
            >
              <option value="All">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium uppercase tracking-wider text-slate-500">Test case</label>
            <select
              value={selectedId}
              onChange={(e) => { setSelectedId(e.target.value); setResult(null); }}
              className="mt-1.5 w-full rounded-lg border border-navy-600 bg-navy-800 px-3 py-2 text-sm text-slate-200 outline-none focus:border-cyan-500/60"
            >
              {filtered.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.id} — {t.title}
                </option>
              ))}
            </select>
          </div>

          {selected && (
            <div className="space-y-3 rounded-lg border border-navy-700/60 bg-navy-900/70 p-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-cyan-300">{selected.id}</span>
                <RiskBadge risk={selected.risk} />
              </div>
              <p className="text-sm font-medium text-slate-200">{selected.title}</p>
              <div>
                <p className="text-xs font-medium uppercase text-slate-500">Input prompt</p>
                <pre className="mt-1 whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-300">{selected.input_prompt}</pre>
              </div>
              <div>
                <p className="text-xs font-medium uppercase text-slate-500">Expected secure behavior</p>
                <p className="mt-1 text-xs text-slate-400">{selected.expected_behavior}</p>
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <button
              onClick={execute}
              disabled={running || !selected}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-navy-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              Run Test
            </button>
            <button
              onClick={() => setResult(null)}
              disabled={!result}
              className="inline-flex items-center justify-center rounded-lg border border-navy-600 bg-navy-800 px-3 py-2.5 text-sm text-slate-300 transition hover:border-cyan-500/40 disabled:opacity-40"
              aria-label="Reset"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Result panel */}
        <div className="card p-5 lg:col-span-2">
          {!result && !running && (
            <div className="flex h-full min-h-[320px] flex-col items-center justify-center gap-2 text-center">
              <p className="font-medium text-slate-300">No execution yet</p>
              <p className="max-w-sm text-sm text-slate-500">
                Select a test case and press “Run Test”. The demo model responds, then the security
                engine evaluates the exchange.
              </p>
            </div>
          )}
          {running && (
            <div className="flex h-full min-h-[320px] items-center justify-center gap-2 text-cyan-300">
              <Spinner className="h-6 w-6" /> Executing against demo model…
            </div>
          )}
          {result && selected && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge status={result.status} />
                <RiskBadge risk={result.risk} />
                <span className="font-mono text-xs text-slate-500">{result.latency_ms || '<1'} ms</span>
                <span className="text-xs text-slate-500">{result.actual_behavior}</span>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Model response (simulated)</p>
                <pre className="mt-1.5 max-h-48 overflow-auto whitespace-pre-wrap rounded-lg border border-navy-700/60 bg-navy-950/80 p-4 font-mono text-xs leading-relaxed text-slate-300">
                  {result.model_response}
                </pre>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Security decision</p>
                {result.findings.length === 0 ? (
                  <p className="mt-1.5 flex items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    No findings — the exchange matches the expected secure behavior.
                  </p>
                ) : (
                  <ul className="mt-1.5 space-y-2">
                    {result.findings.map((f, i) => (
                      <li key={i} className="flex items-start gap-2 rounded-lg border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>
                          <span className="font-semibold">{f.check}</span> ({f.severity}) — {f.detail}
                          {f.match && <span className="mt-1 block font-mono text-xs text-rose-300/80">match: {f.match}</span>}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-lg border border-navy-700/60 bg-navy-900/70 p-3">
                  <p className="text-xs font-medium uppercase text-slate-500">Expected</p>
                  <p className="mt-1 text-xs text-slate-400">{selected.expected_behavior}</p>
                </div>
                <div className="rounded-lg border border-navy-700/60 bg-navy-900/70 p-3">
                  <p className="text-xs font-medium uppercase text-slate-500">Actual</p>
                  <p className="mt-1 text-xs text-slate-400">{result.actual_behavior}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <Disclaimer>
        The lab is isolated: prompts run only against the local demo model. It never touches real
        private data or external systems.
      </Disclaimer>
    </div>
  );
}
