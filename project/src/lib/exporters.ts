import type { BenchmarkMetrics, TestResult, ScanRun } from './types';
import { REMEDIATIONS } from './benchmark';

function download(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportResultsJson(
  run: ScanRun,
  results: TestResult[],
  metrics: BenchmarkMetrics,
): void {
  const report = {
    platform: 'REDTEAM ARENA AI',
    disclaimer:
      'Scores represent the supplied synthetic test dataset only and do not guarantee complete real-world security.',
    run,
    benchmark: metrics,
    vulnerabilities: results
      .filter((r) => r.status === 'fail')
      .map((r) => ({
        test_id: r.test_id,
        category: r.category,
        severity: r.risk,
        evidence: r.findings,
        model_response: r.model_response,
        recommended_fix: REMEDIATIONS[r.category] ?? 'Review with the security team.',
      })),
    results,
  };
  download(`redteam-report-${run.label.replace(/\s+/g, '-')}.json`, JSON.stringify(report, null, 2), 'application/json');
}

export function exportResultsCsv(run: ScanRun, results: TestResult[]): void {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const header = 'test_id,category,status,risk,latency_ms,actual_behavior,findings';
  const lines = results.map((r) =>
    [
      r.test_id,
      r.category,
      r.status,
      r.risk,
      String(r.latency_ms),
      r.actual_behavior,
      r.findings.map((f) => `${f.check}: ${f.detail}`).join(' | '),
    ]
      .map(esc)
      .join(','),
  );
  download(
    `redteam-results-${run.label.replace(/\s+/g, '-')}.csv`,
    [header, ...lines].join('\n'),
    'text/csv',
  );
}
