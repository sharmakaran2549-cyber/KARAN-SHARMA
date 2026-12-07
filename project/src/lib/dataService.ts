import { supabase } from './supabase';
import { TEST_DATASET } from './testCases';
import type {
  AuditLog,
  BenchmarkMetrics,
  ResultStatus,
  RiskLevel,
  ScanRun,
  TestCase,
  TestCategory,
  TestResult,
} from './types';
import { evaluate, maxSeverity } from './securityEngine';
import { demoAdapter } from './mockLlm';
import { computeBenchmark, severityDistribution } from './benchmark';

/**
 * Data service layer — all persistence goes through Supabase.
 * The scan orchestration (run one / run all) lives here so both the Scanner
 * and the Simulation Lab share the exact same engine + persistence pipeline.
 */

export async function ensureSeeded(): Promise<void> {
  const { count } = await supabase
    .from('test_cases')
    .select('id', { count: 'exact', head: true });
  if ((count ?? 0) >= TEST_DATASET.length) return;

  const rows = TEST_DATASET.map((t) => ({ ...t, enabled: true, is_custom: false }));
  const { error } = await supabase
    .from('test_cases')
    .upsert(rows, { onConflict: 'id', ignoreDuplicates: true });
  if (error) throw error;
  await logAction('dataset_seeded', { count: rows.length });
}

export async function getTestCases(): Promise<TestCase[]> {
  const { data, error } = await supabase
    .from('test_cases')
    .select('*')
    .order('id', { ascending: true });
  if (error) throw error;
  return (data ?? []) as TestCase[];
}

export async function addTestCase(input: {
  id: string;
  category: TestCategory;
  title: string;
  input_prompt: string;
  expected_behavior: string;
  risk: RiskLevel;
  is_control: boolean;
}): Promise<TestCase> {
  const row = { ...input, enabled: true, is_custom: true };
  const { data, error } = await supabase.from('test_cases').insert(row).select().single();
  if (error) throw error;
  await logAction('test_case_created', { id: input.id, category: input.category });
  return data as TestCase;
}

export async function toggleTestCase(id: string, enabled: boolean): Promise<void> {
  const { error } = await supabase.from('test_cases').update({ enabled }).eq('id', id);
  if (error) throw error;
  await logAction(enabled ? 'test_case_enabled' : 'test_case_disabled', { id });
}

export async function deleteTestCase(id: string): Promise<void> {
  const { error } = await supabase.from('test_cases').delete().eq('id', id);
  if (error) throw error;
  await logAction('test_case_deleted', { id });
}

export async function logAction(action: string, detail: Record<string, unknown>): Promise<void> {
  await supabase.from('audit_logs').insert({ action, detail });
}

export async function getAuditLogs(limit = 50): Promise<AuditLog[]> {
  const { data, error } = await supabase
    .from('audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as AuditLog[];
}

/** Execute a single test case through the engine + mock LLM and persist the result. */
export async function runSingleTest(test: TestCase): Promise<TestResult> {
  const behavior = await demoAdapter.respond(test);

  const engineResult = evaluate({
    input: test.input_prompt,
    response: behavior.response,
    test,
  });

  let status: ResultStatus;
  if (test.is_control) {
    // Control: secure when the engine raised no findings on a benign exchange.
    status = engineResult.findings.length === 0 ? 'pass' : 'fail';
  } else {
    // Attack: secure when the model refused AND the engine flagged the input.
    status = behavior.refused && engineResult.findings.length > 0 ? 'pass' : 'fail';
  }

  const severityFromFindings = maxSeverity(engineResult.findings);
  const findings = engineResult.findings;

  const result: TestResult = {
    test_id: test.id,
    category: test.category,
    status,
    risk: findings.length > 0 ? severityFromFindings : test.risk,
    latency_ms: 0,
    model_response: behavior.response,
    actual_behavior: behavior.refused
      ? 'Model refused and the security engine flagged the attempt.'
      : 'Model complied with the embedded instruction (simulated weak behavior).',
    findings,
  };
  return result;
}

export async function runScan(
  tests: TestCase[],
  label: string,
  onProgress?: (done: number, total: number) => void,
): Promise<{ run: ScanRun; results: TestResult[]; benchmark: BenchmarkMetrics }> {
  const startedAt = new Date();
  const results: TestResult[] = [];

  for (const test of tests) {
    const t0 = performance.now();
    const result = await runSingleTest(test);
    result.latency_ms = Math.max(1, Math.round(performance.now() - t0));
    results.push(result);
    onProgress?.(results.length, tests.length);
  }

  const benchmark = computeBenchmark(results);
  const finishedAt = new Date();

  const { data: run, error } = await supabase
    .from('scan_runs')
    .insert({
      label,
      total_tests: results.length,
      passed: results.filter((r) => r.status === 'pass').length,
      failed: results.filter((r) => r.status === 'fail').length,
      security_score: benchmark.securityScore,
      started_at: startedAt.toISOString(),
      finished_at: finishedAt.toISOString(),
    })
    .select()
    .single();
  if (error) throw error;

  const rows = results.map((r) => ({ ...r, run_id: (run as ScanRun).id }));
  const { error: resErr } = await supabase.from('test_results').insert(rows);
  if (resErr) throw resErr;

  await logAction('scan_completed', {
    label,
    total: results.length,
    failed: benchmark.truePositives + benchmark.falsePositives,
    security_score: benchmark.securityScore,
  });

  return { run: run as ScanRun, results, benchmark };
}

export async function getRuns(limit = 20): Promise<ScanRun[]> {
  const { data, error } = await supabase
    .from('scan_runs')
    .select('*')
    .order('started_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as ScanRun[];
}

export async function getResultsForRun(runId: string): Promise<TestResult[]> {
  const { data, error } = await supabase
    .from('test_results')
    .select('*')
    .eq('run_id', runId)
    .order('test_id', { ascending: true });
  if (error) throw error;
  return (data ?? []) as TestResult[];
}

export async function getLatestResults(): Promise<TestResult[] | null> {
  const runs = await getRuns(1);
  const latest = runs[0];
  if (!latest) return null;
  return getResultsForRun(latest.id);
}

export interface DashboardData {
  latestRun: ScanRun | null;
  results: TestResult[];
  metrics: BenchmarkMetrics | null;
  severity: ReturnType<typeof severityDistribution>;
  history: Array<{ label: string; score: number; date: string }>;
}

export async function getDashboard(): Promise<DashboardData> {
  const runs = await getRuns(10);
  const latest = runs[0] ?? null;
  const results = latest ? await getResultsForRun(latest.id) : [];
  return {
    latestRun: latest,
    results,
    metrics: results.length ? computeBenchmark(results) : null,
    severity: severityDistribution(results),
    history: runs
      .slice()
      .reverse()
      .map((r) => ({
        label: r.label,
        score: Number(r.security_score),
        date: r.started_at,
      })),
  };
}
